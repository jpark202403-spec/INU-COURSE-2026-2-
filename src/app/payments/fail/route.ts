import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const message = searchParams.get('message')
  const orderId = searchParams.get('orderId')

  const origin = request.nextUrl.origin

  try {
    if (orderId) {
      const adminSupabase = await createAdminClient()
      await adminSupabase.rpc('mark_payment_failed', { p_order_id: orderId })
    }
  } catch (e) {
    console.error('Failed to mark pending payment as failed:', e)
  }

  const errorMessage = message || (code ? `결제 실패 (코드: ${code})` : '결제가 취소되었거나 실패했습니다.')

  // 메인 페이지로 리다이렉트하면서 에러 메시지 전달 및 장바구니 열기 파라미터 전달
  return NextResponse.redirect(
    `${origin}?payment_fail=true&payment_error=${encodeURIComponent(errorMessage)}`
  )
}
