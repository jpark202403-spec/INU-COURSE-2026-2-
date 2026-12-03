import { NextRequest, NextResponse } from 'next/server'
import {
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  verifyPassword,
  createAdminToken,
  ADMIN_COOKIE_NAME,
} from '@/lib/adminAuth'

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'

    // 1. 5회 실패 Rate Limit 검사
    const rateLimit = checkRateLimit(ip)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          message: `로그인 시도 횟수를 초과했습니다. ${rateLimit.remainingLockMinutes}분 후에 다시 시도해 주세요.`,
        },
        { status: 429 }
      )
    }

    const { password } = await request.json()

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { message: '비밀번호가 올바르지 않습니다' },
        { status: 400 }
      )
    }

    // 2. timingSafeEqual 비밀번호 비교
    const isMatch = verifyPassword(password)

    if (!isMatch) {
      recordFailedAttempt(ip)
      return NextResponse.json(
        { message: '비밀번호가 올바르지 않습니다' },
        { status: 401 }
      )
    }

    // 3. 성공 시 실패 카운트 초기화 및 쿠키 발급 (2시간 유효)
    clearFailedAttempts(ip)
    const token = createAdminToken()

    const response = NextResponse.json({ success: true, message: '관리자 로그인 성공' })

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 2 * 60 * 60, // 2시간
      path: '/',
    })

    return response
  } catch (error: any) {
    console.error('POST /api/admin/login error:', error)
    return NextResponse.json(
      { message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
