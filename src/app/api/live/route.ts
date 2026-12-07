import { NextResponse } from 'next/server'
import { getActiveLiveStream } from '@/lib/youtube'

export const dynamic = 'force-dynamic'
export const revalidate = 60

export async function GET() {
  try {
    const status = await getActiveLiveStream()
    return NextResponse.json(status)
  } catch (error) {
    console.error('Error in /api/live:', error)
    return NextResponse.json({ status: 'offline' })
  }
}
