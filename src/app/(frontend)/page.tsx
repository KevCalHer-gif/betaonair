import React from 'react'
import Link from 'next/link'
import HeroSection from '../../components/sections/HeroSection'
import SocialMediaSection from '../../components/sections/SocialMediaSection'
import NewsCard from '../../components/ui/NewsCard'
import ProgramCarousel, { type ProgramCarouselItem } from '../../components/ui/ProgramCarousel'
import Countdown from '../../components/ui/Countdown'
import BellButton from '../../components/ui/BellButton'
import ShareButton from '../../components/ui/ShareButton'
import { getPrograms } from '../../lib/api/programs'
import { getNews } from '../../lib/api/news'
import { getActiveLiveStream, getLatestVideo, getChannelShorts, getRecentVideos } from '../../lib/youtube'
import { getSettings } from '../../lib/api/settings'
import { getProgramSchedule, getNextSchedule } from '../../lib/schedule'

export const dynamic = 'force-dynamic'

function getProgramLogo(program: any): string {
  return program?.logo?.sizes?.program_logo?.url || program?.logo?.url || ''
}

/** "Hace 3 días", "Hace 1 semana"… a partir de una fecha ISO. */
function timeAgo(iso: string): string {
  if (!iso) return ''
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Hace 1 día'
  if (days < 7) return `Hace ${days} días`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return weeks === 1 ? 'Hace 1 semana' : `Hace ${weeks} semanas`
  const months = Math.max(1, Math.floor(days / 30))
  return months === 1 ? 'Hace 1 mes' : `Hace ${months} meses`
}

