import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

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
      .from('users')
      .select('id, email, full_name, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })

    if (q) {
      query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`)
    }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    const { data: users, count, error } = await query.range(from, to)

    if (error) {
      console.error('Fetch users error:', error)
      return NextResponse.json({ message: '사용자 목록 조회 실패' }, { status: 500 })
    }

    // 각 사용자별 장바구니 담긴 과목 수 및 주문 건수 집계
    const userIds = (users || []).map((u) => u.id)

    let cartCountMap: Record<string, number> = {}
    let orderCountMap: Record<string, number> = {}

    if (userIds.length > 0) {
      const { data: cartData } = await supabase
        .from('cart_items')
        .select('user_id')
        .in('user_id', userIds)

      for (const row of cartData || []) {
        cartCountMap[row.user_id] = (cartCountMap[row.user_id] || 0) + 1
      }

      const { data: orderData } = await supabase
        .from('orders')
        .select('user_id')
        .in('user_id', userIds)

      for (const row of orderData || []) {
        orderCountMap[row.user_id] = (orderCountMap[row.user_id] || 0) + 1
      }
    }

    const enrichedUsers = (users || []).map((u) => ({
      id: u.id,
      email: u.email,
      name: u.full_name || '사용자',
      created_at: u.created_at,
      cart_count: cartCountMap[u.id] || 0,
      order_count: orderCountMap[u.id] || 0,
    }))

    return NextResponse.json({
      users: enrichedUsers,
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    })
  } catch (error: any) {
    console.error('GET /api/admin/users error:', error)
    return NextResponse.json({ message: '서버 오류' }, { status: 500 })
  }
}
