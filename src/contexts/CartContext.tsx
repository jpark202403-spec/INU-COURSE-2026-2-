'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { CartItem } from '@/types/cart'
import { Course } from '@/types/course'
import { OrderSummary } from '@/types/order'

interface ToastInfo {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

interface CartContextType {
  cartItems: CartItem[]
  isLoading: boolean
  totalCount: number
  totalCredits: number
  totalPrice: number
  isCourseInCart: (courseId: number) => boolean
  addToCart: (course: Course) => Promise<boolean>
  removeFromCart: (courseId: number) => Promise<boolean>
  clearCart: () => Promise<boolean>
  placeOrder: () => Promise<OrderSummary | null>
  fetchCartItems: () => Promise<void>
  // 비로그인 시 로그인 팝업 호출을 위한 콜백 핸들러
  openLoginModal: () => void
  setLoginModalOpener: (opener: () => void) => void
  // 토스트 메시지 상태
  toasts: ToastInfo[]
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void
}

const CartContext = createContext<CartContextType | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [toasts, setToasts] = useState<ToastInfo[]>([])
  const [loginModalOpener, setLoginModalOpenerState] = useState<(() => void) | null>(null)

  const supabase = createClient()

  // 토스트 메시지 출력
  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.random()
      setToasts((prev) => [...prev, { id, message, type }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3000)
    },
    []
  )

  // 로그인 모달 열기 핸들러 등록
  const setLoginModalOpener = useCallback((opener: () => void) => {
    setLoginModalOpenerState(() => opener)
  }, [])

  const openLoginModal = useCallback(() => {
    if (loginModalOpener) {
      loginModalOpener()
    }
  }, [loginModalOpener])

  // 사용자의 cart_items를 courses(coures)와 조인해서 불러오기
  const fetchCartItems = useCallback(async () => {
    if (!user) {
      setCartItems([])
      return
    }

    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('cart_items')
        .select('*, coures(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching cart items:', error)
      } else {
        setCartItems((data as CartItem[]) || [])
      }
    } catch (err) {
      console.error('Failed to load cart items:', err)
    } finally {
      setIsLoading(false)
    }
  }, [user, supabase])

  // 유저 변경(로그인/로그아웃) 시 장바구니 로드 or 초기화
  useEffect(() => {
    if (user) {
      fetchCartItems()
    } else {
      setCartItems([])
    }
  }, [user, fetchCartItems])

  // 이미 담긴 과목인지 확인
  const isCourseInCart = useCallback(
    (courseId: number) => {
      return cartItems.some((item) => item.course_id === courseId)
    },
    [cartItems]
  )

  // 장바구니 담기 (addToCart)
  const addToCart = async (course: Course): Promise<boolean> => {
    if (!user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      openLoginModal()
      return false
    }

    const courseId = course['순번']
    if (isCourseInCart(courseId)) {
      showToast('이미 장바구니에 담긴 교과목입니다.', 'info')
      return false
    }

    try {
      const { data, error } = await supabase
        .from('cart_items')
        .insert({
          user_id: user.id,
          course_id: courseId,
        })
        .select('*, coures(*)')
        .single()

      if (error) {
        console.error('Insert cart error:', error)
        showToast('장바구니 담기에 실패했습니다.', 'error')
        return false
      }

      setCartItems((prev) => [data as CartItem, ...prev])
      showToast(`'${course['교과목명']}'이(가) 장바구니에 담겼습니다!`, 'success')
      return true
    } catch (err) {
      console.error('Add to cart exception:', err)
      showToast('장바구니 담기 중 오류가 발생했습니다.', 'error')
      return false
    }
  }

  // 장바구니 빼기 (removeFromCart)
  const removeFromCart = async (courseId: number): Promise<boolean> => {
    if (!user) return false

    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('course_id', courseId)

      if (error) {
        console.error('Remove cart item error:', error)
        showToast('과목 삭제에 실패했습니다.', 'error')
        return false
      }

      setCartItems((prev) => prev.filter((item) => item.course_id !== courseId))
      showToast('장바구니에서 과목을 삭제했습니다.', 'info')
      return true
    } catch (err) {
      console.error('Remove from cart exception:', err)
      showToast('삭제 중 오류가 발생했습니다.', 'error')
      return false
    }
  }

  // 전체 비우기 (clearCart)
  const clearCart = async (): Promise<boolean> => {
    if (!user) return false

    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)

      if (error) {
        console.error('Clear cart error:', error)
        showToast('장바구니 비우기에 실패했습니다.', 'error')
        return false
      }

      setCartItems([])
      showToast('장바구니를 모두 비웠습니다.', 'info')
      return true
    } catch (err) {
      console.error('Clear cart exception:', err)
      showToast('장바구니 비우기 중 오류가 발생했습니다.', 'error')
      return false
    }
  }

  // 주문 실행 (placeOrder - Postgres 트랜잭션 함수 place_order() RPC 호출)
  const placeOrder = async (): Promise<OrderSummary | null> => {
    if (!user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      openLoginModal()
      return null
    }

    if (cartItems.length === 0) {
      showToast('장바구니가 비어 있습니다.', 'info')
      return null
    }

    try {
      const { data, error } = await supabase.rpc('place_order')

      if (error) {
        console.error('place_order RPC error:', JSON.stringify(error, null, 2) !== '{}' ? error : error.message || error)
        showToast(error.message || '주문 처리 중 오류가 발생했습니다.', 'error')
        return null
      }

      // 주문 성공: 장바구니 상태 즉시 비우기
      setCartItems([])
      return data as OrderSummary
    } catch (err: any) {
      console.error('placeOrder exception:', err)
      showToast(err.message || '주문 처리 중 오류가 발생했습니다.', 'error')
      return null
    }
  }

  // 계산값 제공: 담긴 과목 수, 총 학점, 총 수강가격
  const totalCount = cartItems.length

  const totalCredits = cartItems.reduce((sum, item) => {
    return sum + (item.coures?.['학점'] || 0)
  }, 0)

  const totalPrice = cartItems.reduce((sum, item) => {
    return sum + (item.coures?.['수강가격'] || 0)
  }, 0)

  // cart-updated 이벤트 수신 (OrderDrawer의 다시 담기 후 CartContext 갱신)
  useEffect(() => {
    const handleCartUpdated = () => {
      fetchCartItems()
    }
    window.addEventListener('cart-updated', handleCartUpdated)
    return () => window.removeEventListener('cart-updated', handleCartUpdated)
  }, [fetchCartItems])

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isLoading,
        totalCount,
        totalCredits,
        totalPrice,
        isCourseInCart,
        addToCart,
        removeFromCart,
        clearCart,
        placeOrder,
        fetchCartItems,
        openLoginModal,
        setLoginModalOpener,
        toasts,
        showToast,
      }}
    >
      {children}

      {/* 전역 토스트 메시지 렌더링 컨테이너 */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-xl border backdrop-blur-md transition-all animate-in slide-in-from-bottom-3 duration-200 pointer-events-auto flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-zinc-950/95 text-white border-zinc-800'
                : toast.type === 'error'
                ? 'bg-red-950/95 text-red-100 border-red-800'
                : 'bg-zinc-900/95 text-zinc-100 border-zinc-700'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
