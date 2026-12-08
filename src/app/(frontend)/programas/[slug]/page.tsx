import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cleanText } from '../../../../lib/clean-text'
import { getProgramBySlug } from '../../../../lib/api/programs'
import { getEpisodesByProgram } from '../../../../lib/api/episodes'
import { getPlaylistVideos } from '../../../../lib/youtube'
import EpisodeCard from '../../../../components/ui/EpisodeCard'
import ProgramEpisodes from '../../../../components/ui/ProgramEpisodes'
import { getProgramSchedule } from '../../../../lib/schedule'
import { timeAgo } from '../../../../lib/time-ago'
import Link from 'next/link'
import Image from 'next/image'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const programa = await getProgramBySlug(slug)
  if (!programa) return { title: 'Programa no encontrado' }
  const description = cleanText(programa.description, 10)?.slice(0, 160) || `Episodios y horarios de ${programa.title} en Beta On Air.`
  const cover = programa.coverImage as { url?: string } | null
  const logo = programa.logo as { url?: string } | null
  const image = cover?.url || logo?.url
  return {
    title: programa.title,
    description,
    openGraph: { title: programa.title, description, ...(image ? { images: [{ url: image }] } : {}) },
  }
}

export default async function ProgramSlugPage({
  params
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const programa = await getProgramBySlug(slug)
  if (!programa) notFound()

  // Obtener episodios reales del CMS filtrados por el slug del programa
  const episodios = await getEpisodesByProgram(slug)

  // Cargar videos de YouTube si el programa tiene una playlist configurada
  const playlistId = (programa as any).youtubePlaylistId as string | undefined
  const playlistVideos = playlistId ? await getPlaylistVideos(playlistId) : []

  const coverImage = (programa.coverImage as any)
  const logo = (programa.logo as any)
  const rawBg = (programa as any).backgroundImage
  const coverSrc = coverImage?.sizes?.program_cover?.url || coverImage?.url || ''
  const coverAlt = `Portada de ${programa.title}`

  const logoSrc = logo?.sizes?.program_logo?.url || logo?.url || ''
  const schedule = getProgramSchedule(slug)

  const bgImage = rawBg as any
  const bgSrc = bgImage?.url || bgImage?.sizes?.program_cover?.url || null

  return (
    <>
      {/* ── Overlay de background personalizado (solo si existe en Payload) ── */}
      {bgSrc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: -1,
          }}
        >
          <Image
            src={bgSrc}
            alt={`Fondo de ${programa.title}`}
            fill
            style={{ objectFit: 'cover' }}
            priority
            unoptimized={bgSrc.endsWith('.gif') || bgSrc.endsWith('.svg')}
          />
        </div>
      )}

      <main className="page-in">
        <div className="pagehead fade-in-up">
          <Link href="/programas" className="back">← Programas</Link>
          <div className="phead-row">
            {logoSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="plogo" src={logoSrc} alt={programa.title} />
            )}
            <h1 className="rocks">{programa.title}</h1>
          </div>
          <p style={{ marginTop: 12 }}>{programa.description}</p>
          {schedule && <span className="sched">{schedule.daysLabel} · {schedule.timeRange}</span>}
        </div>

        {coverImage?.url && (
          <div className="pcover fade-in-up">
            <Image src={coverSrc} alt={coverAlt} fill sizes="100vw" priority />
          </div>
        )}

        <section className="blk fade-in-up">
          <div className="head">
            <h2 className="rocks">Episodios</h2>
          </div>
          {playlistVideos.length > 0 ? (
            <ProgramEpisodes videos={playlistVideos.map((v) => ({ id: v.id, title: v.title, thumbnail: v.thumbnail, when: timeAgo(v.publishedAt) }))} />
          ) : episodios.length > 0 ? (
            <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {episodios.map((ep) => (
                <EpisodeCard
                  key={ep.id}
                  title={ep.title}
                  publishedAt={ep.publishedAt}
                  embedUrl={ep.embedUrl ?? null}
                  thumbnailUrl={(ep.thumbnail as any)?.url ?? null}
                />
              ))}
            </div>
          ) : (
            <p className="empty">Los episodios estarán disponibles próximamente.</p>
          )}
        </section>
      </main>
    </>
  )
}
