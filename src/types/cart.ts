import { Course } from '@/types/course'

export interface CartItem {
  id: string
  user_id: string
  course_id: number
  created_at: string
  coures?: Course // join 결과
}
