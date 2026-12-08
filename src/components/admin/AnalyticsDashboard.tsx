'use client'

import React, { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

/* ── Paleta: tonos medios que se ven igual en el tema claro y el oscuro de Payload ── */
const ACCENT = '#e2365f'
const SERIES = ['#e2365f', '#38bdf8']
const DEVICE_COLORS: Record<string, string> = { mobile: '#34d399', desktop: '#38bdf8', tablet: '#fbbf24' }
const TYPE_COLORS: Record<string, string> = {
  podcast: '#a78bfa',
  video: '#38bdf8',
  noticia: '#34d399',
  servicio: '#fbbf24',
  portafolio: '#fb923c',
  'en-vivo': '#e2365f',
  otro: '#94a3b8',
}
const SOURCE_COLORS: Record<string, string> = {
  Directo: '#94a3b8',
  YouTube: '#ef4444',
  TikTok: '#22d3ee',
  Instagram: '#e879f9',
  Facebook: '#60a5fa',
  WhatsApp: '#34d399',
  Buscadores: '#fbbf24',
  X: '#cbd5e1',
  'Otros sitios': '#a78bfa',
}

/* ── Colores del tema de Payload (funcionan en claro y oscuro) ── */
const T = {
  text: 'var(--theme-text, #e5e5e5)',
  muted: 'var(--theme-elevation-600, #9a9a9a)',
  card: 'var(--theme-elevation-50, #141414)',
  cell: 'var(--theme-elevation-100, #1f1f1f)',
  line: 'var(--theme-elevation-150, #2a2a2a)',
}

const CARD: React.CSSProperties = {
  background: T.card,
  border: `1px solid ${T.line}`,
  borderRadius: 14,
  padding: '1.25rem 1.5rem',
}
const TOOLTIP: React.CSSProperties = {
  background: T.card,
  border: `1px solid ${T.line}`,
  borderRadius: 8,
  color: T.text,
  fontSize: '0.8rem',
}
const AXIS = { fill: T.muted, fontSize: 11 }

interface Kpis { views: number; sessions: number; pagesPerSession: number; avgSeconds: number; bounceRate: number }
interface Summary {
  days: number
  current: Kpis
  previous: Kpis
  timeline: { date: string; views: number; sessions: number }[]
  heatmap: number[][]
  sources: { name: string; views: number }[]
  devices: { device: string; views: number }[]
  topPages: { title: string; path: string; contentType: string; views: number }[]
  viewsByType: { type: string; views: number }[]
}

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const DEVICE_LABEL: Record<string, string> = { mobile: 'Móvil', desktop: 'Escritorio', tablet: 'Tablet' }
const TYPE_LABEL: Record<string, string> = {
  podcast: 'Programa', video: 'Video', noticia: 'Noticia', servicio: 'Servicio',
  portafolio: 'Portafolio', 'en-vivo': 'En vivo', otro: 'Otro',
}

const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`)

function delta(cur: number, prev: number, invert = false, unit: '%' | 'pts' = '%') {
  if (!prev && !cur) return { text: 'sin datos previos', color: T.muted }
  if (!prev) return { text: 'nuevo', color: '#34d399' }
  const diff = unit === '%' ? Math.round(((cur - prev) / prev) * 100) : Math.round(cur - prev)
  if (diff === 0) return { text: '= vs período anterior', color: T.muted }
  const good = invert ? diff < 0 : diff > 0
  return {
    text: `${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)}${unit === '%' ? '%' : ' pts'} vs período anterior`,
    color: good ? '#34d399' : '#f87171',
  }
}

export default function AnalyticsDashboard() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    fetch(`/api/analytics-summary?days=${days}`, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json()
      })
      .then(setData)
      .catch(() => setError('No se pudieron cargar los datos.'))
      .finally(() => setLoading(false))
  }, [days])

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: 1200, margin: '0 auto', color: T.text }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <h1 style={{ color: ACCENT, fontSize: '1.5rem', margin: 0 }}>📊 Panel de Analytics</h1>
        <div role="group" aria-label="Período" style={{ display: 'flex', gap: 6 }}>
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                cursor: 'pointer',
                border: `1px solid ${days === d ? ACCENT : T.line}`,
                background: days === d ? ACCENT : 'transparent',
                color: days === d ? '#fff' : T.text,
                fontWeight: 600,
                fontSize: '0.8rem',
              }}
            >
              {d} días
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <p style={{ color: T.muted }}>Cargando métricas…</p>
      ) : error || !data ? (
        <div style={{ ...CARD, textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: T.muted, margin: 0 }}>{error || 'Sin datos disponibles.'}</p>
        </div>
      ) : (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
          <Content data={data} />
        </div>
      )}
    </div>
  )
}

function Content({ data }: { data: Summary }) {
  const { current: c, previous: p } = data
  const max = Math.max(1, ...data.heatmap.flat())
  const timeline = data.timeline.map((d) => ({ ...d, label: d.date.slice(5) }))

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        <Kpi title="Vistas" value={c.views.toLocaleString('es-BO')} d={delta(c.views, p.views)} />
        <Kpi title="Sesiones" value={c.sessions.toLocaleString('es-BO')} d={delta(c.sessions, p.sessions)} />
        <Kpi title="Páginas por sesión" value={String(c.pagesPerSession)} d={delta(c.pagesPerSession, p.pagesPerSession)} />
        <Kpi title="Tiempo medio en página" value={c.avgSeconds ? fmtDuration(c.avgSeconds) : '—'} d={delta(c.avgSeconds, p.avgSeconds)} />
        <Kpi title="Rebote (1 sola página)" value={`${c.bounceRate}%`} d={delta(c.bounceRate, p.bounceRate, true, 'pts')} />
      </div>

      {c.views === 0 && (
        <div style={{ ...CARD, textAlign: 'center', marginBottom: 20 }}>
          <p style={{ margin: 0, color: T.muted }}>Aún no hay visitas en este período. Aparecerán cuando se navegue por el sitio.</p>
        </div>
      )}

      <Section title="Visitas por día">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={timeline} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.line} />
            <XAxis dataKey="label" tick={AXIS} stroke={T.line} minTickGap={20} />
            <YAxis tick={AXIS} stroke={T.line} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP} labelStyle={{ color: T.muted }} />
            <Legend wrapperStyle={{ fontSize: 12, color: T.muted }} />
            <Line name="Vistas" type="monotone" dataKey="views" stroke={SERIES[0]} strokeWidth={2.5} dot={false} />
            <Line name="Sesiones" type="monotone" dataKey="sessions" stroke={SERIES[1]} strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Section>

      <Section title="¿Cuándo nos visitan? (hora de La Paz)">
        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 620 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(24, 1fr)', gap: 3, marginBottom: 3 }}>
              <span />
              {Array.from({ length: 24 }, (_, h) => (
                <span key={h} style={{ fontSize: 10, textAlign: 'center', color: T.muted }}>{h % 3 === 0 ? h : ''}</span>
              ))}
            </div>
            {[1, 2, 3, 4, 5, 6, 0].map((day) => (
              <div key={day} style={{ display: 'grid', gridTemplateColumns: '36px repeat(24, 1fr)', gap: 3, marginBottom: 3 }}>
                <span style={{ fontSize: 11, color: T.muted, alignSelf: 'center' }}>{DAY_NAMES[day]}</span>
                {data.heatmap[day].map((v, h) => (
                  <span
                    key={h}
                    title={`${DAY_NAMES[day]} ${String(h).padStart(2, '0')}:00 — ${v} vistas`}
                    style={{
                      height: 22,
                      borderRadius: 4,
                      background: v ? `rgba(226, 54, 95, ${0.15 + 0.85 * (v / max)})` : T.cell,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </Section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        <Section title="¿De dónde llegan?">
          <HBar rows={data.sources.map((s) => ({ name: s.name, views: s.views, color: SOURCE_COLORS[s.name] || '#94a3b8' }))} />
        </Section>
        <Section title="Dispositivos">
          <HBar rows={data.devices.map((d) => ({ name: DEVICE_LABEL[d.device] || d.device, views: d.views, color: DEVICE_COLORS[d.device] || '#94a3b8' }))} />
        </Section>
      </div>

      <Section title="Páginas más vistas">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ color: T.muted, textAlign: 'left', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '6px 8px' }}>#</th>
              <th style={{ padding: '6px 8px' }}>Página</th>
              <th style={{ padding: '6px 8px' }}>Tipo</th>
              <th style={{ padding: '6px 8px', textAlign: 'right' }}>Vistas</th>
            </tr>
          </thead>
          <tbody>
            {data.topPages.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: '1.5rem', textAlign: 'center', color: T.muted }}>Sin datos todavía</td></tr>
            ) : (
              data.topPages.map((row, i) => (
                <tr key={row.path} style={{ borderTop: `1px solid ${T.line}` }}>
                  <td style={{ padding: '8px', color: T.muted }}>{i + 1}</td>
                  <td style={{ padding: '8px', fontWeight: 600 }}>{row.title}</td>
                  <td style={{ padding: '8px' }}>
                    <span style={{ background: TYPE_COLORS[row.contentType] || '#94a3b8', color: '#0b0b0b', borderRadius: 999, padding: '2px 10px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {TYPE_LABEL[row.contentType] || row.contentType}
                    </span>
                  </td>
                  <td style={{ padding: '8px', textAlign: 'right', fontWeight: 700, color: ACCENT }}>{row.views}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Section>

      <p style={{ color: T.muted, fontSize: '0.75rem', lineHeight: 1.6 }}>
        «Vistas» cuenta una por página abierta. «Sesión» es una visita a la pestaña del navegador. «Rebote» es la proporción de
        sesiones que vieron una sola página. El país no se muestra: el servidor actual no lo informa.
      </p>
    </>
  )
}

function Kpi({ title, value, d }: { title: string; value: string; d: { text: string; color: string } }) {
  return (
    <div style={{ ...CARD, padding: '1rem 1.1rem' }}>
      <p style={{ margin: 0, color: T.muted, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{title}</p>
      <p style={{ margin: '6px 0 4px', fontSize: '1.7rem', fontWeight: 700, color: T.text, lineHeight: 1.1 }}>{value}</p>
      <p style={{ margin: 0, fontSize: '0.72rem', color: d.color, fontWeight: 600 }}>{d.text}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ ...CARD, marginBottom: 20 }}>
      <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 600, color: T.text }}>{title}</h2>
      {children}
    </section>
  )
}

function HBar({ rows }: { rows: { name: string; views: number; color: string }[] }) {
  if (!rows.length) return <p style={{ color: T.muted, margin: 0 }}>Sin datos todavía</p>
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 38)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={T.line} horizontal={false} />
        <XAxis type="number" tick={AXIS} stroke={T.line} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={{ ...AXIS, fontSize: 12 }} stroke={T.line} width={100} />
        <Tooltip contentStyle={TOOLTIP} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
        <Bar dataKey="views" name="Vistas" radius={[0, 6, 6, 0]}>
          {rows.map((r) => (
            <Cell key={r.name} fill={r.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
