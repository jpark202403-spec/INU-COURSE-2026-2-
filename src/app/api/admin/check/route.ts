import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/adminAuth'

export async function GET() {
  const isAdmin = await verifyAdminSession()
  return NextResponse.json({ authenticated: isAdmin })
}
