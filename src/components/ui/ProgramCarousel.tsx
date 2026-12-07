'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export interface ProgramCarouselItem {
  slug: string
  title: string
  logoUrl: string
  description: string
  scheduleLabel: string | null
}

export default function ProgramCarousel({ items }: { items: ProgramCarouselItem[] }) {
  const railRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const rail = railRef.current
    if (!rail || items.length === 0) return
    const update = () => {
      const first = rail.children[0] as HTMLElement | undefined
      if (!first) return
      const width = first.offsetWidth + 12
      const index = Math.min(items.length - 1, Math.max(0, Math.round(rail.scrollLeft / width)))
      setActive(index)
    }
    update()
    rail.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      rail.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [items.length])

  if (items.length === 0) return null

  return (
    <>
      <div className="rail progs" ref={railRef}>
        {items.map((item) => (
          <Link key={item.slug} href={`/programas/${item.slug}`} className="prog">
            <div className="logo-box">
              {item.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.logoUrl} alt={item.title} loading="lazy" />
              ) : (
                <span className="sr">{item.title}</span>
              )}
            </div>
            <div className="info">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              {item.scheduleLabel && <span className="when">{item.scheduleLabel}</span>}
            </div>
          </Link>
        ))}
      </div>
      <div className="dots" aria-hidden="true">
        {items.map((item, index) => (
          <i key={item.slug} className={index === active ? 'on' : ''} />
        ))}
      </div>
    </>
  )
}
