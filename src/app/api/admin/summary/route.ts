import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  try {
    const supabase = await createAdminClient()

    // 1. 총 가입자 수 (users 행 수)
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })

    // 2. 총 주문 수 (completed)
    const { count: totalCompletedOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed')

    // 3. 총 매출 (completed total_price 합)
    const { data: salesData } = await supabase
      .from('orders')
      .select('total_price')
      .eq('status', 'completed')

    const totalRevenue = (salesData || []).reduce(
      (sum, item) => sum + (Number(item.total_price) || 0),
      0
    )

    // 4. 취소 건수 (cancelled)
    const { count: totalCancelledOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'cancelled')

    return NextResponse.json({
      totalUsers: totalUsers || 0,
      totalCompletedOrders: totalCompletedOrders || 0,
      totalRevenue: totalRevenue || 0,
      totalCancelledOrders: totalCancelledOrders || 0,
    })
  } catch (error: any) {
    console.error('GET /api/admin/summary error:', error)
    return NextResponse.json({ message: '데이터 조회 실패' }, { status: 500 })
  }
}
