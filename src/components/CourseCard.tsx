'use client'

import { Course } from '@/types/course'
import { ShoppingCart, Check } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'

interface CourseCardProps {
  course: Course
  onDetailClick?: (course: Course) => void
}

export function CourseCard({ course, onDetailClick }: CourseCardProps) {
  const { isCourseInCart, addToCart } = useCart()

  const courseId = course['순번']
  const isAdded = isCourseInCart(courseId)

  // 시간표 포맷 정리
  const scheduleRaw = course['시간표(교시)'] || course['시간표(시간)'] || '시간표 미정'
  const scheduleClean = scheduleRaw.replace(/\[[^\]]+:\s*/, '').replace(/\]$/, '')

  // 수강가격 포맷팅
  const formattedPrice = course['수강가격']
    ? `${Number(course['수강가격']).toLocaleString()}원`
    : '0원'

  const handleAddToCart = async () => {
    if (isAdded) return
    await addToCart(course)
  }

  return (
    <div className="bg-white rounded-lg border border-zinc-200 shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:shadow-md transition-shadow flex flex-col justify-between overflow-hidden">
      {/* 1. 상단 카드 본문 */}
      <div className="p-5">
        {/* 헤더 행: 좌측 레이블(이수구분 / 이수영역) & 우측 '자세히' 버튼 */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <span className="text-xs text-zinc-500 font-medium tracking-tight">
            {course['이수구분']} · {course['이수영역']}
          </span>

          <button
            type="button"
            onClick={() => onDetailClick?.(course)}
            className="text-[11px] font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200/80 px-2 py-0.5 rounded border border-zinc-200/60 transition-colors shrink-0 cursor-pointer"
          >
            자세히
          </button>
        </div>

        {/* 대형 타이틀 */}
        <h3
          className="text-2xl font-bold text-zinc-950 tracking-tight leading-tight mb-2 line-clamp-1"
          title={course['교과목명']}
        >
          {course['교과목명']}
        </h3>

        {/* 상태 뱃지 */}
        <div className="mb-4">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-amber-200/80 bg-amber-50 text-[11px] font-semibold text-amber-900">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
            <span>{course['성적평가'] || '상대평가'}</span>
          </span>
        </div>

        {/* 2. 회색 패널 정보 박스 */}
        <div className="bg-[#f9fafb] rounded-md p-3.5 border border-zinc-100 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 font-medium">담당교수</span>
            <span className="font-semibold text-zinc-900">
              {course['담당교수'] || '미지정'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-500 font-medium">학점</span>
            <span className="font-semibold text-zinc-900">
              {course['학점']}학점
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-500 font-medium">수강가격</span>
            <span className="font-semibold text-zinc-900">
              {formattedPrice}
            </span>
          </div>

          <div className="border-t border-zinc-200/80 pt-2 flex items-center justify-between">
            <span className="text-zinc-500 font-medium">정원</span>
            <span className="font-bold text-zinc-950 text-sm">
              {course['정원']}명
            </span>
          </div>
        </div>

        {/* 3. 하단 안내문 영역 */}
        <div className="mt-3.5 pt-3 border-t border-zinc-100 text-[11px] text-zinc-400 leading-relaxed">
          <span className="font-medium text-zinc-500">시간표: </span>
          <span className="line-clamp-1">
            {course['강의실'] ? `[${course['강의실']}] ` : ''}
            {scheduleClean}
          </span>
        </div>
      </div>

      {/* 4. 카드 하단: '장바구니 담기' 버튼 / '담김 ✓' 상태 전환 */}
      <div className="p-3 pt-0">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isAdded}
          className={`w-full py-2.5 px-4 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-xs ${
            isAdded
              ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed border border-zinc-300/80'
              : 'bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white cursor-pointer'
          }`}
        >
          {isAdded ? (
            <>
              <Check className="w-3.5 h-3.5 text-zinc-500" />
              <span>담김 ✓</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>장바구니 담기</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
