'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, Lock, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react'

interface AdminPasswordModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function AdminPasswordModal({
  isOpen,
  onClose,
  onSuccess,
}: AdminPasswordModalProps) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setPassword('')
      setError('')
      setIsSubmitting(false)
    }
  }, [isOpen])

  // ESC 키 닫기
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, isSubmitting])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      setError('비밀번호를 입력해 주세요.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.message || '비밀번호가 올바르지 않습니다')
        setIsSubmitting(false)
        return
      }

      // 로그인 성공 시 쿠키 세션이 저장되고 /admin 페이지로 이동
      onSuccess?.()
      onClose()
      router.push('/admin')
    } catch (err) {
      setError('서버 연결 중 오류가 발생했습니다.')
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={!isSubmitting ? onClose : undefined}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 상단 헤더 */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-950 text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-950">
                관리자 인증
              </h3>
              <p className="text-[11px] text-zinc-400">
                관리자 전용 비밀번호를 입력해 주세요.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 본문 */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-zinc-700 mb-1.5"
              >
                비밀번호
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  disabled={isSubmitting}
                  placeholder="관리자 비밀번호 입력"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm text-zinc-900 bg-white placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 transition-all ${
                    error
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-zinc-200 focus:border-zinc-950 focus:ring-zinc-950/10'
                  }`}
                />
              </div>
              {error && (
                <div className="flex items-center gap-1.5 text-xs text-red-500 font-medium mt-1.5 pl-1 animate-in fade-in duration-150">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* 모달 푸터 */}
          <div className="px-6 py-4 bg-zinc-50/80 border-t border-zinc-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-300" />
                  <span>인증 중...</span>
                </>
              ) : (
                <>
                  <span>로그인</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-300" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
