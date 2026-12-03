import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  const type = request.nextUrl.searchParams.get('type') || 'orders'
  const supabase = await createAdminClient()

  let csvContent = ''
  let filename = ''

  if (type === 'orders') {
    filename = `orders_export_${new Date().toISOString().slice(0, 10)}.csv`
    const { data: orders } = await supabase
      .from('orders')
      .select('order_no, created_at, status, total_count, total_credits, total_price, users(email, full_name)')
      .order('created_at', { ascending: false })

    const header = ['주문번호', '주문일시', '상태', '사용자이메일', '사용자이름', '과목수', '총학점', '총수강가격']
    const rows = (orders || []).map((o: any) => [
      `"${o.order_no || ''}"`,
      `"${o.created_at || ''}"`,
      `"${o.status === 'completed' ? '주문완료' : '취소됨'}"`,
      `"${o.users?.email || ''}"`,
      `"${o.users?.full_name || ''}"`,
      o.total_count,
      o.total_credits,
      o.total_price,
    ])

    csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
  } else {
    filename = `courses_stats_export_${new Date().toISOString().slice(0, 10)}.csv`
    const { data: courses } = await supabase
      .from('coures')
      .select('순번, 교과목명, 이수구분, 이수영역, 제한인원')
      .order('순번', { ascending: true })

    const { data: activeOrderItems } = await supabase
      .from('order_items')
      .select('course_id, orders!inner(status)')
      .eq('orders.status', 'completed')

    const orderCountByCourse: Record<number, number> = {}
    for (const item of activeOrderItems || []) {
      if (item.course_id != null) {
        orderCountByCourse[item.course_id] = (orderCountByCourse[item.course_id] || 0) + 1
      }
    }

    const header = ['순번', '교과목명', '이수구분', '이수영역', '정원', '신청건수', '잔여정원', '신청률(%)']
    const rows = (courses || []).map((c: any) => {
      const courseId = Number(c['순번'])
      const capacity = Number(c['제한인원']) || 40
      const currentOrders = orderCountByCourse[courseId] || 0
      const remaining = Math.max(0, capacity - currentOrders)
      const rate = capacity > 0 ? Math.min(100, Math.round((currentOrders / capacity) * 100)) : 0

      return [
        courseId,
        `"${c['교과목명'] || ''}"`,
        `"${c['이수구분'] || ''}"`,
        `"${c['이수영역'] || ''}"`,
        capacity,
        currentOrders,
        remaining,
        `${rate}%`,
      ]
    })

    csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
  }

  // UTF-8 BOM 추가 (\uFEFF)
  const bom = '\uFEFF'
  const response = new NextResponse(bom + csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })

  return response
}
