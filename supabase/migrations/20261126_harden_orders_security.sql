-- ====================================================================
-- 보안 강화 마이그레이션: orders 및 order_items 테이블 직접 조작 방지
-- ====================================================================

-- 1. orders 테이블의 기존 INSERT, UPDATE 정책 제거 (클라이언트 직접 수정 방지)
DROP POLICY IF EXISTS "Allow authenticated users to insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated users to update own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated users to delete own orders" ON public.orders;

-- 2. order_items 테이블의 기존 INSERT 정책 제거
DROP POLICY IF EXISTS "Allow authenticated users to insert own order items" ON public.order_items;
DROP POLICY IF EXISTS "Allow authenticated users to update own order items" ON public.order_items;
DROP POLICY IF EXISTS "Allow authenticated users to delete own order items" ON public.order_items;

-- 3. orders, order_items 에 대한 직접 INSERT, UPDATE, DELETE 권한 회수 (PostgREST API 통한 직접 변조 원천 차단)
REVOKE INSERT, UPDATE, DELETE ON TABLE public.orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.order_items FROM anon, authenticated;

-- SELECT 권한만 유지
GRANT SELECT ON TABLE public.orders TO authenticated;
GRANT SELECT ON TABLE public.order_items TO authenticated;

-- 4. place_order() 및 cancel_order() 함수를 SECURITY DEFINER로 설정
-- 일반 authenticated 유저는 orders 테이블에 직접 INSERT/UPDATE를 못하지만,
-- 검증된 이 두 함수를 통해서만 원자적(트랜잭션)으로 주문 생성 및 상태 변경 가능
ALTER FUNCTION public.place_order() SECURITY DEFINER;
ALTER FUNCTION public.cancel_order(UUID) SECURITY DEFINER;
