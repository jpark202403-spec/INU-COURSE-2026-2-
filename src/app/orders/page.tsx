'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function OrdersPage() {
  const router = useRouter()

  useEffect(() => {
    // 주문내역 패널이 메인 화면의 우측 슬라이드 드로어로 구현되어 있으므로
    // 메인으로 리다이렉트하면서 주문내역 드로어를 열도록 유도
    router.replace('/?open_orders=true')
  }, [router])

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
      <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
