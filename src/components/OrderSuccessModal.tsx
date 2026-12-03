'use client'

import { useEffect } from 'react'
import { OrderSummary } from '@/types/order'
import { Check, FileText } from 'lucide-react'

interface OrderSuccessModalProps {
  isOpen: boolean
  orderSummary: OrderSummary | null
  onClose: () => void
  onViewOrders: () => void
}

export function OrderSuccessModal({
  isOpen,
  orderSummary,
  onClose,
  onViewOrders,
}: OrderSuccessModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen || !orderSummary) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 성공 아이콘 영역 */}
        <div className="pt-8 pb-4 px-6 flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center mb-4">
            <Check className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h3 className="text-lg font-bold text-zinc-950">
            수강신청 주문 완료!
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            신청하신 교과목 주문이 정상적으로 접수되었습니다.
          </p>
        </div>

        {/* 주문 상세 요약 박스 */}
        <div className="px-6 py-4">
          <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 text-left space-y-2 text-xs">
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">
                주문번호
              </span>
              <span className="font-mono font-bold text-zinc-900 text-sm">
                {orderSummary.order_no}
              </span>
            </div>

            <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
              <span className="text-zinc-500">신청 과목 / 학점</span>
              <span className="font-semibold text-zinc-900">
                {orderSummary.total_count}개 과목 ({orderSummary.total_credits}학점)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-500">총 결제(수강)금액</span>
              <span className="font-extrabold text-zinc-950 text-sm">
                {Number(orderSummary.total_price).toLocaleString()}원
              </span>
            </div>
          </div>
        </div>

        {/* 푸터 액션 버튼들 ('주문내역 보기' + '확인') */}
        <div className="p-6 pt-2 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onViewOrders}
            className="py-3 px-3 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-500" />
            <span>주문내역 보기</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-3 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  )
}
