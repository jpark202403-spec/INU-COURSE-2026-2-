'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  ShoppingBag,
  CreditCard,
  Ban,
  Search,
  Download,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  FileSpreadsheet,
  X,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Layers,
} from 'lucide-react'
import { AdminPasswordModal } from '@/components/AdminPasswordModal'

export default function AdminPage() {
  const router = useRouter()

  // 인증 상태
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)

  // 상단 요약 데이터
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalCompletedOrders: 0,
    totalRevenue: 0,
    totalCancelledOrders: 0,
  })

  // 활성 탭: orders | users | courses | payments
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'courses' | 'payments'>('orders')

  // 주문 목록 상태
  const [orders, setOrders] = useState<any[]>([])
  const [ordersPage, setOrdersPage] = useState(1)
  const [ordersTotalPages, setOrdersTotalPages] = useState(1)
  const [ordersSearch, setOrdersSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null)
  const [isOrderDetailOpen, setIsOrderDetailOpen] = useState(false)

  // 사용자 목록 상태
  const [users, setUsers] = useState<any[]>([])
  const [usersPage, setUsersPage] = useState(1)
  const [usersTotalPages, setUsersTotalPages] = useState(1)
  const [usersSearch, setUsersSearch] = useState('')

  // 과목별 신청 현황
  const [courseStats, setCourseStats] = useState<any[]>([])

  // 결제 현황
  const [paymentCounts, setPaymentCounts] = useState({ pending: 0, paid: 0, failed: 0 })
  const [recentPayments, setRecentPayments] = useState<any[]>([])

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false)

  // 관리자 세션 체크
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/check')
      const data = await res.json()
      if (data.authenticated) {
        setIsAuthenticated(true)
        setIsLoginModalOpen(false)
      } else {
        setIsAuthenticated(false)
        setIsLoginModalOpen(true)
      }
    } catch {
      setIsAuthenticated(false)
      setIsLoginModalOpen(true)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  // 요약 통계 로드
  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/summary')
      if (res.ok) {
        const data = await res.json()
        setSummary(data)
      }
    } catch (e) {
      console.error(e)
    }
  }, [])

  // 주문 목록 로드
  const fetchOrders = useCallback(async (page: number, q: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/admin/orders?page=${page}&q=${encodeURIComponent(q)}`)
      if (res.ok) {
        const data = await res.json()
        setOrders(data.orders || [])
        setOrdersTotalPages(data.totalPages || 1)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 사용자 목록 로드
  const fetchUsers = useCallback(async (page: number, q: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/admin/users?page=${page}&q=${encodeURIComponent(q)}`)
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
        setUsersTotalPages(data.totalPages || 1)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 과목별 신청 현황 로드
  const fetchCourses = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/admin/courses/stats')
      if (res.ok) {
        const data = await res.json()
        setCourseStats(data.stats || [])
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 결제 현황 로드
  const fetchPayments = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/admin/payments')
      if (res.ok) {
        const data = await res.json()
        setPaymentCounts(data.counts || { pending: 0, paid: 0, failed: 0 })
        setRecentPayments(data.recentPayments || [])
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 인증되면 기본 데이터 조회
  useEffect(() => {
    if (isAuthenticated) {
      fetchSummary()
      if (activeTab === 'orders') fetchOrders(ordersPage, ordersSearch)
      else if (activeTab === 'users') fetchUsers(usersPage, usersSearch)
      else if (activeTab === 'courses') fetchCourses()
      else if (activeTab === 'payments') fetchPayments()
    }
  }, [isAuthenticated, activeTab, ordersPage, usersPage, fetchSummary, fetchOrders, fetchUsers, fetchCourses, fetchPayments])

  // 관리자 로그아웃
  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    setIsAuthenticated(false)
    router.push('/')
  }

  // 주문 상세 열기
  const handleOpenOrderDetail = async (orderId: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`)
      if (res.ok) {
        const data = await res.json()
        setSelectedOrder(data.order)
        setIsOrderDetailOpen(true)
      }
    } catch (e) {
      console.error(e)
    }
  }

  // CSV 다운로드 핸들러
  const handleExportCSV = (type: 'orders' | 'courses') => {
    window.open(`/api/admin/export?type=${type}`, '_blank')
  }

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-zinc-900 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-zinc-900 flex flex-col font-sans">
      {/* 1. 상단 네비게이션 헤더 */}
      <header className="sticky top-0 z-40 bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-zinc-950 text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-zinc-950 tracking-tight">
              인천대학교 기초교육원 관리자 콘솔
            </h1>
            <p className="text-xs text-zinc-400">
              수강신청 및 결제 운영 현황 통합 모니터링 (조회 전용)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
          >
            학생 화면으로
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>로그아웃</span>
          </button>
        </div>
      </header>

      {/* 2. 메인 컨텐츠 영역 */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-6">
        {/* 상단 요약 카드 4개 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 카드 1: 총 가입자 수 */}
          <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-400 mb-1">총 가입자 수</p>
              <h3 className="text-2xl font-black text-zinc-950">
                {summary.totalUsers.toLocaleString()}명
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-700">
              <Users className="w-6 h-6" />
            </div>
          </div>

          {/* 카드 2: 총 주문 수 (completed) */}
          <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-400 mb-1">총 주문 건수</p>
              <h3 className="text-2xl font-black text-emerald-600">
                {summary.totalCompletedOrders.toLocaleString()}건
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
              <ShoppingBag className="w-6 h-6" />
            </div>
          </div>

          {/* 카드 3: 총 매출 */}
          <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-400 mb-1">총 수강 매출</p>
              <h3 className="text-2xl font-black text-zinc-950">
                {summary.totalRevenue.toLocaleString()}원
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-zinc-950 flex items-center justify-center text-white">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          {/* 카드 4: 취소 건수 */}
          <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-400 mb-1">주문 취소 건수</p>
              <h3 className="text-2xl font-black text-red-600">
                {summary.totalCancelledOrders.toLocaleString()}건
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600 border border-red-100">
              <Ban className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* 탭 네비게이션 & 액션 버튼 */}
        <div className="bg-white rounded-3xl border border-zinc-200/90 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'orders', label: '주문 목록' },
              { id: 'users', label: '사용자 목록' },
              { id: 'courses', label: '과목별 신청 현황' },
              { id: 'payments', label: '결제 현황(대기/실패)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-zinc-950 text-white shadow-2xs'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            {activeTab === 'orders' && (
              <button
                type="button"
                onClick={() => handleExportCSV('orders')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 shadow-2xs transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-zinc-500" />
                <span>주문 CSV 내보내기</span>
              </button>
            )}

            {activeTab === 'courses' && (
              <button
                type="button"
                onClick={() => handleExportCSV('courses')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 shadow-2xs transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-zinc-500" />
                <span>과목 통계 CSV 내보내기</span>
              </button>
            )}
          </div>
        </div>

        {/* 탭 1: 주문 목록 */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-3xl border border-zinc-200/90 shadow-xs overflow-hidden">
            {/* 검색 바 */}
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setOrdersPage(1)
                  fetchOrders(1, ordersSearch)
                }}
                className="flex items-center gap-2 w-full max-w-md"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ordersSearch}
                    onChange={(e) => setOrdersSearch(e.target.value)}
                    placeholder="주문번호 검색"
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  검색
                </button>
              </form>

              <button
                type="button"
                onClick={() => fetchOrders(ordersPage, ordersSearch)}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
                title="새로고침"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* 테이블 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">주문번호</th>
                    <th className="px-5 py-3.5">주문일시</th>
                    <th className="px-5 py-3.5">사용자 이메일</th>
                    <th className="px-5 py-3.5 text-center">과목수</th>
                    <th className="px-5 py-3.5 text-center">총학점</th>
                    <th className="px-5 py-3.5 text-right">총 수강가격</th>
                    <th className="px-5 py-3.5 text-center">결제키</th>
                    <th className="px-5 py-3.5 text-center">상태</th>
                    <th className="px-5 py-3.5 text-center">상세</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.length === 0 && !isLoading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-zinc-400">
                        조회된 주문 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-zinc-50/70 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-zinc-900">
                          {o.order_no}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-500 whitespace-nowrap">
                          {new Date(o.created_at).toLocaleString('ko-KR', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-600 font-medium">
                          {o.user_email}
                        </td>
                        <td className="px-5 py-3.5 text-center font-semibold text-zinc-700">
                          {o.total_count}
                        </td>
                        <td className="px-5 py-3.5 text-center text-zinc-600">
                          {o.total_credits}학점
                        </td>
                        <td className="px-5 py-3.5 text-right font-extrabold text-zinc-950">
                          {Number(o.total_price).toLocaleString()}원
                        </td>
                        <td className="px-5 py-3.5 text-center font-mono text-[10px] text-zinc-500">
                          {o.has_payment_key ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              {o.payment_key || '결제완료'}
                            </span>
                          ) : (
                            <span className="text-zinc-300">-</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              o.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-zinc-200 text-zinc-600'
                            }`}
                          >
                            {o.status === 'completed' ? '주문완료' : '취소됨'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleOpenOrderDetail(o.id)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            상세보기
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* 페이지네이션 */}
            <div className="px-5 py-3.5 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
              <span>페이지 {ordersPage} / {ordersTotalPages}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={ordersPage <= 1}
                  onClick={() => {
                    const prev = ordersPage - 1
                    setOrdersPage(prev)
                    fetchOrders(prev, ordersSearch)
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={ordersPage >= ordersTotalPages}
                  onClick={() => {
                    const next = ordersPage + 1
                    setOrdersPage(next)
                    fetchOrders(next, ordersSearch)
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 탭 2: 사용자 목록 */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl border border-zinc-200/90 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setUsersPage(1)
                  fetchUsers(1, usersSearch)
                }}
                className="flex items-center gap-2 w-full max-w-md"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={usersSearch}
                    onChange={(e) => setUsersSearch(e.target.value)}
                    placeholder="이름 또는 이메일 검색"
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  검색
                </button>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">이름</th>
                    <th className="px-5 py-3.5">이메일</th>
                    <th className="px-5 py-3.5">가입일시</th>
                    <th className="px-5 py-3.5 text-center">장바구니 담긴 수</th>
                    <th className="px-5 py-3.5 text-center">주문 건수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {users.length === 0 && !isLoading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-zinc-400">
                        가입된 사용자가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-zinc-50/70 transition-colors">
                        <td className="px-5 py-3.5 font-bold text-zinc-900">{u.name}</td>
                        <td className="px-5 py-3.5 text-zinc-600 font-medium">{u.email}</td>
                        <td className="px-5 py-3.5 text-zinc-500 whitespace-nowrap">
                          {new Date(u.created_at).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold text-zinc-800">
                          {u.cart_count}개
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold text-zinc-800">
                          {u.order_count}건
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3.5 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
              <span>페이지 {usersPage} / {usersTotalPages}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={usersPage <= 1}
                  onClick={() => {
                    const prev = usersPage - 1
                    setUsersPage(prev)
                    fetchUsers(prev, usersSearch)
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={usersPage >= usersTotalPages}
                  onClick={() => {
                    const next = usersPage + 1
                    setUsersPage(next)
                    fetchUsers(next, usersSearch)
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 탭 3: 과목별 신청 현황 */}
        {activeTab === 'courses' && (
          <div className="bg-white rounded-3xl border border-zinc-200/90 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
              <h4 className="text-xs font-bold text-zinc-700">과목별 정원 대비 신청률</h4>
              <span className="text-[11px] text-zinc-400">취소된 주문 제외 실신청 기준</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">과목명</th>
                    <th className="px-5 py-3.5">이수구분</th>
                    <th className="px-5 py-3.5 text-center">정원</th>
                    <th className="px-5 py-3.5 text-center">현재 신청</th>
                    <th className="px-5 py-3.5 text-center">잔여 정원</th>
                    <th className="px-5 py-3.5">신청률 현황</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {courseStats.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-zinc-900">{c.course_name}</td>
                      <td className="px-5 py-3.5 text-zinc-500 font-medium">{c.category} · {c.area}</td>
                      <td className="px-5 py-3.5 text-center font-semibold text-zinc-700">{c.capacity}명</td>
                      <td className="px-5 py-3.5 text-center font-bold text-zinc-950">{c.current_orders}명</td>
                      <td className="px-5 py-3.5 text-center font-bold text-emerald-600">{c.remaining}명</td>
                      <td className="px-5 py-3.5 w-64">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                c.rate >= 90
                                  ? 'bg-red-500'
                                  : c.rate >= 60
                                  ? 'bg-amber-500'
                                  : 'bg-zinc-900'
                              }`}
                              style={{ width: `${c.rate}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-zinc-700 w-10 text-right">
                            {c.rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 탭 4: 결제 현황 (pending_payments) */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            {/* 결제 상태별 건수 요약 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-400 mb-1">결제 대기 (pending)</p>
                  <h4 className="text-xl font-bold text-amber-600">{paymentCounts.pending}건</h4>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  P
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-400 mb-1">결제 완료 (paid)</p>
                  <h4 className="text-xl font-bold text-emerald-600">{paymentCounts.paid}건</h4>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  ✓
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-400 mb-1">결제 실패/취소 (failed)</p>
                  <h4 className="text-xl font-bold text-red-600">{paymentCounts.failed}건</h4>
                </div>
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                  ✕
                </div>
              </div>
            </div>

            {/* 최근 결제 시도 내역 */}
            <div className="bg-white rounded-3xl border border-zinc-200/90 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-700">최근 결제 시도 내역</h4>
                <span className="text-[11px] text-zinc-400">최근 15건</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">토스 Order ID</th>
                      <th className="px-5 py-3.5">주문명</th>
                      <th className="px-5 py-3.5">사용자 이메일</th>
                      <th className="px-5 py-3.5 text-right">금액</th>
                      <th className="px-5 py-3.5 text-center">상태</th>
                      <th className="px-5 py-3.5 text-center">결제키</th>
                      <th className="px-5 py-3.5">일시</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {recentPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-50/70 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-[11px] text-zinc-700">{p.order_id}</td>
                        <td className="px-5 py-3.5 font-bold text-zinc-900">{p.order_name}</td>
                        <td className="px-5 py-3.5 text-zinc-600">{p.user_email}</td>
                        <td className="px-5 py-3.5 text-right font-extrabold text-zinc-950">
                          {Number(p.amount).toLocaleString()}원
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.status === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.status === 'failed'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center font-mono text-[10px] text-zinc-400">
                          {p.payment_key || '-'}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-400 text-[11px] whitespace-nowrap">
                          {new Date(p.created_at).toLocaleString('ko-KR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 3. 주문 상세 모달 (order_items 스냅샷) */}
      {isOrderDetailOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsOrderDetailOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
              <div>
                <h3 className="text-base font-bold text-zinc-950">
                  주문 상세 정보 ({selectedOrder.order_no})
                </h3>
                <p className="text-[11px] text-zinc-400">
                  주문자: {selectedOrder.user_email} ({selectedOrder.user_name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOrderDetailOpen(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-zinc-50 p-4 rounded-2xl border border-zinc-100 text-xs">
                <div>
                  <span className="text-zinc-400">주문일시:</span>{' '}
                  <span className="font-semibold text-zinc-800">
                    {new Date(selectedOrder.created_at).toLocaleString('ko-KR')}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">주문상태:</span>{' '}
                  <span className="font-bold text-zinc-950">
                    {selectedOrder.status === 'completed' ? '주문완료' : '취소됨'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">총 결제금액:</span>{' '}
                  <span className="font-extrabold text-zinc-950">
                    {Number(selectedOrder.total_price).toLocaleString()}원
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">결제키(마스킹):</span>{' '}
                  <span className="font-mono text-zinc-700">
                    {selectedOrder.payment_key || selectedOrder.toss_payment_key || '없음'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-zinc-700 mb-2">신청 과목 스냅샷 목록</h4>
                <div className="space-y-2">
                  {(selectedOrder.order_items || []).map((item: any) => (
                    <div
                      key={item.id}
                      className="p-3 bg-white rounded-xl border border-zinc-200 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400 font-medium">
                          {item['이수구분']} · {item['이수영역']}
                        </span>
                        <span className="font-bold text-zinc-950">
                          {Number(item['수강가격'] || 0).toLocaleString()}원
                        </span>
                      </div>
                      <h5 className="font-bold text-zinc-900">{item['교과목명']}</h5>
                      <div className="text-[11px] text-zinc-500 flex items-center justify-between pt-1 border-t border-zinc-100">
                        <span>
                          {item['담당교수'] || '미지정'} · {item['학점']}학점
                        </span>
                        <span className="text-zinc-400">{item['시간표'] || '시간표 미정'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-zinc-50/80 border-t border-zinc-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOrderDetailOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 미인증 시 띄우는 관리자 로그인 모달 */}
      <AdminPasswordModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false)
          router.push('/')
        }}
        onSuccess={() => {
          setIsAuthenticated(true)
          setIsLoginModalOpen(false)
        }}
      />
    </div>
  )
}
