import crypto from 'crypto'
import { cookies } from 'next/headers'

const ADMIN_COOKIE_NAME = 'admin_session_token'
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000 // 2시간

// 5회 연속 실패 시 10분간 잠금 (인메모리 Rate Limiter)
interface FailedAttempt {
  count: number
  lockUntil: number | null
}
const failedAttemptsMap = new Map<string, FailedAttempt>()

export function checkRateLimit(ip: string): { allowed: boolean; remainingLockMinutes?: number } {
  const now = Date.now()
  const record = failedAttemptsMap.get(ip)

  if (!record) return { allowed: true }

  if (record.lockUntil && record.lockUntil > now) {
    const remainingLockMinutes = Math.ceil((record.lockUntil - now) / (60 * 1000))
    return { allowed: false, remainingLockMinutes }
  }

  if (record.lockUntil && record.lockUntil <= now) {
    failedAttemptsMap.delete(ip)
    return { allowed: true }
  }

  return { allowed: true }
}

export function recordFailedAttempt(ip: string) {
  const now = Date.now()
  const record = failedAttemptsMap.get(ip) || { count: 0, lockUntil: null }
  record.count += 1

  if (record.count >= 5) {
    record.lockUntil = now + 10 * 60 * 1000 // 10분 잠금
  }

  failedAttemptsMap.set(ip, record)
}

export function clearFailedAttempts(ip: string) {
  failedAttemptsMap.delete(ip)
}

function getSecretKey(): string {
  return process.env.ADMIN_SESSION_SECRET || 'fallback_admin_secret_key_fixed_length_32'
}

// HMAC-SHA256 서명된 토큰 생성
export function createAdminToken(): string {
  const payload = {
    role: 'admin',
    issuedAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  }
  const payloadStr = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadStr)
    .digest('base64url')

  return `${payloadStr}.${signature}`
}

// 토큰 검증
export function verifyAdminToken(token: string | null | undefined): boolean {
  if (!token) return false

  const parts = token.split('.')
  if (parts.length !== 2) return false

  const [payloadStr, signature] = parts
  const expectedSignature = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadStr)
    .digest('base64url')

  try {
    const isSigMatch = crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    )
    if (!isSigMatch) return false

    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8'))
    if (payload.role !== 'admin') return false
    if (Date.now() > payload.expiresAt) return false

    return true
  } catch {
    return false
  }
}

// 서버 요청에서 관리자 세션 검증
export async function verifyAdminSession(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  return verifyAdminToken(token)
}

// 비밀번호 검증 (timingSafeEqual 적용)
export function verifyPassword(inputPassword: string): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD
  if (!adminPassword) return false

  const inputBuffer = Buffer.from(inputPassword)
  const targetBuffer = Buffer.from(adminPassword)

  if (inputBuffer.length !== targetBuffer.length) {
    // 길이가 다르면 더미 해시 계산으로 타이밍 공격 방지
    crypto.timingSafeEqual(inputBuffer, inputBuffer)
    return false
  }

  return crypto.timingSafeEqual(inputBuffer, targetBuffer)
}

export { ADMIN_COOKIE_NAME }
