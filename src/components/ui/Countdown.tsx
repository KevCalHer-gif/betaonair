'use client'

import { useEffect, useState } from 'react'

interface CountdownProps {
  /** Fecha ISO del próximo inicio. Vacío → muestra placeholders. */
  target: string
}

function getParts(target: string) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now()) / 1000
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
  }
}

export default function Countdown({ target }: CountdownProps) {
  const [parts, setParts] = useState<{ days: number; hours: number; minutes: number } | null>(null)

  useEffect(() => {
    if (!target) return
    const tick = () => setParts(getParts(target))
    tick()
    const interval = setInterval(tick, 30000)
    return () => clearInterval(interval)
  }, [target])

  return (
    <div className="count" aria-live="polite">
      <span>{parts ? `${parts.days}d` : '--d'}</span>
      <span>{parts ? `${parts.hours}h` : '--h'}</span>
      <span>{parts ? `${parts.minutes}m` : '--m'}</span>
    </div>
  )
}
