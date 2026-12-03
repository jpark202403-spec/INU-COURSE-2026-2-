-- ====================================================================
-- 주문용 orders 및 order_items 테이블 생성 및 RLS 정책 마이그레이션 SQL
-- ====================================================================

-- 1. orders 테이블 생성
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

-- 2. order_items 테이블 생성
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

-- 3. AGENTS.md 규칙 준수: 명시적 GRANT
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated, service_role;

-- 4. Row Level Security(RLS) 활성화
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 5. orders 테이블 RLS 정책: 본인 주문만 SELECT, INSERT, UPDATE (DELETE 생성 안 함)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to select own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to select own orders"
      ON public.orders
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to insert own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to insert own orders"
      ON public.orders
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow authenticated users to update own orders'
  ) THEN
    CREATE POLICY "Allow authenticated users to update own orders"
      ON public.orders
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 6. order_items 테이블 RLS 정책: 본인 주문에 속한 항목만 SELECT, INSERT (DELETE 생성 안 함)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'order_items' AND policyname = 'Allow authenticated users to select own order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to select own order items"
      ON public.order_items
      FOR SELECT
      TO authenticated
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
      ON public.order_items
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.orders
          WHERE public.orders.id = public.order_items.order_id
            AND public.orders.user_id = auth.uid()
        )
      );
  END IF;
END $$;
