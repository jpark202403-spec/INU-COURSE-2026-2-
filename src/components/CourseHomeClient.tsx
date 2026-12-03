'use client'

import { useState, useMemo } from 'react'
import { Course } from '@/types/course'
import { CourseSidebar } from '@/components/CourseSidebar'
import { CourseSearchBar, SearchFilters } from '@/components/CourseSearchBar'
import { CourseCard } from '@/components/CourseCard'
import { CourseDetailModal } from '@/components/CourseDetailModal'
import { CoursePaginationView } from '@/components/CoursePaginationView'
import { LoginModal } from '@/components/LoginModal'
import { CartDrawer } from '@/components/CartDrawer'
import { OrderDrawer } from '@/components/OrderDrawer'
import { UserProfileMenu } from '@/components/UserProfileMenu'
import { OrderSuccessModal } from '@/components/OrderSuccessModal'
import { OrderSummary } from '@/types/order'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useEffect } from 'react'
import { BookOpen, Sparkles, Compass, Plus, LogIn, ShoppingCart, FileText } from 'lucide-react'

interface CourseHomeClientProps {
  allCourses: Course[]
  basicCourses: Course[]
  coreCourses: Course[]
  deepCourses: Course[]
}

export function CourseHomeClient({
  allCourses,
  basicCourses,
  coreCourses,
  deepCourses,
}: CourseHomeClientProps) {
  const { user } = useAuth()
  const { totalCount, setLoginModalOpener } = useCart()

  // 모달 및 드로어 상태 관리
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)
  const [isOrderDrawerOpen, setIsOrderDrawerOpen] = useState(false)
  const [successOrderSummary, setSuccessOrderSummary] = useState<OrderSummary | null>(null)
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false)

  const { fetchCartItems, showToast } = useCart()

  // URL 파라미터로 결제 성공/실패 여부 감지
  useEffect(() => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams(window.location.search)
    const paymentSuccess = params.get('payment_success')
    const paymentFail = params.get('payment_fail')
    const paymentError = params.get('payment_error')
    const orderNo = params.get('order_no')
    const totalPrice = params.get('total_price')

    const openCartParam = params.get('open_cart')
    const openOrdersParam = params.get('open_orders')

    if (openCartParam === 'true') {
      setIsCartDrawerOpen(true)
      window.history.replaceState({}, '', window.location.pathname)
    } else if (openOrdersParam === 'true') {
      setIsOrderDrawerOpen(true)
      window.history.replaceState({}, '', window.location.pathname)
    }

    if (paymentSuccess === 'true') {
      // 결제 성공 처리: 장바구니 갱신 및 주문완료 팝업 노출
      fetchCartItems()
      if (orderNo) {
        setSuccessOrderSummary({
          order_id: '',
          order_no: orderNo,
          total_count: 0,
          total_credits: 0,
          total_price: Number(totalPrice) || 0,
        })
        setIsSuccessModalOpen(true)
      }
      showToast('결제가 성공적으로 승인되었습니다!', 'success')
      // URL 클린업
      window.history.replaceState({}, '', window.location.pathname)
    } else if (paymentFail === 'true' || paymentError) {
      // 결제 실패 또는 오류: 장바구니 패널 다시 열기 및 토스트 알림
      setIsCartDrawerOpen(true)
      if (paymentError) {
        showToast(decodeURIComponent(paymentError), 'error')
      }
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [fetchCartItems, showToast])

  // CartContext에 비로그인 시 열릴 로그인 팝업 핸들러 연결
  useEffect(() => {
    setLoginModalOpener(() => {
      setIsLoginModalOpen(true)
    })
  }, [setLoginModalOpener])

  // 뷰 모드
  const [viewMode, setViewMode] = useState<'home' | 'category' | 'search'>('home')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedArea, setSelectedArea] = useState<string>('')

  // 상단 검색창 상태
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    searchType: 'courseName',
    keyword: '',
    category: 'all',
    area: 'all',
  })

  // 페이지네이션 현재 페이지 (24개씩)
  const [currentPage, setCurrentPage] = useState<number>(1)

  const handleOpenDetail = (course: Course) => {
    setSelectedCourse(course)
    setIsDetailModalOpen(true)
  }

  const handleCloseDetail = () => {
    setIsDetailModalOpen(false)
    setSelectedCourse(null)
  }

  // 상단 '+' 버튼 클릭 시
  const handlePlusClick = (categoryName: string) => {
    setSelectedCategory(categoryName)
    setSelectedArea('')
    setCurrentPage(1)
    setViewMode('category')
  }

  // 좌측 사이드바 메뉴 클릭 시
  const handleSidebarSelect = (category: string, area: string) => {
    if (!category && !area) {
      setViewMode('home')
      setSelectedCategory('')
      setSelectedArea('')
      setCurrentPage(1)
      return
    }

    setSelectedCategory(category)
    setSelectedArea(area)
    setCurrentPage(1)
    setViewMode('category')
  }

  // 상단 검색창에서 검색 이벤트 발생 시
  const handleSearch = (filters: SearchFilters) => {
    setSearchFilters(filters)
    setCurrentPage(1)

    const hasKeyword = filters.keyword.trim().length > 0
    const hasCategory = filters.category !== 'all'
    const hasArea = filters.area !== 'all'

    if (hasKeyword || hasCategory || hasArea) {
      setViewMode('search')
    } else {
      setViewMode('home')
    }
  }

  const handleSearchReset = () => {
    setSearchFilters({
      searchType: 'courseName',
      keyword: '',
      category: 'all',
      area: 'all',
    })
    setCurrentPage(1)
    setViewMode('home')
  }

  // 필터링된 결과 데이터 계산
  const displayedCourses = useMemo(() => {
    if (viewMode === 'search') {
      const kw = searchFilters.keyword.trim().toLowerCase()
      return allCourses.filter((course) => {
        if (searchFilters.category !== 'all' && course['이수구분'] !== searchFilters.category) {
          return false
        }
        if (searchFilters.area !== 'all' && course['이수영역'] !== searchFilters.area) {
          return false
        }
        if (kw) {
          if (searchFilters.searchType === 'courseName') {
            const courseName = (course['교과목명'] || '').toLowerCase()
            const engName = (course['교과목명(영문)'] || '').toLowerCase()
            if (!courseName.includes(kw) && !engName.includes(kw)) {
              return false
            }
          } else if (searchFilters.searchType === 'professor') {
            const profName = (course['담당교수'] || '').toLowerCase()
            if (!profName.includes(kw)) {
              return false
            }
          }
        }
        return true
      })
    }

    if (viewMode === 'category') {
      return allCourses.filter((course) => {
        if (selectedCategory && course['이수구분'] !== selectedCategory) return false
        if (selectedArea && course['이수영역'] !== selectedArea) return false
        return true
      })
    }

    return []
  }, [viewMode, allCourses, searchFilters, selectedCategory, selectedArea])

  const paginationTitle =
    viewMode === 'search'
      ? searchFilters.keyword.trim()
        ? `"${searchFilters.keyword}" 검색 결과`
        : '조건별 교과목 검색 결과'
      : selectedArea
      ? `${selectedCategory} > ${selectedArea}`
      : `${selectedCategory} 전체 과목`

  const paginationSubtitle =
    viewMode === 'search'
      ? `${
          searchFilters.searchType === 'courseName' ? '교과목명' : '담당교수명'
        } 검색 조건에 일치하는 교과목 목록입니다.`
      : selectedArea
      ? `${selectedCategory} 내 ${selectedArea} 영역의 전체 교과목 목록입니다.`
      : `${selectedCategory}에 개설된 모든 교과목 목록입니다.`

  return (
    <div className="flex min-h-screen bg-[#f8f9fa]">
      {/* 1. 좌측 메뉴 (design_ref1 스타일) */}
      <CourseSidebar
        selectedCategory={viewMode === 'category' ? selectedCategory : ''}
        selectedArea={viewMode === 'category' ? selectedArea : ''}
        onSelect={handleSidebarSelect}
      />

      {/* 2. 우측 메인 컨텐츠 영역 */}
      <main className="flex-1 p-6 md:p-8 max-w-[1600px] overflow-y-auto">
        {/* 상단 헤더 바 */}
        <div className="flex items-center justify-between pb-5 mb-6 border-b border-zinc-200">
          <div>
            <h1 className="text-xl font-bold text-zinc-950 tracking-tight">
              인천대학교 교과목 조회 시스템
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              교양 및 전공 과목 수강신청 정보 안내
            </p>
          </div>

          {/* 오른쪽 상단 액션 영역: [주문내역(로그인시)] + [장바구니] + [프로필 팝오버 / 로그인 링크] */}
          <div className="flex items-center gap-2.5">
            {/* 로그인한 경우에만 '주문내역' 링크 표시 */}
            {user && (
              <button
                type="button"
                onClick={() => setIsOrderDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-zinc-950 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-500" />
                <span>주문내역</span>
              </button>
            )}

            {/* 장바구니 링크 버튼 & 담긴 과목 수 배지 */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  setIsLoginModalOpen(true)
                } else {
                  setIsCartDrawerOpen(true)
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-zinc-950 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5 text-zinc-500" />
                <span>장바구니</span>
              </div>
              {totalCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-zinc-900 text-white text-[11px] font-bold flex items-center justify-center animate-in zoom-in-75 duration-200">
                  {totalCount}
                </span>
              )}
            </button>

            {/* 로그인 시 [프로필 사진 + 호버 signout 팝오버], 비로그인 시 [로그인 링크] */}
            {user ? (
              <UserProfileMenu />
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-zinc-300" />
                <span>로그인</span>
              </button>
            )}
          </div>
        </div>

        {/* 상단 검색 바 (교과목명/교수명 옵션 + 실시간 검색 연동) */}
        <CourseSearchBar onSearch={handleSearch} onReset={handleSearchReset} />

        {viewMode !== 'home' ? (
          /* 검색 결과 또는 카테고리 전체보기: 4개씩 6줄 = 24개 그리드 페이지네이션 뷰 */
          <CoursePaginationView
            title={paginationTitle}
            subtitle={paginationSubtitle}
            courses={displayedCourses}
            currentPage={currentPage}
            onPageChange={(page) => {
              setCurrentPage(page)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onBackToHome={() => {
              setViewMode('home')
              setSelectedCategory('')
              setSelectedArea('')
            }}
            onDetailClick={handleOpenDetail}
          />
        ) : (
          /* 기본 홈 화면 (4개씩 2줄 랜덤 추천 3개 섹션) */
          <div className="space-y-12">
            {/* 섹션 1: 학문의 기초 (기초교양) */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-zinc-900 text-white">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-zinc-900">학문의 기초 (기초교양)</h2>
                    <button
                      type="button"
                      onClick={() => handlePlusClick('기초교양')}
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-100 hover:bg-zinc-900 hover:text-white text-zinc-600 transition-colors border border-zinc-200 cursor-pointer"
                      title="기초교양 전체보기 (4개씩 6줄)"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlusClick('기초교양')}
                  className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
                >
                  전체보기 &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {basicCourses.map((course) => (
                  <CourseCard
                    key={course['순번']}
                    course={course}
                    onDetailClick={handleOpenDetail}
                  />
                ))}
              </div>
            </section>

            {/* 섹션 2: 핵심교양 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-zinc-900 text-white">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-zinc-900">핵심교양</h2>
                    <button
                      type="button"
                      onClick={() => handlePlusClick('핵심교양')}
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-100 hover:bg-zinc-900 hover:text-white text-zinc-600 transition-colors border border-zinc-200 cursor-pointer"
                      title="핵심교양 전체보기 (4개씩 6줄)"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlusClick('핵심교양')}
                  className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
                >
                  전체보기 &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {coreCourses.map((course) => (
                  <CourseCard
                    key={course['순번']}
                    course={course}
                    onDetailClick={handleOpenDetail}
                  />
                ))}
              </div>
            </section>

            {/* 섹션 3: 심화교양 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-zinc-900 text-white">
                    <Compass className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-zinc-900">심화교양</h2>
                    <button
                      type="button"
                      onClick={() => handlePlusClick('심화교양')}
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-100 hover:bg-zinc-900 hover:text-white text-zinc-600 transition-colors border border-zinc-200 cursor-pointer"
                      title="심화교양 전체보기 (4개씩 6줄)"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlusClick('심화교양')}
                  className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
                >
                  전체보기 &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {deepCourses.map((course) => (
                  <CourseCard
                    key={course['순번']}
                    course={course}
                    onDetailClick={handleOpenDetail}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* 1. 자세히 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetail}
      />

      {/* 2. 로그인 팝업 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 3. 장바구니 우측 슬라이드 드로어 패널 */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        onOpenOrders={() => setIsOrderDrawerOpen(true)}
      />

      {/* 4. 주문내역 우측 슬라이드 드로어 패널 */}
      <OrderDrawer
        isOpen={isOrderDrawerOpen}
        onClose={() => setIsOrderDrawerOpen(false)}
      />

      {/* 5. 결제 성공 후 주문완료 팝업 */}
      {successOrderSummary && (
        <OrderSuccessModal
          isOpen={isSuccessModalOpen}
          orderSummary={successOrderSummary}
          onClose={() => setIsSuccessModalOpen(false)}
          onViewOrders={() => {
            setIsSuccessModalOpen(false)
            setIsOrderDrawerOpen(true)
          }}
        />
      )}
    </div>
  )
}
