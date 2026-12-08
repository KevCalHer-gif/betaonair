'use client'

import { useState } from 'react'

export interface EpisodeItem {
  id: string
  title: string
  thumbnail: string
  when: string
}

/** Episodios del programa: se reproducen aquí mismo; 12 y «Ver más». */
export default function ProgramEpisodes({ videos, step = 12 }: { videos: EpisodeItem[]; step?: number }) {
  const [shown, setShown] = useState(step)
  const [active, setActive] = useState<EpisodeItem | null>(null)

  return (
    <div className="pad">
      {active && (
        <div className="vplayer">
          <p className="live-title">{active.title}</p>
          <div className="liveframe">
            <iframe
              src={`https://www.youtube.com/embed/${active.id}?autoplay=1`}
              title={active.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}
      <div className="vlist">
        {videos.slice(0, shown).map((v) => (
          <button
            key={v.id}
            type="button"
            className={`vrow${active?.id === v.id ? ' on' : ''}`}
            onClick={() => {
              setActive(v)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.thumbnail} alt="" loading="lazy" />
            <div>
              <strong>{v.title}</strong>
              <small>{v.when}</small>
            </div>
          </button>
        ))}
      </div>
      {shown < videos.length && (
        <div className="ctas" style={{ maxWidth: 320, marginTop: 16 }}>
          <button type="button" className="btn ghost" onClick={() => setShown((n) => n + step)}>
            Ver más
          </button>
        </div>
      )}
    </div>
  )
}
