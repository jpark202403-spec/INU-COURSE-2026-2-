'use client'

import { Suspense, useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

function PaymentSuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()
  const { cartItems, totalCredits, clearCart, showToast } = useCart()

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const isProcessedRef = useRef(false)

  const paymentKey = searchParams.get('paymentKey')
  const orderId = searchParams.get('orderId')
  const amountStr = searchParams.get('amount')

  useEffect(() => {
    if (isProcessedRef.current) return
    if (!paymentKey || !orderId || !amountStr) {
      setStatus('error')
      setErrorMessage('결제 파라미터가 올바르지 않습니다.')
      return
    }

    // 유저 정보가 로드될 때까지 대기
    if (!user) return

    isProcessedRef.current = true

    const confirmAndSaveOrder = async () => {
      try {
        const amount = Number(amountStr)

        // 2. 서버 API Route (/api/payment/confirm) 호출하여 토스페이먼츠 결제 승인 요청
        const confirmRes = await fetch('/api/payment/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount,
          }),
        })

        const confirmData = await confirmRes.json()

        if (!confirmRes.ok) {
          throw new Error(confirmData.message || '결제 승인에 실패했습니다.')
        }

        // 3. 결제 승인 성공 시 supabase에 orders 레코드 생성
        const supabase = createClient()

        // order_no 생성: ORD-YYYYMMDD-XXXX
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
        const randomNum = Math.floor(1000 + Math.random() * 9000)
        const orderNo = `ORD-${dateStr}-${randomNum}`

        // a. orders 테이블에 레코드 생성
        const { data: newOrder, error: orderError } = await supabase
          .from('orders')
          .insert({
            order_no: orderNo,
            user_id: user.id,
            total_count: cartItems.length > 0 ? cartItems.length : 1,
            total_credits: totalCredits,
            total_price: amount,
            status: 'completed',
            toss_payment_key: paymentKey,
            toss_order_id: orderId,
            paid_at: new Date().toISOString(),
          })
          .select()
          .single()

        if (orderError) {
          console.error('Order creation error:', orderError)
          throw new Error('주문 저장에 실패했습니다.')
        }

        // b. 생성된 order.id로 order_items 테이블에 장바구니 각 교과목 일괄 삽입
        if (cartItems.length > 0) {
          const orderItemsData = cartItems.map((item) => ({
            order_id: newOrder.id,
            course_id: item.course_id,
            이수구분: item.coures?.이수구분 || null,
            이수영역: item.coures?.이수영역 || null,
            교과목명: item.coures?.교과목명 || null,
            담당교수: item.coures?.담당교수 || null,
            학점: item.coures?.학점 || 0,
            시간표: item.coures?.['시간표(교시)'] || item.coures?.['시간표(시간)'] || '',
            수강가격: item.coures?.수강가격 || 0,
          }))

          const { error: itemsError } = await supabase
            .from('order_items')
            .insert(orderItemsData)

          if (itemsError) {
            console.error('Order items insertion error:', itemsError)
          }
        }

        // c. CartContext의 장바구니 전체 비우기 (cart_items 테이블 삭제 포함)
        await clearCart()

        // d. "수강 신청이 완료되었습니다!" 토스트 메시지 표시
        showToast('수강 신청이 완료되었습니다!', 'success')
        setStatus('success')

        // e. 1.5초 후 /orders 페이지로 자동 이동
        setTimeout(() => {
          router.push('/orders')
        }, 1500)
      } catch (err: any) {
        console.error('Payment success handling error:', err)
        setStatus('error')
        setErrorMessage(
          '결제 처리에 실패했습니다. 기초교육원으로 문의해주세요.'
        )
      }
    }

    confirmAndSaveOrder()
  }, [paymentKey, orderId, amountStr, user, cartItems, totalCredits, clearCart, showToast, router])

  return (
    <div className="w-full max-w-md bg-white rounded-3xl border border-zinc-200/90 shadow-xl p-8 text-center space-y-5 animate-in fade-in duration-200">
      {status === 'loading' && (
        <div className="py-8 space-y-4">
          <Loader2 className="w-10 h-10 text-zinc-900 animate-spin mx-auto" />
          <h2 className="text-base font-bold text-zinc-900">
            결제를 처리하고 있습니다...
          </h2>
          <p className="text-xs text-zinc-400">
            승인 및 수강신청 등록이 진행 중입니다. 잠시만 기다려 주세요.
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="py-6 space-y-4 animate-in zoom-in-95 duration-200">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto text-emerald-600">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-zinc-950">
            수강 신청이 완료되었습니다!
          </h2>
          <p className="text-xs text-zinc-500">
            잠시 후 주문내역 페이지로 자동 이동합니다...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="py-6 space-y-4 animate-in zoom-in-95 duration-200">
          <div className="w-14 h-14 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto text-red-600">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-base font-bold text-zinc-950">
            결제 처리 오류
          </h2>
          <p className="text-xs text-red-600 leading-relaxed font-medium">
            {errorMessage || '결제 처리에 실패했습니다. 기초교육원으로 문의해주세요.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              메인으로 돌아가기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl border border-zinc-200/90 shadow-xl p-8 text-center py-12">
            <Loader2 className="w-10 h-10 text-zinc-900 animate-spin mx-auto" />
            <p className="text-xs text-zinc-400 mt-4">결제 정보를 불러오는 중입니다...</p>
          </div>
        }
      >
        <PaymentSuccessContent />
      </Suspense>
    </div>
  )
}
