'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { X, User, Mail, CreditCard, ShieldCheck } from 'lucide-react'

interface PayerInfoModalProps {
  isOpen: boolean
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (info: { name: string; email: string }) => void
}

export function PayerInfoModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: PayerInfoModalProps) {
  const { user } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nameError, setNameError] = useState('')
  const [emailError, setEmailError] = useState('')

  // Google 계정으로 로그인된 사용자라면 기본값 자동 채우기
  useEffect(() => {
    if (isOpen) {
      const defaultName =
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        user?.email?.split('@')[0] ||
        ''
      const defaultEmail = user?.email || ''

      setName(defaultName)
      setEmail(defaultEmail)
      setNameError('')
      setEmailError('')
    }
  }, [isOpen, user])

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

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let isValid = true

    // 이름 검증
    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError('이름을 입력해 주세요.')
      isValid = false
    } else if (trimmedName.length < 2) {
      setNameError('이름은 2자 이상 입력해 주세요.')
      isValid = false
    } else {
      setNameError('')
    }

    // 이메일 검증
    const trimmedEmail = email.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!trimmedEmail) {
      setEmailError('이메일 주소를 입력해 주세요.')
      isValid = false
    } else if (!emailRegex.test(trimmedEmail)) {
      setEmailError('올바른 이메일 주소 형식을 입력해 주세요 (예: user@example.com).')
      isValid = false
    } else {
      setEmailError('')
    }

    if (isValid) {
      onSubmit({ name: trimmedName, email: trimmedEmail })
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={!isSubmitting ? onClose : undefined}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 상단 헤더 */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-950 text-white">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-950">
                결제자 정보 입력
              </h3>
              <p className="text-[11px] text-zinc-400">
                결제 영수증 및 안내 수신을 위한 정보를 입력해 주세요.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors disabled:opacity-50 cursor-pointer"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 본문 */}
        <form onSubmit={validateAndSubmit}>
          <div className="p-6 space-y-4">
            {/* 1. 이름 필드 */}
            <div>
              <label
                htmlFor="payer-name"
                className="block text-xs font-bold text-zinc-700 mb-1.5"
              >
                이름 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="payer-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (nameError) setNameError('')
                  }}
                  disabled={isSubmitting}
                  placeholder="예: 홍길동"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-zinc-900 bg-white placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 transition-all ${
                    nameError
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-zinc-200 focus:border-zinc-950 focus:ring-zinc-950/10'
                  }`}
                />
              </div>
              {nameError && (
                <p className="text-xs text-red-500 font-medium mt-1.5 pl-1 animate-in fade-in duration-150">
                  {nameError}
                </p>
              )}
            </div>

            {/* 2. 이메일 필드 */}
            <div>
              <label
                htmlFor="payer-email"
                className="block text-xs font-bold text-zinc-700 mb-1.5"
              >
                이메일 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="payer-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (emailError) setEmailError('')
                  }}
                  disabled={isSubmitting}
                  placeholder="예: user@inu.ac.kr"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-zinc-900 bg-white placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 transition-all ${
                    emailError
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-zinc-200 focus:border-zinc-950 focus:ring-zinc-950/10'
                  }`}
                />
              </div>
              {emailError && (
                <p className="text-xs text-red-500 font-medium mt-1.5 pl-1 animate-in fade-in duration-150">
                  {emailError}
                </p>
              )}
            </div>

            {/* 보안 안내 뱃지 */}
            <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-3 flex items-center gap-2 text-[11px] text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                입력하신 정보는 토스페이먼츠 결제 승인 및 영수증 발급용으로만 사용됩니다.
              </span>
            </div>
          </div>

          {/* 모달 푸터 버튼 */}
          <div className="px-6 py-4 bg-zinc-50/80 border-t border-zinc-100 flex items-center justify-end gap-2.5">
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
              className="px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>결제 진행 중...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-3.5 h-3.5 text-zinc-300" />
                  <span>결제하기</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
