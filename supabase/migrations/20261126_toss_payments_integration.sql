-- ====================================================================
-- 20261126_toss_payments_integration.sql
-- 토스페이먼츠 연동을 위한 pending_payments 생성, orders 컬럼 추가,
-- RLS 정책 보안 축소 및 결제 트랜잭션 함수 정의
-- ====================================================================

-- 1. pending_payments 테이블 생성
CREATE TABLE IF NOT EXISTS public.pending_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount INT8 NOT NULL,
  order_name TEXT NOT NULL,
  total_count INT4 NOT NULL,
  total_credits NUMERIC NOT NULL,
  items JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  payment_key TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NULL
);

-- 2. orders 테이블 컬럼 추가
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_key TEXT UNIQUE NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pending_order_id TEXT UNIQUE NULL;

-- 3. 권한 부여 (AGENTS.md 규칙)
GRANT SELECT ON TABLE public.pending_payments TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.pending_payments TO service_role;

-- orders / order_items 보안 축소 (클라이언트 직접 INSERT/UPDATE/DELETE 원천 차단)
REVOKE INSERT, UPDATE, DELETE ON TABLE public.orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.order_items FROM anon, authenticated;
GRANT SELECT ON TABLE public.orders TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.order_items TO anon, authenticated, service_role;

-- 4. RLS 활성화
ALTER TABLE public.pending_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policy
DROP POLICY IF EXISTS "Allow authenticated users to select own pending_payments" ON public.pending_payments;
CREATE POLICY "Allow authenticated users to select own pending_payments"
  ON public.pending_payments FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 클라이언트의 pending_payments INSERT/UPDATE 정책은 열지 않음 (서버 함수/service_role 전용)

DROP POLICY IF EXISTS "Allow authenticated users to insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated users to update own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated users to delete own orders" ON public.orders;

DROP POLICY IF EXISTS "Allow authenticated users to insert own order items" ON public.order_items;
DROP POLICY IF EXISTS "Allow authenticated users to update own order items" ON public.order_items;
DROP POLICY IF EXISTS "Allow authenticated users to delete own order items" ON public.order_items;

-- 6. 함수 1: prepare_payment()
CREATE OR REPLACE FUNCTION public.prepare_payment()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order_id TEXT;
  v_order_name TEXT;
  v_first_course_name TEXT;
  v_total_count INT4 := 0;
  v_total_credits NUMERIC := 0;
  v_total_price INT8 := 0;
  v_items JSONB := '[]'::jsonb;
  v_cart_record RECORD;
  v_has_items BOOLEAN := FALSE;
  v_date_str TEXT;
  v_random_suffix TEXT;
BEGIN
  -- 1) 사용자 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2) 장바구니 항목 계산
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

    IF v_first_course_name IS NULL THEN
      v_first_course_name := v_cart_record."교과목명";
    END IF;

    v_items := v_items || jsonb_build_object(
      'course_id', v_cart_record.course_id,
      '이수구분', v_cart_record."이수구분",
      '이수영역', v_cart_record."이수영역",
      '교과목명', v_cart_record."교과목명",
      '담당교수', v_cart_record."담당교수",
      '학점', v_cart_record."학점",
      '시간표', v_cart_record."시간표",
      '수강가격', v_cart_record."수강가격"
    );
  END LOOP;

  IF NOT v_has_items THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 주문명 구성 (예: 교과목명 외 N건)
  IF v_total_count > 1 THEN
    v_order_name := v_first_course_name || ' 외 ' || (v_total_count - 1)::text || '건';
  ELSE
    v_order_name := v_first_course_name;
  END IF;

  -- order_id 생성: 'INU-' || YYYYMMDD || '-' || 8자리 난수
  v_date_str := to_char(NOW(), 'YYYYMMDD');
  v_random_suffix := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  v_order_id := 'INU-' || v_date_str || '-' || v_random_suffix;

  -- 3) pending_payments 저장
  INSERT INTO public.pending_payments (
    order_id,
    user_id,
    amount,
    order_name,
    total_count,
    total_credits,
    items,
    status
  ) VALUES (
    v_order_id,
    v_user_id,
    v_total_price,
    v_order_name,
    v_total_count,
    v_total_credits,
    v_items,
    'pending'
  );

  RETURN jsonb_build_object(
    'orderId', v_order_id,
    'amount', v_total_price,
    'orderName', v_order_name,
    'totalCount', v_total_count,
    'totalCredits', v_total_credits
  );
