import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

function maskKey(key: string | null | undefined): string | null {
  if (!key) return null
  if (key.length <= 10) return '***'
  return `${key.slice(0, 6)}...${key.slice(-4)}`
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  try {
    const { id } = await params
    const supabase = await createAdminClient()

    const { data: order, error } = await supabase
      .from('orders')
      .select('*, order_items(*), users(email, full_name)')
      .eq('id', id)
      .single()

    if (error || !order) {
      return NextResponse.json({ message: '주문을 찾을 수 없습니다.' }, { status: 404 })
    }

    const sanitizedOrder = {
      ...order,
      user_email: order.users?.email,
      user_name: order.users?.full_name,
      payment_key: maskKey(order.payment_key || order.toss_payment_key),
      toss_payment_key: maskKey(order.toss_payment_key),
    }

    return NextResponse.json({ order: sanitizedOrder })
  } catch (error: any) {
    console.error('GET /api/admin/orders/[id] error:', error)
    return NextResponse.json({ message: '서버 오류' }, { status: 500 })
  }
}
