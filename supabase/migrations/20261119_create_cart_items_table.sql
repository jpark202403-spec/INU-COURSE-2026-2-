-- 1. coures 테이블의 '순번' 컬럼에 UNIQUE 제약 확인 및 추가
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'public.coures'::regclass AND contype IN ('p', 'u')
  ) THEN
    ALTER TABLE public.coures ADD CONSTRAINT coures_seq_unique UNIQUE ("순번");
  END IF;
END $$;

-- 2. cart_items 테이블 생성
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.coures("순번") ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cart_items_user_course_unique UNIQUE (user_id, course_id)
);

-- 3. AGENTS.md 규칙: 명시적 GRANT
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated, service_role;

-- 4. RLS 활성화
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- 5. Policy: authenticated 사용자 본인(auth.uid() = user_id)만 SELECT, INSERT, DELETE 가능
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'cart_items' AND policyname = 'Allow authenticated users to select own cart items'
  ) THEN
    CREATE POLICY "Allow authenticated users to select own cart items"
      ON public.cart_items
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'cart_items' AND policyname = 'Allow authenticated users to insert own cart items'
  ) THEN
    CREATE POLICY "Allow authenticated users to insert own cart items"
      ON public.cart_items
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'cart_items' AND policyname = 'Allow authenticated users to delete own cart items'
  ) THEN
    CREATE POLICY "Allow authenticated users to delete own cart items"
      ON public.cart_items
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;
