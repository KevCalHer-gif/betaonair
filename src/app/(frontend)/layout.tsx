import React from 'react'
import Link from 'next/link'
import './styles.css'
import './animations.css'
import NavLink from '../../components/ui/NavLink'
import TrackPageView from '../../components/ui/TrackPageView'
import LivePill from '../../components/ui/LivePill'
import BottomTabBar from '../../components/ui/BottomTabBar'
import { getSettings } from '../../lib/api/settings'
import { getActiveLiveStream } from '../../lib/youtube'
import { getNextSchedule, formatNextSchedule } from '../../lib/schedule'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Metadata, Viewport } from 'next'

export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b0a0f',
}

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''
  const defaultDescription = 'Beta On Air — Hacemos que se note.'

  try {
    const payload = await getPayload({ config: configPromise })
    const seoGlobal = await payload.findGlobal({ slug: 'seo' })
    const settings = await payload.findGlobal({ slug: 'settings' })

    const siteName = settings?.siteName || 'Beta On Air'

    const ogImageUrl =
      seoGlobal?.ogImage && typeof seoGlobal.ogImage === 'object' && seoGlobal.ogImage.url
        ? seoGlobal.ogImage.url.startsWith('http')
          ? seoGlobal.ogImage.url
          : `${siteUrl}${seoGlobal.ogImage.url}`
        : null

    return {
      title: seoGlobal?.metaTitle || siteName,
      description: seoGlobal?.metaDescription || defaultDescription,
      openGraph: {
        title: seoGlobal?.metaTitle || siteName,
        description: seoGlobal?.metaDescription || defaultDescription,
        ...(ogImageUrl ? { images: [{ url: ogImageUrl }] } : {}),
      },
    }
  } catch (error) {
    console.error('generateMetadata: failed to fetch SEO/Settings from Payload', error)
    return {
      title: 'Beta On Air',
      description: defaultDescription,
    }
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const year = new Date().getFullYear()
  const settings = await getSettings()
  const siteName = settings?.siteName || 'Beta On Air'
  const gaId = process.env.NEXT_PUBLIC_GA_ID
  const liveStatus = await getActiveLiveStream()
  const nextSchedule = getNextSchedule()
  const nextLabel = nextSchedule ? `Próximo vivo · ${formatNextSchedule(nextSchedule)}` : 'Próximo vivo'
  const logoSrc = settings?.logoUrl || '/img/beta.webp'

  return (
    <html lang="es">
      <head>
        <link
          rel="preload"
          href="/fonts/chinese-rocks-rg.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        {gaId && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`,
              }}
            />
          </>
        )}
      </head>
      <body>
        <TrackPageView />
        <header className="top">
          <Link href="/" className="logo" aria-label="Beta On Air, inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} alt="Beta On Air" width={26} height={40} />
          </Link>
          <LivePill initialStatus={liveStatus} nextLabel={nextLabel} />
          <nav className="topnav" aria-label="Navegación principal">
            <NavLink href="/programas">Programas</NavLink>
            <NavLink href="/en-vivo">En Vivo</NavLink>
            <NavLink href="/#ultimo">Episodios</NavLink>
            <NavLink href="/noticias">Noticias</NavLink>
            <NavLink href="/patrocinios">Patrocinios</NavLink>
            <NavLink href="/servicios">Servicios</NavLink>
            <NavLink href="/contacto">Contacto</NavLink>
          </nav>
        </header>
        <div className="shell">{children}</div>
        <footer className="footer">
          <span>© {year} {siteName} · La Paz, Bolivia</span>
          <span className="footer-links">
            <Link href="/contacto">Contacto</Link>
            <Link href="/servicios">Servicios</Link>
            <Link href="/noticias">Noticias</Link>
          </span>
        </footer>
        <BottomTabBar />
      </body>
    </html>
  )
}
