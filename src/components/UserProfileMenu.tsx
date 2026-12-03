'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { LogOut, User, Mail, ChevronDown } from 'lucide-react'

export function UserProfileMenu() {
  const { user, signOut } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // 외부 클릭 시 팝오버 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!user) return null

  const avatarUrl =
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    null

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    '사용자'

  return (
    <div
      ref={menuRef}
      className="relative group inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* 사용자 프로필 트리거 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 p-1 pl-1.5 pr-2.5 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
      >
        <div className="relative w-7 h-7 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200/80 flex items-center justify-center shrink-0">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              width={28}
              height={28}
              className="object-cover w-full h-full"
            />
          ) : (
            <User className="w-4 h-4 text-zinc-500" />
          )}
        </div>
        <span className="text-xs font-semibold text-zinc-800 max-w-[100px] truncate">
          {displayName}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-700 transition-transform duration-200" />
      </button>

      {/* 호버/클릭 시 아래에 나타나는 팝오버 메뉴 */}
      <div
        className={`absolute right-0 top-full pt-2 z-50 w-60 transition-all duration-200 origin-top-right ${
          isOpen
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        <div className="bg-white rounded-2xl shadow-xl border border-zinc-200/90 p-2.5 text-zinc-900 space-y-1">
          {/* 유저 정보 요약 */}
          <div className="px-3 py-2.5 bg-zinc-50 rounded-xl border border-zinc-100">
            <p className="text-xs font-bold text-zinc-950 truncate">{displayName}</p>
            <p className="text-[11px] text-zinc-400 truncate flex items-center gap-1 mt-0.5">
              <Mail className="w-3 h-3 text-zinc-400 shrink-0" />
              <span>{user.email}</span>
            </p>
          </div>

          {/* Sign Out (로그아웃) 버튼 */}
          <button
            type="button"
            onClick={async () => {
              setIsOpen(false)
              await signOut()
            }}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50/80 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out (로그아웃)</span>
          </button>
        </div>
      </div>
    </div>
  )
}
