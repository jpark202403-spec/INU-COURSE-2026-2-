'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'

function PaymentFailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const code = searchParams.get('code')
  const message = searchParams.get('message')

  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    const errorText = message || (code ? `에러 코드: ${code}` : '알 수 없는 이유로 결제가 취소되었습니다.')
    setToastMessage(`결제에 실패했습니다: ${errorText}`)

    // 3초 후 토스트 닫기
    const toastTimer = setTimeout(() => {
      setToastMessage(null)
    }, 3000)

    // 알림 메시지 표시 후 /cart (또는 메인 장바구니 열기)로 이동
    const redirectTimer = setTimeout(() => {
      router.push('/cart')
    }, 3200)

    return () => {
      clearTimeout(toastTimer)
      clearTimeout(redirectTimer)
    }
  }, [code, message, router])

  return (
    <>
      {/* 1. 상단 가운데 슬라이드 다운 알림 메시지 (토스트 형식: 빨간색 계열) */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-red-600 text-white shadow-xl text-xs sm:text-sm font-semibold max-w-md border border-red-500">
            <AlertCircle className="w-4 h-4 shrink-0 text-white" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* 2. 화면 중앙 카드: 안내 문구 */}
      <div className="w-full max-w-md bg-white rounded-3xl border border-zinc-200/90 shadow-xl p-8 text-center space-y-5 animate-in fade-in duration-200">
        <div className="w-14 h-14 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto text-red-600">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-base font-bold text-zinc-950 mb-1">
            결제가 진행되지 않았습니다
          </h2>
          <p className="text-xs text-zinc-500 flex items-center justify-center gap-1.5 mt-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />
            <span>잠시 후 장바구니로 돌아갑니다...</span>
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => router.push('/cart')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>지금 바로 장바구니로 가기</span>
          </button>
        </div>
      </div>
    </>
  )
}

export default function PaymentFailPage() {
  return (
    <div className="relative min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl border border-zinc-200/90 shadow-xl p-8 text-center py-12">
            <Loader2 className="w-10 h-10 text-zinc-900 animate-spin mx-auto" />
          </div>
        }
      >
        <PaymentFailContent />
      </Suspense>
    </div>
  )
}
