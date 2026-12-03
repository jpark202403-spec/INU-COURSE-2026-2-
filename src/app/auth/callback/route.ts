import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { error, data } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data?.user) {
      // 로그인 사용자 정보를 users 테이블에 저장 (동기화)
      try {
        const user = data.user
        const avatarUrl =
          user.user_metadata?.avatar_url ||
          user.user_metadata?.picture ||
          null
        const fullName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split('@')[0] ||
          '사용자'

        await supabase.from('users').upsert({
          id: user.id,
          email: user.email,
          full_name: fullName,
          avatar_url: avatarUrl,
          raw_user_meta_data: user.user_metadata,
          updated_at: new Date().toISOString(),
        })
      } catch (err) {
        console.warn('Callback user sync error:', err)
      }

      // 로그인 완료 후 메인 페이지('/')로 리다이렉트
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // 오류 발생 시에도 안전하게 메인 페이지로 복귀
  return NextResponse.redirect(`${origin}/`)
}
