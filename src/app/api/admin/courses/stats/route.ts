import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  try {
    const supabase = await createAdminClient()

    // 1. 전체 과목 조회
    const { data: courses, error: courseError } = await supabase
      .from('coures')
      .select('순번, 교과목명, 이수구분, 이수영역, 제한인원')
      .order('순번', { ascending: true })

    if (courseError) {
      console.error('Fetch courses error:', courseError)
      return NextResponse.json({ message: '과목 목록 조회 실패' }, { status: 500 })
    }

    // 2. 취소되지 않은(completed) 주문의 order_items 집계
    const { data: activeOrderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('course_id, orders!inner(status)')
      .eq('orders.status', 'completed')

    if (itemsError) {
      console.error('Fetch order items error:', itemsError)
      return NextResponse.json({ message: '주문 항목 집계 실패' }, { status: 500 })
    }

    const orderCountByCourse: Record<number, number> = {}
    for (const item of activeOrderItems || []) {
      if (item.course_id != null) {
        orderCountByCourse[item.course_id] = (orderCountByCourse[item.course_id] || 0) + 1
      }
    }

    const stats = (courses || []).map((c: any) => {
      const courseId = Number(c['순번'])
      const capacity = Number(c['제한인원']) || 40 // 기본 정원 40
      const currentOrders = orderCountByCourse[courseId] || 0
      const remaining = Math.max(0, capacity - currentOrders)
      const rate = capacity > 0 ? Math.min(100, Math.round((currentOrders / capacity) * 100)) : 0

      return {
        id: courseId,
        course_name: c['교과목명'],
        category: c['이수구분'],
        area: c['이수영역'],
        capacity,
        current_orders: currentOrders,
        remaining,
        rate,
      }
    })

    return NextResponse.json({ stats })
  } catch (error: any) {
    console.error('GET /api/admin/courses/stats error:', error)
    return NextResponse.json({ message: '서버 오류' }, { status: 500 })
  }
}
