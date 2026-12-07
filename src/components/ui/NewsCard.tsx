import Link from 'next/link'
import '@/app/(frontend)/animations.css'

interface CategoryBadge {
  id?: number
  name: string
  color?: string | null
}

interface NewsCardProps {
  titulo: string
  fecha: string
  slug: string
  resumen: string
  categories?: CategoryBadge[]
  coverImage?: { url?: string; alt?: string } | null
}

export default function NewsCard({ titulo, fecha, slug, resumen, categories, coverImage }: NewsCardProps) {
  return (
    <article className="newscard fade-in-up">
      {coverImage?.url && (
        <Link
          href={`/noticias/${slug}`}
          className="newscard-cover"
          tabIndex={-1}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={coverImage.url} alt={coverImage.alt || titulo} loading="lazy" />
        </Link>
      )}
      {categories && categories.length > 0 && (
        <div className="chips">
          {categories.map((cat, idx) => (
            <span key={cat.id || idx} className="chip" style={{ background: cat.color || 'var(--red)' }}>
              {cat.name}
            </span>
          ))}
        </div>
      )}
      <h2>{titulo}</h2>
      {fecha && <p className="date">{fecha}</p>}
      <p className="excerpt">{resumen}</p>
      <Link href={`/noticias/${slug}`} className="more">
        Leer más →
      </Link>
    </article>
  )
}
