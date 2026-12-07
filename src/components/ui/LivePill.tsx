'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { LiveStatus } from '../../lib/youtube'

interface LivePillProps {
  initialStatus: LiveStatus
  /** Texto para el estado offline, ej. "Próximo vivo · Jue 20:00" */
  nextLabel: string
}

export default function LivePill({ initialStatus, nextLabel }: LivePillProps) {
  const [status, setStatus] = useState<LiveStatus>(initialStatus)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch('/api/live', { cache: 'no-store' })
        if (!res.ok) return
        const data = (await res.json()) as LiveStatus
        if (!cancelled) setStatus(data)
      } catch {
        // mantener el último estado conocido
      }
    }

    const interval = setInterval(load, 60000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  const isLive = status.status === 'live'

  return (
    <Link href="/en-vivo" className={`livepill${isLive ? ' on' : ''}`}>
      <span className="dot" aria-hidden="true" />
      <span>{isLive ? 'EN VIVO' : nextLabel}</span>
    </Link>
  )
}
