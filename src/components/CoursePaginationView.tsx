'use client'

import { Course } from '@/types/course'
import { CourseCard } from '@/components/CourseCard'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowLeft } from 'lucide-react'

interface CoursePaginationViewProps {
  title: string
  subtitle?: string
  courses: Course[]
  currentPage: number
  onPageChange: (page: number) => void
  onBackToHome?: () => void
  onDetailClick?: (course: Course) => void
}

const ITEMS_PER_PAGE = 24 // 4개씩 6줄 = 24개

export function CoursePaginationView({
  title,
  subtitle,
  courses,
  currentPage,
  onPageChange,
  onBackToHome,
  onDetailClick,
}: CoursePaginationViewProps) {
  const totalItems = courses.length
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1

  // 현재 페이지에 해당하는 24개 항목 슬라이스
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const currentCourses = courses.slice(startIndex, startIndex + ITEMS_PER_PAGE)

  // 페이지 번호 목록 생성 (최대 5개씩 표시)
  const getPageNumbers = () => {
    const pages: number[] = []
    const maxVisible = 5
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let end = Math.min(totalPages, start + maxVisible - 1)

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }
    return pages
  }

  return (
    <div className="space-y-6">
      {/* 뷰 상단 헤더 및 뒤로가기 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-950 transition-colors p-1 -ml-1 rounded hover:bg-zinc-200/60"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>메인 추천으로 돌아가기</span>
              </button>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">
              {title}
            </h2>
            <span className="text-xs font-semibold text-zinc-500">
              총 <strong className="text-zinc-900">{totalItems}</strong>개 과목
            </span>
          </div>
          {subtitle && <p className="text-xs text-zinc-400 mt-1">{subtitle}</p>}
        </div>

        {/* 페이지 상태 간략 정보 */}
        <div className="text-xs text-zinc-500 bg-zinc-100 px-3 py-1.5 rounded-lg border border-zinc-200/80 self-start sm:self-auto">
          페이지 <strong className="text-zinc-900">{currentPage}</strong> / {totalPages}
        </div>
      </div>

      {/* 과목 카드 4개씩 6줄 = 24개 그리드 */}
      {currentCourses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {currentCourses.map((course) => (
            <CourseCard
              key={course['순번']}
              course={course}
              onDetailClick={onDetailClick}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-zinc-400 text-sm bg-white rounded-2xl border border-zinc-200">
          해당 영역에 등록된 교과목이 없습니다.
        </div>
      )}

      {/* 페이지네이션 하단 컨트롤 바 */}
      {totalPages > 1 && (
        <div className="pt-6 pb-12 flex items-center justify-center gap-1.5 select-none">
          {/* 첫 페이지로 이동 */}
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="첫 페이지"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* 이전 페이지로 이동 */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="이전 페이지"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* 페이지 번호 버튼들 */}
          {getPageNumbers().map((num) => {
            const isActive = num === currentPage
            return (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                className={`min-w-9 h-9 px-3 rounded-lg text-xs font-semibold transition-all border ${
                  isActive
                    ? 'bg-zinc-950 text-white border-zinc-950 shadow-xs'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                {num}
              </button>
            )
          })}

          {/* 다음 페이지로 이동 */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="다음 페이지"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* 마지막 페이지로 이동 */}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="마지막 페이지"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
