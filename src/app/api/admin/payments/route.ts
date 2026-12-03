import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'

function maskKey(key: string | null | undefined): string | null {
  if (!key) return null
  if (key.length <= 10) return '***'
  return `${key.slice(0, 6)}...${key.slice(-4)}`
}

export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ message: '인증되지 않은 요청입니다.' }, { status: 401 })
  }

  try {
    const supabase = await createAdminClient()

    // 상태별 건수 조회 (pending, paid, failed)
    const { data: allPending } = await supabase
      .from('pending_payments')
      .select('status')

    const counts = {
      pending: 0,
      paid: 0,
      failed: 0,
    }

    for (const item of allPending || []) {
      if (item.status === 'pending') counts.pending++
      else if (item.status === 'paid') counts.paid++
      else if (item.status === 'failed') counts.failed++
    }

    // 최근 결제 내역 15건 (실패 및 대기, 결제 완료 건)
    const { data: recentPayments, error } = await supabase
      .from('pending_payments')
      .select('*, users(email, full_name)')
      .order('created_at', { ascending: false })
      .limit(15)

    if (error) {
      console.error('Fetch pending_payments error:', error)
      return NextResponse.json({ message: '결제 현황 조회 실패' }, { status: 500 })
    }

    const sanitizedRecent = (recentPayments || []).map((p: any) => ({
      id: p.id,
      order_id: p.order_id,
      order_name: p.order_name,
      amount: p.amount,
      status: p.status,
      user_email: p.users?.email || '알 수 없음',
      created_at: p.created_at,
      updated_at: p.updated_at,
      payment_key: maskKey(p.payment_key),
    }))

    return NextResponse.json({
      counts,
      recentPayments: sanitizedRecent,
    })
  } catch (error: any) {
    console.error('GET /api/admin/payments error:', error)
    return NextResponse.json({ message: '서버 오류' }, { status: 500 })
  }
}
