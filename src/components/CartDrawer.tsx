'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { parseSchedulePeriods, checkScheduleConflict } from '@/utils/schedule'
import { OrderConfirmModal } from '@/components/OrderConfirmModal'
import { OrderSuccessModal } from '@/components/OrderSuccessModal'
import { PayerInfoModal } from '@/components/PayerInfoModal'
import { OrderSummary } from '@/types/order'
import { loadTossPayments } from '@tosspayments/tosspayments-sdk'
import {
  X,
  Trash2,
  ShoppingCart,
  Clock,
  AlertTriangle,
  ArrowRight,
  CreditCard,
  Loader2,
} from 'lucide-react'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
  onOpenOrders?: () => void
}

export function CartDrawer({ isOpen, onClose, onOpenOrders }: CartDrawerProps) {
  const { user } = useAuth()
  const {
    cartItems,
    totalCount,
    totalCredits,
    totalPrice,
    removeFromCart,
    clearCart,
    showToast,
  } = useCart()

  // 주문 팝업 상태 관리
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isPayerModalOpen, setIsPayerModalOpen] = useState(false)
  const [isSuccessOpen, setIsSuccessOpen] = useState(false)
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ESC 키로 패널 닫기 및 배경 스크롤 방지
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConfirmOpen && !isSuccessOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, isConfirmOpen, isSuccessOpen])

  // 시간표 중복 과목 ID 계산
  const conflictedCourseIds = useMemo(() => {
    const conflicted = new Set<number>()

    const parsedList = cartItems.map((item) => {
      const schedule =
        item.coures?.['시간표(교시)'] || item.coures?.['시간표(시간)'] || ''
      return {
        id: item.course_id,
        slots: parseSchedulePeriods(schedule),
      }
    })

    for (let i = 0; i < parsedList.length; i++) {
      for (let j = i + 1; j < parsedList.length; j++) {
        const itemA = parsedList[i]
        const itemB = parsedList[j]
        if (checkScheduleConflict(itemA.slots, itemB.slots)) {
          conflicted.add(itemA.id)
          conflicted.add(itemB.id)
        }
      }
    }

    return conflicted
  }, [cartItems])

  if (!isOpen) return null

  const handleClearAll = async () => {
    if (totalCount === 0) return
    if (confirm('장바구니의 모든 교과목을 비우시겠습니까?')) {
      await clearCart()
    }
  }

  // 1. 수강 신청하기(결제하기) 버튼 클릭 시
  const handlePaymentClick = () => {
    if (totalCount === 0 || isSubmitting) return

    // 시간표 중복이 있는 경우 사용자 확인창 띄우기
    if (conflictedCourseIds.size > 0) {
      const proceed = confirm(
        '시간이 겹치는 과목이 있습니다. 그래도 결제를 진행할까요?'
      )
      if (!proceed) return
    }

    // 기존 바로 저장/결제 대신 결제자 정보 입력 모달 오픈
    setIsPayerModalOpen(true)
  }

  // 2. 결제자 정보 입력 모달에서 유효성 검사 통과 후 '결제하기' 클릭 시 (46단계 명세)
  const handlePayerInfoSubmit = async (payerInfo: { name: string; email: string }) => {
    setIsSubmitting(true)
    try {
      const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY
      if (!clientKey) {
        showToast('토스페이먼츠 클라이언트 키가 설정되지 않았습니다.', 'error')
        setIsSubmitting(false)
        return
      }

      if (!user) {
        showToast('로그인이 필요합니다.', 'error')
        setIsSubmitting(false)
        return
      }

      // 46단계 결제 파라미터 생성
      // customerKey: 특수문자 없이 영문/숫자/-/_ 2자 이상 50자 이하
      const customerKey = user.id.replace(/[^a-zA-Z0-9_-]/g, '')
      const orderId = 'INU-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)
      const orderName = '인천대학교 기초교육원 교양 교과목 결제'
      const amount = Number(totalPrice)

      if (amount <= 0) {
        showToast('결제할 금액이 0원 이하입니다.', 'error')
        setIsSubmitting(false)
        return
      }

      // SDK 로드
      const tossPayments = await loadTossPayments(clientKey)
      const payment = tossPayments.payment({ customerKey })

      const origin = window.location.origin
      const successUrl = `${origin}/payment/success`
      const failUrl = `${origin}/payment/fail`

      setIsPayerModalOpen(false)

      // 토스 결제창 호출 (표준 카드 결제)
      await payment.requestPayment({
        method: 'CARD',
        amount: {
          currency: 'KRW',
          value: amount,
        },
        orderId,
        orderName,
        successUrl,
        failUrl,
        customerEmail: payerInfo.email || undefined,
        customerName: payerInfo.name || undefined,
      })
    } catch (err: any) {
      console.error('requestPayment exception:', err)
      showToast(err.message || '결제창을 띄우는 중 오류가 발생했습니다.', 'error')
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* 배경 오버레이 */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-300"
          onClick={onClose}
        />

        <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
          <div
            className="w-screen max-w-md bg-[#f8f9fa] border-l border-zinc-200 shadow-2xl flex flex-col h-full transform transition ease-in-out duration-300 animate-in slide-in-from-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. 패널 상단 헤더 */}
            <div className="px-6 py-5 bg-white border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-950 text-white">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-950 tracking-tight">
                    수강신청 장바구니
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    담긴 과목을 확인하고 주문을 진행하세요.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
                title="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 시간표 중복 주의 알림 바 */}
            {conflictedCourseIds.size > 0 && (
              <div className="bg-amber-50 border-b border-amber-200/80 px-5 py-2.5 flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>장바구니에 시간표가 겹치는 과목이 있습니다.</span>
              </div>
            )}

            {/* 2. 패널 본문: 담긴 교과목 리스트 */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {totalCount === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-300 mb-4">
                    <ShoppingCart className="w-8 h-8" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-700 mb-1">
                    장바구니에 담긴 교과목이 없습니다
                  </h3>
                  <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                    원하는 교과목 카드의 &apos;장바구니 담기&apos; 버튼을 눌러 과목을 추가해 보세요.
                  </p>
                </div>
              ) : (
                cartItems.map((item) => {
                  const course = item.coures
                  if (!course) return null

                  const scheduleRaw =
                    course['시간표(교시)'] || course['시간표(시간)'] || '시간표 미정'
                  const scheduleClean = scheduleRaw
                    .replace(/\[[^\]]+:\s*/, '')
                    .replace(/\]$/, '')

                  const formattedPrice = course['수강가격']
                    ? `${Number(course['수강가격']).toLocaleString()}원`
                    : '0원'

                  const isConflicted = conflictedCourseIds.has(item.course_id)

                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border shadow-2xs hover:shadow-xs p-4 transition-all flex flex-col justify-between gap-3 ${
                        isConflicted
                          ? 'border-amber-300 bg-amber-50/20'
                          : 'border-zinc-200/90'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-semibold text-zinc-500">
                              {course['이수구분']} · {course['이수영역']}
                            </span>
                            {isConflicted && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                <span>시간 중복</span>
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.course_id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                            title="장바구니에서 삭제"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>삭제</span>
                          </button>
                        </div>

                        <h4
                          className="text-base font-bold text-zinc-950 tracking-tight leading-snug line-clamp-1"
                          title={course['교과목명']}
                        >
                          {course['교과목명']}
                        </h4>
                      </div>

                      <div className="bg-zinc-50 rounded-xl p-2.5 border border-zinc-100 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-zinc-400 font-medium block">
                            담당교수
                          </span>
                          <span className="font-semibold text-zinc-800 truncate block">
                            {course['담당교수'] || '미지정'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 font-medium block">
                            학점
                          </span>
                          <span className="font-semibold text-zinc-800 block">
                            {course['학점']}학점
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 font-medium block">
                            수강가격
                          </span>
                          <span className="font-bold text-zinc-950 block truncate">
                            {formattedPrice}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 text-[11px] pt-1 border-t ${
                          isConflicted
                            ? 'border-amber-200 text-amber-800 font-medium'
                            : 'border-zinc-100 text-zinc-400'
                        }`}
                      >
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {course['강의실'] ? `[${course['강의실']}] ` : ''}
                          {scheduleClean}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* 3. 패널 하단: 요약 및 '전체 비우기' + '주문하기' 버튼 */}
            {totalCount > 0 && (
              <div className="bg-white p-5 border-t border-zinc-200 space-y-4">
                <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>총 담긴 과목</span>
                    <span className="font-semibold text-zinc-900">{totalCount}개</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>총 신청 학점</span>
                    <span className="font-semibold text-zinc-900">{totalCredits}학점</span>
                  </div>
                  <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-700">총 수강가격 합계</span>
                    <span className="text-base font-extrabold text-zinc-950">
                      {totalPrice.toLocaleString()}원
                    </span>
                  </div>
                </div>

                {/* 하단 액션 버튼 그룹 ('전체 비우기' 옆에 '주문하기' 배치) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={totalCount === 0}
                    className="py-3 px-3 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>전체 비우기</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePaymentClick}
                    disabled={totalCount === 0 || isSubmitting}
                    className="py-3 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>처리 중...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-3.5 h-3.5 text-zinc-300" />
                        <span>수강 신청하기</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1. 결제자 정보 입력 모달 */}
      <PayerInfoModal
        isOpen={isPayerModalOpen}
        isSubmitting={isSubmitting}
        onClose={() => setIsPayerModalOpen(false)}
        onSubmit={handlePayerInfoSubmit}
      />

      {/* 2. 주문 완료 팝업 모달 */}
      <OrderSuccessModal
        isOpen={isSuccessOpen}
        orderSummary={orderSummary}
        onClose={() => {
          setIsSuccessOpen(false)
          setOrderSummary(null)
          onClose() // 장바구니 드로어도 함께 닫기
        }}
        onViewOrders={() => {
          setIsSuccessOpen(false)
          setOrderSummary(null)
          onClose() // 장바구니 드로어 닫고
          onOpenOrders?.() // 주문내역 드로어 바로 열기
        }}
      />
    </>
  )
}
