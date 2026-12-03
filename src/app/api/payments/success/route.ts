import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const paymentKey = searchParams.get('paymentKey')
  const orderId = searchParams.get('orderId')
  const amountStr = searchParams.get('amount')

  const origin = request.nextUrl.origin

  if (!paymentKey || !orderId || !amountStr) {
    return NextResponse.redirect(
      `${origin}?payment_error=${encodeURIComponent('결제 정보가 올바르지 않습니다.')}`
    )
  }

  const clientAmount = Number(amountStr)

  try {
    const supabase = await createClient()
    const adminSupabase = await createAdminClient()

    // 1. 로그인 사용자 확인
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent('로그인 정보가 만료되었습니다.')}`
      )
    }

    // 2. pending_payments에서 orderId 조회 및 검증
    const { data: pending, error: pendingError } = await adminSupabase
      .from('pending_payments')
      .select('*')
      .eq('order_id', orderId)
      .single()

    if (pendingError || !pending) {
      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent('주문 대기 정보를 찾을 수 없습니다.')}`
      )
    }

    // 사용자 일치 확인
    if (pending.user_id !== user.id) {
      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent('주문자 정보가 일치하지 않습니다.')}`
      )
    }

    // 3. 금액 일치 확인 (불일치 시 금액 위변조 시도로 간주하고 중단 및 mark_payment_failed)
    if (pending.amount !== clientAmount) {
      await adminSupabase.rpc('mark_payment_failed', { p_order_id: orderId })
      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent('결제 금액이 일치하지 않습니다 (위변조 의심).')}`
      )
    }

    // 4. 토스페이먼츠 결제 승인 API 호출
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      throw new Error('TOSS_SECRET_KEY가 설정되지 않았습니다.')
    }

    const basicAuth = Buffer.from(`${tossSecretKey}:`).toString('base64')

    const tossResponse = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount: clientAmount,
      }),
    })

    const tossData = await tossResponse.json()

    if (!tossResponse.ok) {
      // 토스 승인 실패
      console.error('Toss payment confirm failed:', tossData)
      await adminSupabase.rpc('mark_payment_failed', { p_order_id: orderId })
      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent(
          tossData.message || '토스 결제 승인에 실패했습니다.'
        )}`
      )
    }

    // 5. 토스 승인 성공 후 complete_paid_order() 트랜잭션 호출
    // 토스 승인은 성공했는데 DB 저장이 실패할 경우를 대비하여 try-catch 분기 구성
    try {
      const paymentMethod = tossData.method || '카드'
      const { data: orderResult, error: orderError } = await adminSupabase.rpc(
        'complete_paid_order',
        {
          p_order_id: orderId,
          p_payment_key: paymentKey,
          p_method: paymentMethod,
        }
      )

      if (orderError) {
        throw new Error(orderError.message)
      }

      // 주문 완료 후 메인 페이지로 이동하면서 결제 성공 정보 전달
      const orderNo = orderResult?.order_no || ''
      const totalPrice = orderResult?.total_price || clientAmount
      return NextResponse.redirect(
        `${origin}?payment_success=true&order_no=${encodeURIComponent(
          orderNo
        )}&total_price=${totalPrice}`
      )
    } catch (dbError: any) {
      // [위험 분기 대응] 토스 승인은 성공했으나 DB 저장이 실패함 -> 토스 결제 취소 API 호출하여 자동 환불
      console.error('CRITICAL: DB complete_paid_order failed after toss approval. Cancelling toss payment...', dbError)

      try {
        await fetch(`https://api.tosspayments.com/v1/payments/${paymentKey}/cancel`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cancelReason: '주문 데이터 처리 실패로 인한 자동 결제 취소',
          }),
        })
        console.log('Successfully cancelled toss payment due to DB failure:', paymentKey)
      } catch (cancelErr) {
        console.error('Failed to auto-cancel toss payment:', cancelErr)
      }

      await adminSupabase.rpc('mark_payment_failed', { p_order_id: orderId })

      return NextResponse.redirect(
        `${origin}?payment_error=${encodeURIComponent(
          '주문 처리 중 오류가 발생하여 결제가 자동 취소되었습니다. 다시 시도해 주세요.'
        )}`
      )
    }
  } catch (err: any) {
    console.error('Payments success route exception:', err)
    return NextResponse.redirect(
      `${origin}?payment_error=${encodeURIComponent(err.message || '결제 처리 중 서버 오류 발생')}`
    )
  }
}