END;
$$;

-- 7. 함수 2: complete_paid_order()
CREATE OR REPLACE FUNCTION public.complete_paid_order(
  p_order_id TEXT,
  p_payment_key TEXT,
  p_method TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pending RECORD;
  v_existing_order RECORD;
  v_order_id UUID;
  v_order_no TEXT;
  v_date_str TEXT;
  v_seq INT4;
  v_item JSONB;
BEGIN
  -- 1) pending_payments 행을 배타적 잠금(FOR UPDATE)으로 조회
  SELECT * INTO v_pending
  FROM public.pending_payments
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '결제 대기 정보를 찾을 수 없습니다: %', p_order_id;
  END IF;

  -- 2) status가 이미 'paid'면 기존 orders 조회하여 반환 (멱등성 보장)
  IF v_pending.status = 'paid' THEN
    SELECT id, order_no, total_count, total_credits, total_price INTO v_existing_order
    FROM public.orders
    WHERE pending_order_id = p_order_id OR payment_key = p_payment_key;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'order_id', v_existing_order.id,
        'order_no', v_existing_order.order_no,
        'total_count', v_existing_order.total_count,
        'total_credits', v_existing_order.total_credits,
        'total_price', v_existing_order.total_price,
        'is_already_paid', TRUE
      );
    END IF;
  END IF;

  -- 3) 주문번호 order_no 생성: ORD-YYYYMMDD-XXXX
  v_date_str := to_char(NOW(), 'YYYYMMDD');
  SELECT COALESCE(COUNT(*), 0) + 1 INTO v_seq
  FROM public.orders
  WHERE order_no LIKE 'ORD-' || v_date_str || '-%';

  v_order_no := 'ORD-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'ORD-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');
  END LOOP;

  -- 4) orders 테이블에 1건 삽입
  INSERT INTO public.orders (
    order_no,
    user_id,
    total_count,
    total_credits,
    total_price,
    status,
    payment_key,
    payment_method,
    paid_at,
    pending_order_id,
    created_at
  ) VALUES (
    v_order_no,
    v_pending.user_id,
    v_pending.total_count,
    v_pending.total_credits,
    v_pending.amount,
    'completed',
    p_payment_key,
    p_method,
    NOW(),
    p_order_id,
    NOW()
  ) RETURNING id INTO v_order_id;

  -- 5) order_items에 items 스냅샷 삽입
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_pending.items)
  LOOP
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
    ) VALUES (
      v_order_id,
      (v_item->>'course_id')::int8,
      v_item->>'이수구분',
      v_item->>'이수영역',
      v_item->>'교과목명',
      v_item->>'담당교수',
      (v_item->>'학점')::int4,
      v_item->>'시간표',
      (v_item->>'수강가격')::int8,
      NOW()
    );
  END LOOP;

  -- 6) 해당 사용자의 cart_items 비우기
  DELETE FROM public.cart_items
  WHERE user_id = v_pending.user_id;

  -- 7) pending_payments 갱신
  UPDATE public.pending_payments
  SET 
    status = 'paid',
    payment_key = p_payment_key,
    updated_at = NOW()
  WHERE order_id = p_order_id;

  -- 8) 생성된 주문 반환
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_count', v_pending.total_count,
    'total_credits', v_pending.total_credits,
    'total_price', v_pending.amount,
    'is_already_paid', FALSE
  );
END;
$$;

-- 8. 함수 3: mark_payment_failed()
CREATE OR REPLACE FUNCTION public.mark_payment_failed(p_order_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pending_payments
  SET 
    status = 'failed',
    updated_at = NOW()
  WHERE order_id = p_order_id
    AND status = 'pending';
END;
$$;

-- 9. 실행 권한 부여
REVOKE EXECUTE ON FUNCTION public.prepare_payment() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.prepare_payment() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.complete_paid_order(TEXT, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_paid_order(TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.mark_payment_failed(TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mark_payment_failed(TEXT) TO authenticated, service_role;
