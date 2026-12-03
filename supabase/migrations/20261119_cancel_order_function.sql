-- ====================================================================
-- cancel_order(p_order_id UUID) Postgres 함수 정의
-- ====================================================================

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  -- 1. 로그인 사용자 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 대상 주문 조회 및 본인 주문 여부 확인
  SELECT id, user_id, status INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '해당 주문을 찾을 수 없습니다.';
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION '본인의 주문만 취소할 수 있습니다.';
  END IF;

  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION '이미 취소된 주문입니다.';
  END IF;

  IF v_order.status <> 'completed' THEN
    RAISE EXCEPTION '취소할 수 없는 상태의 주문입니다.';
  END IF;

  -- 3. status를 'cancelled'로, cancelled_at을 NOW()로 갱신
  UPDATE public.orders
  SET 
    status = 'cancelled',
    cancelled_at = NOW()
  WHERE id = p_order_id;

  -- 4. 결과 반환
  RETURN jsonb_build_object(
    'order_id', p_order_id,
    'status', 'cancelled',
    'cancelled_at', NOW()
  );
END;
$$;

-- authenticated 역할에만 execute 권한 부여
REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(UUID) TO authenticated;
