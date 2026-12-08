import Link from 'next/link'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { cleanText } from '../../lib/clean-text'

interface HeroSectionProps {
  slogan?: string | null
  /** Contenido extra bajo los botones (tarjeta "Próximo en vivo" en escritorio). */
  children?: ReactNode
}

export default function HeroSection({ slogan, children }: HeroSectionProps) {
  const sloganText = cleanText(slogan) || 'Hacemos que se note.'

  return (
    <section className="hero">
      <Image
        src="/img/ep01.webp"
        alt=""
        className="bg"
        fill
        priority
        sizes="100vw"
      />
      <div className="neon" aria-hidden="true" />
      <div className="hero-copy">
        <span className="eyebrow">● Streaming desde La Paz</span>
        <h1 className="rocks">
          Conversaciones <em>sin filtro</em>
        </h1>
        <p>{sloganText}</p>
        <div className="ctas">
          <Link href="#ultimo" className="btn primary">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Último episodio
          </Link>
          <Link href="/programas" className="btn ghost">
            Programas
          </Link>
        </div>
        {children}
      </div>
      {/* Foto vertical: solo escritorio (oculta y sin descarga en móvil). */}
      <figure className="hero-media">
        {/* <picture> con media: el navegador solo descarga la foto en escritorio (>=900px). */}
        <picture>
          <source media="(min-width: 900px)" srcSet="/img/hero-lg.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            alt="El estudio de Beta On Air"
            loading="lazy"
          />
        </picture>
        <figcaption>📍 Nuestro estudio en La Paz</figcaption>
      </figure>
    </section>
  )
}
