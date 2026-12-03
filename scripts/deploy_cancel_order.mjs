// cancel_order 함수를 Supabase에 배포하는 스크립트
// Service Role Key로 직접 SQL 실행
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://swimtevopzktofpyuyyy.supabase.co'
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3aW10ZXZvcHprdG9mcHl1eXl5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5Mzg1NjY1MCwiZXhwIjoyMTA5NDMyNjUwfQ.umJAJzWZVMcTFo5dpOzHt8be3AZXdyQenggI2vVWgG8'

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const SQL = `
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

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

  UPDATE public.orders
  SET 
    status = 'cancelled',
    cancelled_at = NOW()
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'order_id', p_order_id,
    'status', 'cancelled',
    'cancelled_at', NOW()
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(UUID) TO authenticated;
`

// Supabase는 클라이언트 SDK로 DDL SQL을 직접 실행할 수 없으므로
// Management API를 통해 쿼리를 실행합니다.
const PROJECT_REF = 'swimtevopzktofpyuyyy'

// SUPABASE_ACCESS_TOKEN 환경변수 사용
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

if (!ACCESS_TOKEN || ACCESS_TOKEN === '<새 토큰 입력>') {
  console.error('❌ SUPABASE_ACCESS_TOKEN 환경변수가 설정되지 않았습니다.')
  console.log('  set SUPABASE_ACCESS_TOKEN=<your-token> 후 다시 실행하세요.')
  process.exit(1)
}

const response = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: SQL }),
  }
)

const result = await response.json()

if (response.ok) {
  console.log('✅ cancel_order 함수 배포 성공!')
  console.log(JSON.stringify(result, null, 2))
} else {
  console.error('❌ 배포 실패:', JSON.stringify(result, null, 2))
}
