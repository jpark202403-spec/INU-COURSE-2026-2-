-- ====================================================================
-- 1. orders 및 order_items 테이블 생성 및 RLS 정책
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  total_count INT4 NOT NULL,
  total_credits NUMERIC NOT NULL,
  total_price INT8 NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.coures("순번"),
  "이수구분" TEXT,
  "이수영역" TEXT,
  "교과목명" TEXT,
  "담당교수" TEXT,
  "학점" INT4,
  "시간표" TEXT,
  "수강가격" INT8,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT order_items_order_course_unique UNIQUE (order_id, course_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated, service_role;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to select own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to select own orders"
      ON public.orders FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to insert own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to insert own orders"
      ON public.orders FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to update own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to update own orders"
      ON public.orders FOR UPDATE TO authenticated
      USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'order_items' AND policyname = 'Allow authenticated users to select own order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to select own order items"
      ON public.order_items FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.orders
          WHERE public.orders.id = public.order_items.order_id
            AND public.orders.user_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'order_items' AND policyname = 'Allow authenticated users to insert own order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to insert own order items"
      ON public.order_items FOR INSERT TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.orders
          WHERE public.orders.id = public.order_items.order_id
            AND public.orders.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- ====================================================================
-- 2. place_order() 트랜잭션 함수 (security invoker, authenticated 전용)
-- ====================================================================

CREATE OR REPLACE FUNCTION public.place_order()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_no TEXT;
  v_total_count INT4 := 0;
  v_total_credits NUMERIC := 0;
  v_total_price INT8 := 0;
  v_cart_record RECORD;
  v_has_items BOOLEAN := FALSE;
  v_date_str TEXT;
  v_seq INT4;
BEGIN
  -- 1. 로그인 사용자 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 장바구니 비어 있는지 확인 및 총계 서버 계산
  FOR v_cart_record IN
    SELECT 
      ci.course_id,
      c."이수구분",
      c."이수영역",
      c."교과목명",
      c."담당교수",
      COALESCE(c."학점", 0) as "학점",
      COALESCE(c."시간표(교시)", c."시간표(시간)", '') as "시간표",
      COALESCE(c."수강가격", 0) as "수강가격"
    FROM public.cart_items ci
    JOIN public.coures c ON ci.course_id = c."순번"
    WHERE ci.user_id = v_user_id
  LOOP
    v_has_items := TRUE;
    v_total_count := v_total_count + 1;
    v_total_credits := v_total_credits + v_cart_record."학점";
    v_total_price := v_total_price + v_cart_record."수강가격";
  END LOOP;

  IF NOT v_has_items THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3. 주문번호 생성 (예: ORD-YYYYMMDD-XXXX)
  v_date_str := to_char(NOW(), 'YYYYMMDD');
  
  -- 오늘 생성된 주문 수를 기반으로 일련번호 생성
  SELECT COALESCE(COUNT(*), 0) + 1 INTO v_seq
  FROM public.orders
  WHERE order_no LIKE 'ORD-' || v_date_str || '-%';

  v_order_no := 'ORD-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');

  -- 혹시 모를 중복 시 고유값 보장을 위한 처리
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'ORD-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');
  END LOOP;

  -- 4. orders 테이블에 1건 삽입
  INSERT INTO public.orders (
    order_no,
    user_id,
    total_count,
    total_credits,
    total_price,
    status,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    v_total_count,
    v_total_credits,
    v_total_price,
    'completed',
    NOW()
  ) RETURNING id INTO v_order_id;

  -- 5. order_items에 과목별 스냅샷 저장
  INSERT INTO public.order_items (
    order_id,
    course_id,
    "이수구분",
    "이수영역",
    "교과목명",
    "담당교수",
    "학점",
    "시간표",
    "수강가격",
    created_at
  )
  SELECT 
    v_order_id,
    ci.course_id,
    c."이수구분",
    c."이수영역",
    c."교과목명",
    c."담당교수",
    COALESCE(c."학점", 0),
    COALESCE(c."시간표(교시)", c."시간표(시간)", ''),
    COALESCE(c."수강가격", 0),
    NOW()
  FROM public.cart_items ci
  JOIN public.coures c ON ci.course_id = c."순번"
  WHERE ci.user_id = v_user_id;

  -- 6. 주문 완료 후 사용자의 cart_items 비우기
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 7. 생성된 주문 id와 order_no 반환
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_count', v_total_count,
    'total_credits', v_total_credits,
    'total_price', v_total_price
  );
END;
$$;

-- 8. authenticated 역할에만 execute 권한 부여
REVOKE EXECUTE ON FUNCTION public.place_order() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_order() TO authenticated;
