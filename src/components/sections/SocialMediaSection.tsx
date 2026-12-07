import React from 'react'

interface SocialMediaSectionProps {
  tiktokUrl?: string | null
  facebookUrl?: string | null
  youtubeUrl?: string | null
  instagramUrl?: string | null
}

const DEFAULT_URLS = {
  tiktok: 'https://www.tiktok.com/@betaonair',
  facebook: 'https://www.facebook.com/profile.php?id=61576840409796',
  youtube: 'https://www.youtube.com/@Betaonair',
  instagram: 'https://www.instagram.com/beta_onair/',
}

export default function SocialMediaSection(props: SocialMediaSectionProps) {
  const socials = [
    {
      name: 'TikTok',
      url: props.tiktokUrl || DEFAULT_URLS.tiktok,
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z" />
        </svg>
      ),
    },
    {
      name: 'YouTube',
      url: props.youtubeUrl || DEFAULT_URLS.youtube,
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z" />
        </svg>
      ),
    },
    {
      name: 'Instagram',
      url: props.instagramUrl || DEFAULT_URLS.instagram,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      url: props.facebookUrl || DEFAULT_URLS.facebook,
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.3 3.5 10.3 6v2H8v3h2.3v11H14V11h2.6l.4-3z" />
        </svg>
      ),
    },
  ]

  return (
    <section className="blk social-sec">
      <div className="head">
        <h2 className="rocks">Síguenos</h2>
      </div>
      <nav className="social" aria-label="Redes sociales">
        {socials.map(({ name, url, icon }) => (
          <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name}>
            {icon}
            {name}
          </a>
        ))}
      </nav>
    </section>
  )
}
