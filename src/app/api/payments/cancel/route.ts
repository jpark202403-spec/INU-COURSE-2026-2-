import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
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

    const { orderId, cancelReason } = await request.json()
    if (!orderId) {
      return NextResponse.json(
        { error: '주문 ID가 필요합니다.' },
        { status: 400 }
      )
    }

    const adminSupabase = await createAdminClient()

    // 1. 주문 조회 및 본인 주문 여부 확인
    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: '주문을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: '본인의 주문만 취소할 수 있습니다.' },
        { status: 403 }
      )
    }

    if (order.status === 'cancelled') {
      return NextResponse.json(
        { error: '이미 취소된 주문입니다.' },
        { status: 400 }
      )
    }

    // 2. 결제건(payment_key)이 있는 경우 토스 결제 취소 API 호출
    if (order.payment_key) {
      const tossSecretKey = process.env.TOSS_SECRET_KEY
      if (!tossSecretKey) {
        return NextResponse.json(
          { error: '결제 환불 처리 키가 설정되지 않았습니다.' },
          { status: 500 }
        )
      }

      const basicAuth = Buffer.from(`${tossSecretKey}:`).toString('base64')
      const cancelResponse = await fetch(
        `https://api.tosspayments.com/v1/payments/${order.payment_key}/cancel`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cancelReason: cancelReason || '수강신청 취소',
          }),
        }
      )

      const cancelData = await cancelResponse.json()

      if (!cancelResponse.ok) {
        console.error('Toss cancel payment failed:', cancelData)
        return NextResponse.json(
          {
            error:
              cancelData.message ||
              '토스 결제 취소(환불) 처리에 실패했습니다. DB 상태를 유지합니다.',
          },
          { status: 400 }
        )
      }
    }

    // 3. 토스 환불 성공(또는 결제키 없음) 시 DB 상태를 cancelled로 갱신 (cancel_order RPC)
    const { data: cancelResult, error: dbCancelError } = await adminSupabase.rpc(
      'cancel_order',
      { p_order_id: orderId }
    )

    if (dbCancelError) {
      console.error('cancel_order DB error after refund:', dbCancelError)
      return NextResponse.json(
        { error: dbCancelError.message || '주문 상태 취소 업데이트 실패' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '주문 및 결제 취소가 정상 완료되었습니다.',
      order: cancelResult,
    })
  } catch (err: any) {
    console.error('POST /api/payments/cancel exception:', err)
    return NextResponse.json(
      { error: err.message || '주문 취소 처리 중 서버 오류 발생' },
      { status: 500 }
    )
  }
}
