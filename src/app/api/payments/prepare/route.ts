import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '로그인이 필요한 서비스입니다.' },
        { status: 401 }
      )
    }

    // 서버에서 장바구니 계산 및 pending_payments 생성 (prepare_payment RPC 호출)
    const { data, error } = await supabase.rpc('prepare_payment')

    if (error) {
      console.error('prepare_payment RPC error:', error)
      return NextResponse.json(
        { error: error.message || '결제 준비 중 오류가 발생했습니다.' },
        { status: 400 }
      )
    }

    const { orderId, amount, orderName, totalCount, totalCredits } = data

    // 토스페이먼츠 연동 정보 반환 (금액은 서버에서 계산된 값)
    return NextResponse.json({
      orderId,
      amount,
      orderName,
      totalCount,
      totalCredits,
      customerKey: user.id,
      customerEmail: user.email || '',
      customerName: user.user_metadata?.full_name || user.email?.split('@')[0] || '사용자',
    })
  } catch (err: any) {
    console.error('API /api/payments/prepare exception:', err)
    return NextResponse.json(
      { error: err.message || '결제 준비 요청 실패' },
      { status: 500 }
    )
  }
}
