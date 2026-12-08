'use client'

import { useEffect, useState } from 'react'
import type { LiveStatus } from '../../../lib/youtube'
import Countdown from '../../../components/ui/Countdown'
import BellButton from '../../../components/ui/BellButton'
import { PROGRAM_SCHEDULES, getNextSchedule } from '../../../lib/schedule'

const TITLES: Record<string, string> = {
  '3-bs': '3 Bs',
  'seamos-serios': 'Seamos Serios',
  'modo-aleatorio': 'Modo Aleatorio',
  'no-tan-calladitas': 'No Tan Calladitas',
  'esto-no-es-politica': 'Esto No Es Política',
  yukast: 'Yukast',
}

const CHANNEL_URL = 'https://www.youtube.com/@Betaonair'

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

  const next = getNextSchedule()

  return (
    <main className="page-in">
      <div className="pagehead fade-in-up">
        <h1 className="rocks">En vivo</h1>
        <p>Transmisiones de Beta On Air. Horarios en hora de La Paz.</p>
      </div>

      <section className="blk fade-in-up">
        <div className="pad">
          {loading ? (
            <p className="empty">Cargando transmisión…</p>
          ) : status && status.status === 'live' ? (
            <div>
              <p className="live-title">{status.title}</p>
              <div className="liveframe">
                <iframe
                  src={`https://www.youtube.com/embed/${status.videoId}?autoplay=1&mute=1`}
                  title={status.title}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              </div>
              <p className="live-link">
                <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">Ver más en YouTube →</a>
              </p>
            </div>
          ) : status && status.status === 'upcoming' ? (
            <div className="next">
              {status.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={status.thumbnail} alt="" loading="lazy" />
              ) : (
                <span className="next-ico" aria-hidden="true">📡</span>
              )}
              <div className="meta">
                <small>Próximo en vivo</small>
                <h3>{status.title}</h3>
                <Countdown target={status.scheduledStartTime || next?.start.toISOString() || ''} />
              </div>
              <BellButton />
            </div>
          ) : (
            <div className="next">
              <span className="next-ico" aria-hidden="true">📡</span>
              <div className="meta">
                <small>No estamos al aire ahora</small>
                <h3>{next ? TITLES[next.slug] || next.slug : 'Próximamente'}</h3>
                {next && <span className="when-next">{next.daysLabel} · {next.timeRange}</span>}
              </div>
              <BellButton />
            </div>
          )}
        </div>
      </section>

      <section className="blk fade-in-up">
        <div className="head">
          <h2 className="rocks">Horarios</h2>
        </div>
        <div className="pad week">
          {Object.entries(PROGRAM_SCHEDULES).map(([slug, s]) => (
            <div key={slug} className="next">
              <div className="meta">
                <h3>{TITLES[slug] || slug}</h3>
                <span className="when-next">{s.daysLabel} · {s.timeRange}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
