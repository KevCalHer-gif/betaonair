import Link from 'next/link'
import Image from 'next/image'

interface HeroSectionProps {
  slogan?: string | null
}

export default function HeroSection({ slogan }: HeroSectionProps) {
  const sloganText = slogan || 'Hacemos que se note.'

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
    </section>
  )
}
