import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { paymentKey, orderId, amount } = await request.json()

    if (!paymentKey || !orderId || amount === undefined) {
      return NextResponse.json(
        { message: '필수 파라미터(paymentKey, orderId, amount)가 누락되었습니다.' },
        { status: 400 }
      )
    }

    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      return NextResponse.json(
        { message: '서버에 TOSS_SECRET_KEY가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    // secretKey + ':' 형식으로 Base64 인코딩
    const basicAuth = Buffer.from(`${tossSecretKey}:`).toString('base64')

    const response = await fetch(
      'https://api.tosspayments.com/v1/payments/confirm',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentKey,
          orderId,
          amount: Number(amount),
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      console.error('Toss confirm failed:', data)
      return NextResponse.json(
        { message: data.message || '토스페이먼츠 결제 승인에 실패했습니다.', ...data },
        { status: 400 }
      )
    }

    // 성공 시 토스페이먼츠 응답 그대로 JSON 반환 (status 200)
    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    console.error('API /api/payment/confirm exception:', error)
    return NextResponse.json(
      { message: error.message || '결제 승인 처리 중 서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
