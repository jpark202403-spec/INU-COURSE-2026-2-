import { Suspense } from 'react'
import { connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { Course } from '@/types/course'
import { CourseHomeClient } from '@/components/CourseHomeClient'

function getRandomSample<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, count)
}

async function CourseContent() {
  // Next.js 16 동적 렌더링 명시 (Date.now/랜덤 셔플 prerender blocking 해결)
  await connection()

  const supabase = await createAdminClient()

  // coures 테이블에서 전체 데이터 조회 (순번 기준 정렬)
  const { data: allCoursesRaw } = await supabase
    .from('coures')
    .select('*')
    .order('순번', { ascending: true })

  const allCourses: Course[] = (allCoursesRaw as Course[]) || []

  // 1. 학문의 기초: 4개씩 2줄 = 8개 랜덤 추천
  const basicCoursesRaw = allCourses.filter(
    (c) => c['이수영역'] === '학문의기초' || c['이수구분'] === '기초교양'
  )
  const basicCourses = getRandomSample(basicCoursesRaw, 8)

  // 2. 핵심교양: 4개씩 2줄 = 8개 랜덤 추천
  const coreCoursesRaw = allCourses.filter((c) => c['이수구분'] === '핵심교양')
  const coreCourses = getRandomSample(coreCoursesRaw, 8)

  // 3. 심화교양: 4개씩 2줄 = 8개 랜덤 추천
  const deepCoursesRaw = allCourses.filter((c) => c['이수구분'] === '심화교양')
  const deepCourses = getRandomSample(deepCoursesRaw, 8)

  return (
    <CourseHomeClient
      allCourses={allCourses}
      basicCourses={basicCourses}
      coreCourses={coreCourses}
      deepCourses={deepCourses}
    />
  )
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8f9fa]">
          <div className="text-center space-y-2">
            <div className="inline-block w-8 h-8 border-3 border-zinc-900 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-zinc-500">교과목 데이터를 불러오는 중입니다...</p>
          </div>
        </div>
      }
    >
      <CourseContent />
    </Suspense>
  )
}
