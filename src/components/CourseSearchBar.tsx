'use client'

import { useState } from 'react'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import { Search, ChevronDown, RotateCcw } from 'lucide-react'

export interface SearchFilters {
  searchType: 'courseName' | 'professor'
  keyword: string
  category: string
  area: string
}

interface CourseSearchBarProps {
  onSearch?: (filters: SearchFilters) => void
  onReset?: () => void
}

export function CourseSearchBar({ onSearch, onReset }: CourseSearchBarProps) {
  const [searchType, setSearchType] = useState<'courseName' | 'professor'>('courseName')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedArea, setSelectedArea] = useState<string>('all')
  const [keyword, setKeyword] = useState<string>('')

  // 선택된 이수구분에 따른 하위 이수영역 옵션 추출
  const availableAreas =
    selectedCategory === 'all'
      ? []
      : COURSE_MENU_DATA.find((c) => c.name === selectedCategory)?.areas || []

  const handleCategoryChange = (val: string) => {
    setSelectedCategory(val)
    setSelectedArea('all') // 상위 변경 시 하위 영역 리셋
    triggerSearch({ category: val, area: 'all' })
  }

  const handleAreaChange = (val: string) => {
    setSelectedArea(val)
    triggerSearch({ area: val })
  }

  const handleSearchTypeChange = (type: 'courseName' | 'professor') => {
    setSearchType(type)
    triggerSearch({ searchType: type })
  }

  const handleKeywordChange = (val: string) => {
    setKeyword(val)
    // 교과목명/교수명 일부를 입력하는 즉시 실시간 검색 결과 필터링
    triggerSearch({ keyword: val })
  }

  const triggerSearch = (overrides?: Partial<SearchFilters>) => {
    onSearch?.({
      searchType: overrides?.searchType ?? searchType,
      keyword: overrides?.keyword !== undefined ? overrides.keyword : keyword,
      category: overrides?.category ?? selectedCategory,
      area: overrides?.area ?? selectedArea,
    })
  }

  const handleReset = () => {
    setSearchType('courseName')
    setSelectedCategory('all')
    setSelectedArea('all')
    setKeyword('')
    onReset?.()
  }

  return (
    <div className="w-full bg-white rounded-2xl border border-zinc-200/90 shadow-sm p-4 mb-8">
      <div className="flex flex-col md:flex-row gap-2.5 items-center">
        {/* 1. 검색 대상 옵션: 교과목명 vs 교수명 */}
        <div className="relative w-full md:w-36 shrink-0">
          <select
            value={searchType}
            onChange={(e) =>
              handleSearchTypeChange(e.target.value as 'courseName' | 'professor')
            }
            className="w-full appearance-none bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs font-semibold py-2.5 pl-3 pr-8 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all cursor-pointer"
          >
            <option value="courseName">교과목명 검색</option>
            <option value="professor">담당교수명 검색</option>
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 2. 이수구분 선택 옵션 */}
        <div className="relative w-full md:w-38 shrink-0">
          <select
            value={selectedCategory}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full appearance-none bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium py-2.5 pl-3 pr-8 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all cursor-pointer"
          >
            <option value="all">이수구분 전체</option>
            {COURSE_MENU_DATA.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 3. 이수영역 선택 옵션 */}
        <div className="relative w-full md:w-44 shrink-0">
          <select
            value={selectedArea}
            onChange={(e) => handleAreaChange(e.target.value)}
            disabled={selectedCategory === 'all'}
            className="w-full appearance-none bg-zinc-50 hover:bg-zinc-100 disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed text-zinc-800 text-xs font-medium py-2.5 pl-3 pr-8 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all cursor-pointer"
          >
            <option value="all">이수영역 전체</option>
            {availableAreas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 4. 검색어 입력창 (교과목명 또는 교수명 일부 검색) */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            placeholder={
              searchType === 'courseName'
                ? '교과목명 일부를 입력하세요 (예: 미학, 컴퓨터, 글쓰기)'
                : '담당교수명을 입력하세요 (예: 윤영규, 김)'
            }
            className="w-full bg-zinc-50 hover:bg-zinc-100/80 focus:bg-white text-zinc-900 text-xs font-medium py-2.5 pl-9.5 pr-4 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 placeholder:text-zinc-400 transition-all"
          />
        </div>

        {/* 5. 검색 초기화 버튼 */}
        {(keyword || selectedCategory !== 'all' || selectedArea !== 'all') && (
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1 shrink-0 cursor-pointer"
            title="검색 조건 초기화"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">초기화</span>
          </button>
        )}
      </div>
    </div>
  )
}
