import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

function maskKey(key: string | null | undefined): string | null {
  if (!key) return null
  if (key.length <= 10) return '***'
  return `${key.slice(0, 6)}...${key.slice(-4)}`
}

export async function GET(request: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const q = searchParams.get('q')?.trim() || ''
    const pageSize = 10

    const supabase = await createAdminClient()

    let query = supabase
      .from('orders')
      .select('*, users(email, full_name)', { count: 'exact' })
      .order('created_at', { ascending: false })

    if (q) {
      query = query.or(`order_no.ilike.%${q}%,pending_order_id.ilike.%${q}%`)
    }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    const { data: orders, count, error } = await query.range(from, to)

    if (error) {
      console.error('Fetch orders error:', error)
      return NextResponse.json({ message: '주문 목록 조회 실패' }, { status: 500 })
    }

    // 민감 키 마스킹
    const sanitizedOrders = (orders || []).map((order: any) => ({
      id: order.id,
      order_no: order.order_no,
      user_id: order.user_id,
      user_email: order.users?.email || '알 수 없음',
      user_name: order.users?.full_name || '사용자',
      total_count: order.total_count,
      total_credits: order.total_credits,
      total_price: order.total_price,
      status: order.status,
      created_at: order.created_at,
      cancelled_at: order.cancelled_at,
      paid_at: order.paid_at,
      has_payment_key: !!(order.payment_key || order.toss_payment_key),
      payment_key: maskKey(order.payment_key || order.toss_payment_key),
      payment_method: order.payment_method,
    }))

    return NextResponse.json({
      orders: sanitizedOrders,
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    })
  } catch (error: any) {
    console.error('GET /api/admin/orders error:', error)
    return NextResponse.json({ message: '서버 오류' }, { status: 500 })
  }
}
