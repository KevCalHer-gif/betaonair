import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getAnalyticsSummary } from '../../../lib/api/analytics'

export const dynamic = 'force-dynamic'

const ALLOWED_DAYS = [7, 30, 90]

export async function GET(request: Request) {
  try {
    // Solo admin y superadmin (antes este endpoint era público).
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    const role = (user as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'superadmin') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const requested = Number(new URL(request.url).searchParams.get('days'))
    const days = ALLOWED_DAYS.includes(requested) ? requested : 30
    return NextResponse.json(await getAnalyticsSummary(days))
  } catch (error) {
    console.error('Error fetching analytics summary:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
