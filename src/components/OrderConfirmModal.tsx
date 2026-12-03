'use client'

import { useEffect } from 'react'
import { CartItem } from '@/types/cart'
import { X, CheckCircle2, ShoppingBag } from 'lucide-react'

interface OrderConfirmModalProps {
  isOpen: boolean
  cartItems: CartItem[]
  totalCount: number
  totalCredits: number
  totalPrice: number
  isSubmitting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function OrderConfirmModal({
  isOpen,
  cartItems,
  totalCount,
  totalCredits,
  totalPrice,
  isSubmitting,
  onClose,
  onConfirm,
}: OrderConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, isSubmitting])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={!isSubmitting ? onClose : undefined}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 상단 헤더 */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-950 text-white">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-950">주문 확인</h3>
              <p className="text-[11px] text-zinc-400">
                수강신청 과목 및 금액을 최종 확인해 주세요.
              </p>
            </div>
          </div>

          {!isSubmitting && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 신청 과목 목록 */}
        <div className="px-6 py-4 overflow-y-auto space-y-2.5 flex-1">
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            신청 과목 목록 ({totalCount}개)
          </div>

          <div className="divide-y divide-zinc-100 border border-zinc-100 rounded-2xl overflow-hidden bg-white">
            {cartItems.map((item) => {
              const course = item.coures
              if (!course) return null
              return (
                <div
                  key={item.id}
                  className="p-3.5 flex items-center justify-between text-xs hover:bg-zinc-50/60 transition-colors"
                >
                  <div className="pr-3">
                    <span className="text-[10px] font-semibold text-zinc-400 block mb-0.5">
                      {course['이수구분']} · {course['이수영역']}
                    </span>
                    <h5 className="font-bold text-zinc-900 leading-tight">
                      {course['교과목명']}
                    </h5>
                    <span className="text-[11px] text-zinc-500 mt-0.5 inline-block">
                      {course['담당교수'] || '미지정'} · {course['학점']}학점
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-zinc-950 text-xs">
                      {course['수강가격']
                        ? `${Number(course['수강가격']).toLocaleString()}원`
                        : '0원'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 최종 요약 카드 */}
          <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 space-y-2 mt-3">
            <div className="flex items-center justify-between text-xs text-zinc-600">
              <span>총 신청 과목 수</span>
              <span className="font-semibold text-zinc-900">{totalCount}개</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-600">
              <span>총 이수 학점</span>
              <span className="font-semibold text-zinc-900">{totalCredits}학점</span>
            </div>
            <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-800">최종 수강 금액</span>
              <span className="text-base font-extrabold text-zinc-950">
                {totalPrice.toLocaleString()}원
              </span>
            </div>
          </div>
        </div>

        {/* 모달 푸터 버튼 */}
        <div className="px-6 py-4 bg-zinc-50/80 border-t border-zinc-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-semibold transition-all disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>주문 처리 중...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-zinc-300" />
                <span>주문 확정하기</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
