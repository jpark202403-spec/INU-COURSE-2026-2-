'use client'

import { useState } from 'react'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import { AdminPasswordModal } from '@/components/AdminPasswordModal'
import {
  Menu,
  ChevronDown,
  Layers,
  GraduationCap,
  BookOpen,
  Library,
  SlidersHorizontal,
  BookmarkCheck,
  Shield,
} from 'lucide-react'

interface CourseSidebarProps {
  selectedCategory?: string
  selectedArea?: string
  onSelect?: (category: string, area: string) => void
}

export function CourseSidebar({
  selectedCategory = '',
  selectedArea = '',
  onSelect,
}: CourseSidebarProps) {
  // 관리자 비밀번호 모달 상태
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false)

  // 상위 메뉴 확장/축소 상태 관리
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    핵심교양: true,
    심화교양: true,
    기초교양: true,
  })

  const toggleCategory = (categoryName: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }))
  }

  const handleSelectArea = (category: string, area: string) => {
    onSelect?.(category, area)
  }

  const getCategoryIcon = (name: string) => {
    switch (name) {
      case '핵심교양':
        return <BookmarkCheck className="w-4 h-4 text-zinc-300" />
      case '심화교양':
        return <BookOpen className="w-4 h-4 text-zinc-300" />
      case '기초교양':
        return <GraduationCap className="w-4 h-4 text-zinc-300" />
      default:
        return <Library className="w-4 h-4 text-zinc-300" />
    }
  }

  return (
    <aside className="w-72 min-h-screen bg-[#1c1c1e] text-[#f2f2f7] flex flex-col p-3 select-none border-r border-[#2c2c2e] shrink-0">
      {/* Sidebar Header (design_ref1 스타일) */}
      <div className="flex items-center justify-between px-3 py-3 mb-2 rounded-xl bg-[#2c2c2e]/60 border border-[#3a3a3c]/50">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-zinc-400" />
          <span className="text-sm font-semibold tracking-tight text-white">교과목 카테고리</span>
        </div>
        <button
          type="button"
          className="text-zinc-400 hover:text-white transition-colors p-1 rounded-md hover:bg-[#3a3a3c]"
          title="메뉴"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* Menu Subtitle */}
      <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
        이수구분 &amp; 이수영역
      </div>

      {/* Menu List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto">
        {COURSE_MENU_DATA.map((item) => {
          const isOpen = !!openCategories[item.name]
          const isCategorySelected = selectedCategory === item.name

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[#242426] border border-[#323234]/70 overflow-hidden transition-all duration-200"
            >
              {/* 상위 메뉴 헤더 (이수구분) */}
              <button
                type="button"
                onClick={() => toggleCategory(item.name)}
                className={`w-full flex items-center justify-between px-3.5 py-3 text-left transition-colors ${
                  isCategorySelected
                    ? 'bg-[#2c2c2e] text-white'
                    : 'hover:bg-[#2c2c2e]/70 text-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-[#18181b] border border-zinc-700/60 flex items-center justify-center">
                    {getCategoryIcon(item.name)}
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400 font-medium leading-none mb-1">
                      이수구분
                    </div>
                    <div className="text-sm font-semibold text-zinc-100">
                      {item.name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-[#1c1c1e] text-zinc-400 font-mono border border-zinc-700/40">
                    {item.areas.length}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? 'transform rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {/* 하위 메뉴 영역 (이수영역) */}
              {isOpen && (
                <div className="px-2 pt-1 pb-2 space-y-1 bg-[#1e1e20]/60 border-t border-[#303032]">
                  {/* 전체 보기 옵션 (이수구분 전체) */}
                  <button
                    type="button"
                    onClick={() => handleSelectArea(item.name, '')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      isCategorySelected && selectedArea === ''
                        ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#2c2c2e]'
                    }`}
                  >
                    <span>전체 영역 ({item.name})</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isCategorySelected && selectedArea === ''
                          ? 'bg-zinc-950'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>

                  {/* 세부 이수영역 항목들 (클릭 시 해당 영역으로 즉시 필터링 이동) */}
                  {item.areas.map((area) => {
                    const isAreaActive =
                      isCategorySelected && selectedArea === area

                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => handleSelectArea(item.name, area)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all ${
                          isAreaActive
                            ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-sm'
                            : 'text-zinc-300 hover:text-white hover:bg-[#2c2c2e]'
                        }`}
                      >
                        <span className="truncate">{area}</span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAreaActive
                              ? 'bg-zinc-950'
                              : 'bg-zinc-600/50 group-hover:bg-zinc-400'
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="mt-auto pt-3 space-y-2 border-t border-[#2c2c2e]">
        <button
          type="button"
          onClick={() => {
            onSelect?.('', '')
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-[#2c2c2e] hover:bg-[#38383a] text-xs font-medium text-zinc-300 hover:text-white flex items-center justify-center gap-2 border border-[#3e3e42] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>메인 화면으로 (초기화)</span>
        </button>

        {/* 하단 관리자 메뉴 버튼 (작고 흐릿하게 opacity 처리) */}
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setIsAdminModalOpen(true)}
            className="text-[11px] text-zinc-400 opacity-40 hover:opacity-100 transition-opacity flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-[#2c2c2e] cursor-pointer"
          >
            <Shield className="w-3 h-3" />
            <span>관리자</span>
          </button>
        </div>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  )
}
