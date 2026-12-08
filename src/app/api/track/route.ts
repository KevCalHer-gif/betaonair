import { NextRequest, NextResponse } from 'next/server'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'

// Bots y herramientas automáticas: no cuentan como visitas.
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|facebookexternalhit|preview|monitor|uptime|curl|wget|python-requests|axios|node-fetch/i

export async function POST(request: NextRequest) {
  try {
    // No registrar bots ni a quienes están logueados en el panel (admin/editores).
    const ua = request.headers.get('user-agent') || ''
    if (!ua || BOT_UA.test(ua) || request.cookies.has('payload-token')) {
      return NextResponse.json({ ok: true, skipped: true })
    }

    const body = await request.json()
    const {
      path,
      contentType = 'otro',
      contentSlug = '',
      contentTitle = '',
      sessionId = '',
      device = 'desktop',
      referrer = '',
      duration = 0,
    } = body || {}

    if (!path) {
      return NextResponse.json({ ok: false, error: 'path is required' }, { status: 400 })
    }

    const country =
      request.headers.get('cf-ipcountry') ||
      request.headers.get('x-vercel-ip-country') ||
      ''

    await fetch(`${API_URL}/api/pageviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path,
        contentType,
        contentSlug,
        contentTitle,
        sessionId,
        device,
        country,
        referrer,
        duration,
        timestamp: new Date().toISOString(),
      }),
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error tracking page view:', error)
    return NextResponse.json({ ok: false, error: 'Internal error' }, { status: 500 })
  }
}