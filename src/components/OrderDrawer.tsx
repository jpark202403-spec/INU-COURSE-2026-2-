'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { Order, OrderItem } from '@/types/order'
import {
  X,
  FileText,
  ChevronDown,
  Calendar,
  RotateCw,
  Ban,
  ShoppingCart,
  Loader2,
} from 'lucide-react'

interface OrderDrawerProps {
  isOpen: boolean
  onClose: () => void
}

const PAGE_SIZE = 10

export function OrderDrawer({ isOpen, onClose }: OrderDrawerProps) {
  const { user } = useAuth()
  const { isCourseInCart, showToast } = useCart()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [page, setPage] = useState(0)
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'cancelled'>('all')

  // 아코디언 형태로 펼쳐진 주문 ID Set
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<string>>(new Set())

  // 취소 처리 중인 주문 ID
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null)

  // 다시 담기 처리 중인 주문 ID
  const [readdingOrderId, setReaddingOrderId] = useState<string | null>(null)

  const supabase = createClient()

  // 주문 목록 로드 함수
  const fetchOrders = async (pageNum: number, isRefresh = false) => {
    if (!user) return

    try {
      setIsLoading(true)
      const from = pageNum * PAGE_SIZE
      const to = from + PAGE_SIZE - 1

      const { data, error, count } = await supabase
        .from('orders')
        .select('*, order_items(*)', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) {
        console.error('Error fetching orders:', JSON.stringify(error, null, 2) !== '{}' ? error : error.message || error)
      } else {
        const fetched = (data as Order[]) || []
        if (isRefresh || pageNum === 0) {
          setOrders(fetched)
        } else {
          setOrders((prev) => [...prev, ...fetched])
        }

        const total = count || 0
        setHasMore((pageNum + 1) * PAGE_SIZE < total)
      }
    } catch (err) {
      console.error('Failed to load orders:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // 패널이 열릴 때마다 목록 새로고침
  useEffect(() => {
    if (isOpen && user) {
      setPage(0)
      fetchOrders(0, true)
    }
  }, [isOpen, user])

  // ESC 키 닫기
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

  // 더 보기 클릭
  const handleLoadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchOrders(nextPage, false)
  }

  // 주문 취소 및 환불 API 호출
  const handleCancelOrder = useCallback(
    async (orderId: string) => {
      const confirmed = window.confirm(
        '주문을 취소할까요? 결제된 금액은 자동 환불 처리되며 되돌릴 수 없습니다.'
      )
      if (!confirmed) return

      setCancellingOrderId(orderId)
      try {
        const response = await fetch('/api/payments/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            cancelReason: '사용자 요청에 의한 수강신청 주문 취소',
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          showToast(result.error || '주문 취소 및 환불 처리에 실패했습니다.', 'error')
          return
        }

        // 로컬 상태에서 즉시 반영
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? { ...o, status: 'cancelled', cancelled_at: new Date().toISOString() }
              : o
          )
        )
        showToast('주문 및 결제 취소가 완료되었습니다.', 'success')
      } catch (err) {
        console.error('Cancel order error:', err)
        showToast('주문 취소 처리 중 오류가 발생했습니다.', 'error')
      } finally {
        setCancellingOrderId(null)
      }
    },
    [showToast]
  )

  // 취소 주문 다시 담기
  const handleReaddToCart = useCallback(
    async (items: OrderItem[]) => {
      const orderId = items[0]?.order_id
      if (!orderId) return

      setReaddingOrderId(orderId)
      let addedCount = 0
      let skippedCount = 0

      for (const item of items) {
        if (item.course_id == null) continue

        // 이미 장바구니에 있는지 확인
        if (isCourseInCart(item.course_id)) {
          skippedCount++
          continue
        }

        // cart_items에 직접 삽입 (addToCart는 Course 객체가 필요하므로 직접 삽입)
        const { error } = await supabase.from('cart_items').insert({
          user_id: user!.id,
          course_id: item.course_id,
        })

        if (!error) {
          addedCount++
        } else if (error.code === '23505') {
          // unique 위반 = 이미 존재
          skippedCount++
        }
      }

      setReaddingOrderId(null)

      if (addedCount === 0) {
        showToast(
          skippedCount > 0
            ? `모든 과목이 이미 장바구니에 있습니다. (${skippedCount}건 건너뜀)`
            : '담을 과목이 없습니다.',
          'info'
        )
      } else {
        showToast(
          skippedCount > 0
            ? `${addedCount}개의 과목을 장바구니에 추가했습니다. (${skippedCount}건 이미 존재)`
            : `${addedCount}개의 과목을 장바구니에 추가했습니다.`,
          'success'
        )
        // CartContext 갱신을 위해 페이지 새로고침 없이 fetchCartItems 트리거
        // CartContext의 fetchCartItems는 외부로 노출되어 있지 않으므로
        // window 이벤트로 트리거
        window.dispatchEvent(new Event('cart-updated'))
      }
    },
    [supabase, user, isCourseInCart, showToast]
  )

  // 아코디언 토글
  const toggleExpand = (orderId: string) => {
    setExpandedOrderIds((prev) => {
      const next = new Set(prev)
      if (next.has(orderId)) {
        next.delete(orderId)
      } else {
        next.add(orderId)
      }
      return next
    })
  }

  // 필터링 적용 (전체 / 주문완료 / 취소됨)
  const filteredOrders = useMemo(() => {
    if (filterStatus === 'all') return orders
    return orders.filter((o) => o.status === filterStatus)
  }, [orders, filterStatus])

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr)
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const hours = String(d.getHours()).padStart(2, '0')
      const mins = String(d.getMinutes()).padStart(2, '0')
      return `${year}.${month}.${day} ${hours}:${mins}`
    } catch {
      return dateStr
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* 배경 오버레이 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div
          className="w-screen max-w-lg bg-[#f8f9fa] border-l border-zinc-200 shadow-2xl flex flex-col h-full transform transition ease-in-out duration-300 animate-in slide-in-from-right"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 1. 패널 상단 헤더 */}
          <div className="px-6 py-5 bg-white border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-zinc-950 text-white">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-950 tracking-tight">
                  수강신청 주문내역
                </h2>
                <p className="text-[11px] text-zinc-400">
                  신청 및 접수된 수강 주문 내역입니다.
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

          {/* 2. 필터 탭 (전체 / 주문완료 / 취소됨) */}
          <div className="px-6 py-3 bg-white border-b border-zinc-200 flex items-center gap-1.5">
            {[
              { id: 'all', label: '전체' },
              { id: 'completed', label: '주문완료' },
              { id: 'cancelled', label: '취소됨' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setFilterStatus(tab.id as 'all' | 'completed' | 'cancelled')
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  filterStatus === tab.id
                    ? 'bg-zinc-950 text-white shadow-2xs'
                    : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 3. 패널 본문: 주문 목록 카드들 */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
            {filteredOrders.length === 0 && !isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-300 mb-4">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-zinc-700 mb-1">
                  주문 내역이 없습니다
                </h3>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  장바구니에서 원하는 교과목을 주문해 보세요.
                </p>
              </div>
            ) : (
              <>
                {filteredOrders.map((order) => {
                  const isCancelled = order.status === 'cancelled'
                  const isExpanded = expandedOrderIds.has(order.id)
                  const items = order.order_items || []

                  // 대표 과목명 외 N건 계산
                  const firstCourseName =
                    items[0]?.['교과목명'] || '교과목'
                  const titleSummary =
                    order.total_count > 1
                      ? `${firstCourseName} 외 ${order.total_count - 1}건`
                      : firstCourseName

                  return (
                    <div
                      key={order.id}
                      className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                        isCancelled
                          ? 'opacity-60 bg-zinc-50 border-zinc-200'
                          : 'border-zinc-200/90 shadow-2xs hover:shadow-xs'
                      }`}
                    >
                      {/* 주문 카드 헤더 요약 (클릭 시 아코디언 토글) */}
                      <div
                        onClick={() => toggleExpand(order.id)}
                        className="p-4 cursor-pointer hover:bg-zinc-50/60 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-zinc-900">
                            {order.order_no}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {/* 결제 완료 뱃지 (paid_at 또는 payment_key가 있는 경우) */}
                            {order.payment_key && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80">
                                결제완료{order.payment_method ? `(${order.payment_method})` : ''}
                              </span>
                            )}

                            {/* 상태 뱃지 (주문완료 / 취소됨) */}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isCancelled
                                  ? 'bg-zinc-200 text-zinc-600'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                              }`}
                            >
                              {isCancelled ? '취소됨' : '주문완료'}
                            </span>
                          </div>
                        </div>

                        {/* 대표 과목명 및 일시 */}
                        <div className="mb-2">
                          <h4 className="text-sm font-bold text-zinc-950 leading-snug">
                            {titleSummary}
                          </h4>
                          <div className="flex items-center gap-1 text-[11px] text-zinc-400 mt-1">
                            <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                            <span>{formatDateTime(order.created_at)}</span>
                          </div>
                        </div>

                        {/* 총 학점 및 총 수강가격 */}
                        <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between text-xs">
                          <span className="text-zinc-500 font-medium">
                            총 {order.total_credits}학점 ({order.total_count}과목)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-zinc-950 text-sm">
                              {Number(order.total_price).toLocaleString()}원
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                                isExpanded ? 'transform rotate-180' : ''
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* 아코디언 펼침: order_items 스냅샷 목록 상세 */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 bg-zinc-50/80 border-t border-zinc-100 space-y-2">
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">
                            신청 과목 세부 스냅샷
                          </span>
                          <div className="space-y-2">
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="bg-white p-3 rounded-xl border border-zinc-200/70 text-xs space-y-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] text-zinc-400 font-medium">
                                    {item['이수구분']} · {item['이수영역']}
                                  </span>
                                  <span className="font-bold text-zinc-950">
                                    {item['수강가격']
                                      ? `${Number(item['수강가격']).toLocaleString()}원`
                                      : '0원'}
                                  </span>
                                </div>
                                <h5 className="font-bold text-zinc-900">
                                  {item['교과목명']}
                                </h5>
                                <div className="text-[11px] text-zinc-500 flex items-center justify-between pt-1 border-t border-zinc-100">
                                  <span>
                                    {item['담당교수'] || '미지정'} · {item['학점']}학점
                                  </span>
                                  <span className="text-zinc-400 truncate max-w-[180px]">
                                    {item['시간표'] || '시간표 미정'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* 취소 버튼 / 다시 담기 버튼 */}
                          <div className="flex items-center gap-2 pt-1">
                            {/* 취소 버튼: completed 주문에만 표시 */}
                            {order.status === 'completed' && (
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(order.id)}
                                disabled={cancellingOrderId === order.id}
                                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                              >
                                {cancellingOrderId === order.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>취소 중...</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>주문 취소</span>
                                  </>
                                )}
                              </button>
                            )}

                            {/* 다시 담기 버튼: cancelled 주문에만 표시 */}
                            {order.status === 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleReaddToCart(items)}
                                disabled={readdingOrderId === order.id}
                                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                              >
                                {readdingOrderId === order.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>담는 중...</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingCart className="w-3.5 h-3.5" />
                                    <span>다시 담기</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}

                {/* 4. 더 보기 버튼 (10건 초과 시) */}
                {hasMore && (
                  <div className="pt-2 pb-4 text-center">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={isLoading}
                      className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {isLoading ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                          <span>불러오는 중...</span>
                        </>
                      ) : (
                        <span>더 보기</span>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
