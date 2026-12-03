export interface OrderItem {
  id: string
  order_id: string
  course_id: number
  이수구분: string | null
  이수영역: string | null
  교과목명: string | null
  담당교수: string | null
  학점: number | null
  시간표: string | null
  수강가격: number | null
  created_at: string
}

export interface Order {
  id: string
  order_no: string
  user_id: string
  total_count: number
  total_credits: number
  total_price: number
  status: 'pending' | 'completed' | 'cancelled'
  toss_payment_key?: string | null
  toss_order_id?: string | null
  payment_key?: string | null
  payment_method?: string | null
  paid_at?: string | null
  pending_order_id?: string | null
  created_at: string
  cancelled_at: string | null
  order_items?: OrderItem[]
}

export interface OrderSummary {
  order_id: string
  order_no: string
  total_count: number
  total_credits: number
  total_price: number
}
