/**
 * 교과목 시간표 파싱 및 중복 감지 유틸리티
 * 포맷 예시:
 * "[12-203:수(2)(3)(4)]" -> 수요일 2, 3, 4교시
 * "[12-203:수(10:00~10:50)(11:00~11:50)]"
 */

export interface ParsedTimeSlot {
  day: string // 월, 화, 수, 목, 금, 토, 일
  period: string // 1, 2, 야1, 2A 등
}

export function parseSchedulePeriods(scheduleText: string): ParsedTimeSlot[] {
  if (!scheduleText) return []

  const slots: ParsedTimeSlot[] = []
  // 요일 패턴: 월, 화, 수, 목, 금, 토, 일 뒤에 괄호로 교시들이 나오는 패턴 매칭
  // 예: 수(2)(3)(4) 또는 월(1)(2)/수(3)
  const dayMatches = scheduleText.matchAll(/([월화수목금토일])\s*((?:\([^)]+\))+)/g)

  for (const match of dayMatches) {
    const day = match[1]
    const periodsRaw = match[2]
    const periodList = periodsRaw.match(/\(([^)]+)\)/g) || []

    for (const p of periodList) {
      const cleanPeriod = p.replace(/[()]/g, '').trim()
      if (cleanPeriod) {
        slots.push({ day, period: cleanPeriod })
      }
    }
  }

  return slots
}

/**
 * 두 시간표 슬롯 배열 간 충돌이 있는지 확인
 */
export function checkScheduleConflict(
  slotsA: ParsedTimeSlot[],
  slotsB: ParsedTimeSlot[]
): boolean {
  if (slotsA.length === 0 || slotsB.length === 0) return false

  return slotsA.some((slotA) =>
    slotsB.some(
      (slotB) => slotA.day === slotB.day && slotA.period === slotB.period
    )
  )
}
