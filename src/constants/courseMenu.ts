export interface CategoryMenuItem {
  id: string
  name: string
  areas: string[]
}

/**
 * Supabase courses(coures) 테이블의 '이수구분' 및 '이수영역' 정적 메뉴 데이터
 * 데이터가 변하지 않으므로 테이블에서 매번 연산하지 않고 정적 상수로 관리합니다.
 */
export const COURSE_MENU_DATA: CategoryMenuItem[] = [
  {
    id: 'core',
    name: '핵심교양',
    areas: [
      '(핵심)INU세미나',
      '(핵심)과학기술',
      '(핵심)사회',
      '(핵심)예술체육',
      '(핵심)외국어',
      '(핵심)인문',
    ],
  },
  {
    id: 'deep',
    name: '심화교양',
    areas: [
      '과학기술',
      '사회',
      '예술체육',
      '외국어',
      '인문',
    ],
  },
  {
    id: 'basic',
    name: '기초교양',
    areas: [
      '학문의기초',
    ],
  },
]
