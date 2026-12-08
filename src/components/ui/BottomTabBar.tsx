'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

const MORE_LINKS = [
  { href: 'https://www.youtube.com/@Betaonair', label: 'YouTube' },
  { href: 'https://www.tiktok.com/@betaonair', label: 'TikTok' },
  { href: 'https://www.instagram.com/beta_onair/', label: 'Instagram' },
  { href: 'https://www.facebook.com/profile.php?id=61576840409796', label: 'Facebook' },
]

const HomeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </svg>
)

const ProgramsIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
)

const LiveIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="2" />
    <path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5" />
  </svg>
)

const EpisodesIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M10 9l5 3-5 3z" fill="currentColor" />
  </svg>
)

const MoreIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

export default function BottomTabBar() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    setMoreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname?.startsWith(href))

  return (
    <>
      {moreOpen && (
        <>
          <button
            type="button"
            className="more-backdrop"
            aria-label="Cerrar menú"
            onClick={() => setMoreOpen(false)}
          />
          <nav className="more-panel" aria-label="Más secciones">
            {MORE_LINKS.map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" onClick={() => setMoreOpen(false)}>
                {label}
              </a>
            ))}
          </nav>
        </>
      )}
      <nav className="tabbar" aria-label="Navegación principal">
        <Link href="/" className={isActive('/') ? 'cur' : ''} aria-current={isActive('/') ? 'page' : undefined}>
          {HomeIcon}
          Inicio
        </Link>
        <Link
          href="/programas"
          className={isActive('/programas') ? 'cur' : ''}
          aria-current={isActive('/programas') ? 'page' : undefined}
        >
          {ProgramsIcon}
          Programas
        </Link>
        <Link
          href="/en-vivo"
          className={`live${isActive('/en-vivo') ? ' cur' : ''}`}
          aria-current={isActive('/en-vivo') ? 'page' : undefined}
        >
          <span className="ic">{LiveIcon}</span>
          En Vivo
        </Link>
        <Link href="/#ultimo">{EpisodesIcon}Episodios</Link>
        <button
          type="button"
          className={moreOpen ? 'cur' : ''}
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
        >
          {MoreIcon}
          Más
        </button>
      </nav>
    </>
  )
}