export default async function HomePage() {
  const programas = await getPrograms()
  const noticias = (await getNews()).slice(0, 3)
  const settings = await getSettings()
  const liveStatus = await getActiveLiveStream()
  const latestVideo = await getLatestVideo()
  const shorts = await getChannelShorts()
  const recent = await getRecentVideos(4)
  const nextSchedule = getNextSchedule()

  const youtubeChannelUrl = settings?.youtubeUrl || 'https://www.youtube.com/@Betaonair'
  const tiktokUrl = settings?.tiktokUrl || 'https://www.tiktok.com/@betaonair'

  const nextProgramData = nextSchedule
    ? programas.find((p) => p.slug === nextSchedule.slug) || null
    : null

  const carouselItems: ProgramCarouselItem[] = programas.map((p) => {
    const schedule = getProgramSchedule(p.slug || '')
    return {
      slug: p.slug || '',
      title: p.title,
      logoUrl: getProgramLogo(p),
      description: p.description || '',
      scheduleLabel: schedule ? `${schedule.daysLabel} · ${schedule.timeRange}` : null,
    }
  })

  const latestVideoUrl = latestVideo ? `https://www.youtube.com/watch?v=${latestVideo.id}` : ''
  const previousVideos = recent.filter((v) => v.id !== latestVideo?.id).slice(0, 3)

  const renderNextCard = (extraClass: string) => {
    const cls = `next${extraClass ? ` ${extraClass}` : ''}`
    if (liveStatus.status === 'upcoming') {
      return (
        <div className={cls}>
          {liveStatus.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={liveStatus.thumbnail} alt="" loading="lazy" />
          ) : (
            <span className="next-ico" aria-hidden="true">📡</span>
          )}
          <div className="meta">
            <small>Próximo en vivo</small>
            <h3>{liveStatus.title}</h3>
            <Countdown
              target={liveStatus.scheduledStartTime || nextSchedule?.start.toISOString() || ''}
            />
          </div>
          <BellButton />
        </div>
      )
    }
    if (nextProgramData) {
      return (
        <div className={cls}>
          {getProgramLogo(nextProgramData) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={getProgramLogo(nextProgramData)} alt="" loading="lazy" />
          ) : (
            <span className="next-ico" aria-hidden="true">📡</span>
          )}
          <div className="meta">
            <small>Próximo en vivo</small>
            <h3>{nextProgramData.title}</h3>
            {nextSchedule && (
              <span className="when-next">
                {nextSchedule.daysLabel} · {nextSchedule.timeRange}
              </span>
            )}
          </div>
          <BellButton />
        </div>
      )
    }
    return (
      <div className={cls}>
        <span className="next-ico" aria-hidden="true">📡</span>
        <div className="meta">
          <small>Próximo en vivo</small>
          <h3>No hay transmisión en vivo en este momento</h3>
        </div>
      </div>
    )
  }

  return (
    <>
      <HeroSection slogan={settings?.slogan || null}>
        {liveStatus.status !== 'live' && renderNextCard('d-only')}
      </HeroSection>

      {/* Próximo en vivo: en vivo = siempre en esta sección; si no, móvil aquí y escritorio dentro del hero */}
      <section className={`blk${liveStatus.status === 'live' ? '' : ' m-only'}`} id="vivo">
        <div className="pad">
          {liveStatus.status === 'live' ? (
            <div>
              <p className="live-title">{liveStatus.title}</p>
              <div className="liveframe">
                <iframe
                  src={`https://www.youtube.com/embed/${liveStatus.videoId}?autoplay=1&mute=1`}
                  title={liveStatus.title}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              </div>
              <p className="live-link">
                <a href={youtubeChannelUrl} target="_blank" rel="noopener noreferrer">
                  Ver más en YouTube →
                </a>
              </p>
            </div>
          ) : (
            renderNextCard('')
          )}
        </div>
      </section>

      {/* Último episodio (se oculta si la API de YouTube falla) */}
      {latestVideo && (
        <section className="blk" id="ultimo">
          <div className="head">
            <h2 className="rocks">Último episodio</h2>
            <a href={youtubeChannelUrl} target="_blank" rel="noopener noreferrer">
              Ver todos
            </a>
          </div>
          <div className="pad epwrap">
            <article className="ep">
              <a
                className="thumb"
                href={latestVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Reproducir: ${latestVideo.title}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={latestVideo.thumbnail} alt="" loading="lazy" />
                <span className="play" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </a>
              <div className="body">
                <span className="tag">Último video</span>
                <h3>{latestVideo.title}</h3>
                <div className="plats">
                  <a className="plat" href={latestVideoUrl} target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" fill="#ff0033" aria-hidden="true">
                      <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z" />
                    </svg>
                    YouTube
                  </a>
                  <ShareButton url={latestVideoUrl} title={latestVideo.title} />
                </div>
              </div>
            </article>
            {previousVideos.length > 0 && (
              <aside className="eplist" aria-label="Episodios anteriores">
                <h3>Anteriores</h3>
                {previousVideos.map((v) => (
                  <a
                    key={v.id}
                    className="eprow"
                    href={`https://www.youtube.com/watch?v=${v.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.thumbnail} alt="" loading="lazy" />
                    <div>
                      <strong>{v.title}</strong>
                      <small>{timeAgo(v.publishedAt)}</small>
                    </div>
                  </a>
                ))}
              </aside>
            )}
          </div>
        </section>
      )}

      {/* Programas */}
      <section className="blk" id="programas">
        <div className="head">
          <h2 className="rocks">Programas</h2>
          <Link href="/programas">Ver todos</Link>
        </div>
        <ProgramCarousel items={carouselItems} />
      </section>

      {/* Clips (se oculta si la API de YouTube falla) */}
      {shorts.length > 0 && (
        <section className="blk">
          <div className="head">
            <h2 className="rocks">Clips</h2>
            <a href={tiktokUrl} target="_blank" rel="noopener noreferrer">
              Ver en TikTok
            </a>
          </div>
          <div className="rail clips">
            {shorts.map((short) => (
              <a
                key={short.id}
                className="clip"
                href={`https://www.youtube.com/shorts/${short.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={short.thumbnail} alt="" loading="lazy" />
                <span className="src">Shorts</span>
                <span className="cap">{short.title}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="tail" id="patrocinios">
      {/* Patrocinios */}
      <section className="blk spons-sec">
        <div className="spons">
          <h2 className="rocks">Tu marca al aire</h2>
          <p>
            Llega a una audiencia joven de La Paz con menciones en vivo, segmentos patrocinados y
            clips para redes.
          </p>
          <ul>
            <li>Menciones en programas en vivo</li>
            <li>Segmentos y concursos con tu marca</li>
            <li>Contenido vertical para TikTok e Instagram</li>
          </ul>
          <Link href="/contacto" className="btn primary">
            Quiero anunciar
          </Link>
        </div>
      </section>


      {/* Noticias */}
      <section className="blk news-sec">
        <div className="head">
          <h2 className="rocks">Noticias</h2>
          <Link href="/noticias">Ver todas</Link>
        </div>
        <div className="pad newsgrid">
          {noticias.length === 0 ? (
            <p className="empty">No hay noticias publicadas aún.</p>
          ) : (
            noticias.map((n) => {
              const cats =
                (n.categories as any[] | undefined)?.map((c: any) => ({
                  id: c.id,
                  name: c.name,
                  color: c.color,
                })) || []
              const cover = n.coverImage as { url?: string; alt?: string } | null | undefined
              const coverData = cover?.url ? { url: cover.url, alt: cover.alt } : null
              return (
                <NewsCard
                  key={n.id}
                  titulo={n.title}
                  fecha={
                    n.publishedAt
                      ? new Date(n.publishedAt).toLocaleDateString('es-BO', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : ''
                  }
                  slug={n.slug || ''}
                  resumen={n.excerpt || ''}
                  categories={cats}
                  coverImage={coverData}
                />
              )
            })
          )}
        </div>
      </section>

      <SocialMediaSection
        tiktokUrl={settings?.tiktokUrl || null}
        facebookUrl={settings?.facebookUrl || null}
        youtubeUrl={settings?.youtubeUrl || null}
        instagramUrl={settings?.instagramUrl || null}
      />
      </div>
    </>
  )
}
