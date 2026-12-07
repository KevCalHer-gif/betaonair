'use client'

import { useEffect, useState } from 'react'
import type { LiveStatus } from '../../../lib/youtube'

export default function EnVivoPage() {
  const [status, setStatus] = useState<LiveStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch('/api/live', { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed to fetch live status')
        const data = (await res.json()) as LiveStatus
        if (!cancelled) setStatus(data)
      } catch (error) {
        console.error('Error fetching live status:', error)
        if (!cancelled) setStatus({ status: 'offline' })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    const interval = setInterval(load, 60000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  return (
    <main className="page">
      <h1 style={{ fontFamily: 'var(--font-brand)', color: 'var(--red2)', fontSize: '2rem', marginBottom: '2rem', textAlign: 'center' }}>
        En Vivo
      </h1>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2rem',
      }}>
        {loading ? (
          <p style={{ color: 'var(--muted)', fontSize: '1.2rem' }}>Cargando transmisión…</p>
        ) : status && status.status === 'live' ? (
          <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}>
            <p
              style={{
                color: 'var(--text)',
                textAlign: 'center',
                fontSize: '1rem',
                marginBottom: '0.75rem',
                fontWeight: 'bold',
              }}
            >
              {status.title}
            </p>
            <iframe
              src={`https://www.youtube.com/embed/${status.videoId}?autoplay=1&mute=1`}
              title={status.title}
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                border: 'none',
                display: 'block',
              }}
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        ) : status && status.status === 'upcoming' ? (
          <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}>
            <div
              style={{
                background: 'var(--card)',
                border: '1px solid var(--red-soft)',
                borderRadius: 8,
                aspectRatio: '16 / 9',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--muted)',
                fontSize: '1.2rem',
                textAlign: 'center',
                padding: '2rem',
                gap: '0.5rem',
              }}
            >
              <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.5rem' }}>📡</span>
              <span style={{ color: 'var(--red2)', fontWeight: 'bold' }}>Próximamente en vivo</span>
              {status.scheduledStartTime && (
                <span style={{ display: 'block', fontSize: '1rem' }}>
                  {new Date(status.scheduledStartTime).toLocaleString('es-BO', {
                    dateStyle: 'full',
                    timeStyle: 'short',
                  })}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}>
            <div
              style={{
                background: 'var(--card)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                aspectRatio: '16 / 9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--muted)',
                fontSize: '1.2rem',
                textAlign: 'center',
                padding: '2rem',
              }}
            >
              <span>
                <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.5rem' }}>📡</span>
                No hay transmisión en vivo en este momento
              </span>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
