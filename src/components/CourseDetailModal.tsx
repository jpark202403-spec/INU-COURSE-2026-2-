'use client'

import { Course } from '@/types/course'
import { X, ShoppingCart, Check } from 'lucide-react'
import { useEffect } from 'react'
import { useCart } from '@/contexts/CartContext'

interface CourseDetailModalProps {
  course: Course | null
  isOpen: boolean
  onClose: () => void
}

export function CourseDetailModal({ course, isOpen, onClose }: CourseDetailModalProps) {
  const { isCourseInCart, addToCart } = useCart()

  // ESC 키로 팝업 닫기 및 스크롤 방지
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

  if (!isOpen || !course) return null

  const courseId = course['순번']
  const isAdded = isCourseInCart(courseId)

  const handleAddToCart = async () => {
    if (isAdded) return
    await addToCart(course)
  }

  // '이수구분'부터 '원어강의'까지의 필드 리스트 정의
  const detailFields: { key: keyof Course; label: string; format?: (val: any) => string }[] = [
    { key: '이수구분', label: '이수구분' },
    { key: '이수영역', label: '이수영역' },
    { key: '학수번호', label: '학수번호' },
    { key: '교과목명', label: '교과목명' },
    { key: '교과목명(영문)', label: '교과목명(영문)' },
    { key: '담당교수', label: '담당교수' },
    { key: '강의실', label: '강의실' },
    { key: '시간표(교시)', label: '시간표(교시)' },
    { key: '시간표(시간)', label: '시간표(시간)' },
    { key: '교시유형', label: '교시유형' },
    {
      key: '수강가격',
      label: '수강가격',
      format: (val) => (val ? `${Number(val).toLocaleString()}원` : '0원'),
    },
    {
      key: '단가',
      label: '단가',
      format: (val) => (val ? `${Number(val).toLocaleString()}원` : '0원'),
    },
    { key: '학점', label: '학점', format: (val) => `${val}학점` },
    { key: '시수', label: '시수', format: (val) => `${val}시간` },
    { key: '이론', label: '이론', format: (val) => `${val}시간` },
    { key: '실습', label: '실습', format: (val) => `${val}시간` },
    { key: '정원', label: '정원', format: (val) => `${val}명` },
    { key: '수업구분', label: '수업구분' },
    { key: '수업유형', label: '수업유형' },
    { key: '성적평가', label: '성적평가' },
    { key: '원어강의', label: '원어강의' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 헤더 */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-start justify-between bg-zinc-50/60">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-200 text-zinc-800">
                {course['이수구분']}
              </span>
              <span className="text-xs text-zinc-400 font-medium">
                {course['이수영역']} · {course['학수번호']}
              </span>
            </div>
            <h2 className="text-xl font-bold text-zinc-950 tracking-tight">
              {course['교과목명']}
            </h2>
            {course['교과목명(영문)'] && (
              <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                {course['교과목명(영문)']}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60 transition-colors"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 */}
        <div className="px-6 py-5 overflow-y-auto space-y-4">
          {/* 주요 하이라이트 요약 박스 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">수강가격</span>
              <span className="text-base font-bold text-zinc-900">
                {course['수강가격'] ? `${Number(course['수강가격']).toLocaleString()}원` : '0원'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">학점 / 시수</span>
              <span className="text-base font-bold text-zinc-900">
                {course['학점']}학점 ({course['시수']}h)
              </span>
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">담당교수</span>
              <span className="text-base font-bold text-zinc-900">
                {course['담당교수'] || '미지정'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">정원</span>
              <span className="text-base font-bold text-zinc-900">
                {course['정원']}명
              </span>
            </div>
          </div>

          {/* 전체 세부 정보 그리드 테이블 */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2.5">
              전체 교과목 정보 상세 (courses 테이블)
            </h4>
            <div className="divide-y divide-zinc-100 border border-zinc-100 rounded-xl overflow-hidden bg-white">
              {detailFields.map((field) => {
                const rawValue = course[field.key]
                const displayValue = field.format
                  ? field.format(rawValue)
                  : rawValue !== null && rawValue !== undefined && rawValue !== ''
                  ? String(rawValue)
                  : '-'

                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between py-2.5 px-4 text-xs hover:bg-zinc-50/70 transition-colors"
                  >
                    <span className="text-zinc-500 font-medium w-1/3">
                      {field.label}
                    </span>
                    <span className="text-zinc-900 font-semibold text-right w-2/3 truncate">
                      {displayValue}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 모달 푸터: '장바구니 담기' 버튼 및 닫기 버튼 */}
        <div className="px-6 py-4 bg-zinc-50/80 border-t border-zinc-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdded}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs ${
              isAdded
                ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed border border-zinc-300'
                : 'bg-zinc-950 hover:bg-zinc-800 text-white cursor-pointer active:scale-[0.99]'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5 text-zinc-500" />
                <span>장바구니에 담김 ✓</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>장바구니 담기</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-semibold transition-all cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
