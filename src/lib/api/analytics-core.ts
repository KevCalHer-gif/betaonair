/**
 * Métricas del panel de Analytics. Se calculan sobre la colección `pageviews` sin cambiar su esquema.
 *
 * Importante: el registro del sitio crea DOS documentos por visita: uno al entrar (duration = 0)
 * y otro al salir (duration > 0, solo con el tiempo). Por eso:
 *  - «vistas» = documentos de entrada (duration vacío o 0);
 *  - «tiempo en página» = media de los documentos de salida;
 *  - «rebote» = sesiones con una sola página vista (la duración no sirve para eso).
 * Todas las fechas y horas se calculan en hora de La Paz (UTC-4).
 */

export interface Row {
  path: string
  sessionId?: string | null
  device?: string | null
  referrer?: string | null
  duration?: number | null
  contentType?: string | null
  contentSlug?: string | null
  contentTitle?: string | null
  timestamp?: string | null
  createdAt: string
}

const LA_PAZ_OFFSET_MS = 4 * 3600_000
const DAY_MS = 86_400_000
const MAX_DURATION_S = 1800

const timeOf = (r: Row) => new Date(r.timestamp || r.createdAt).getTime()
const lpDate = (ms: number) => new Date(ms - LA_PAZ_OFFSET_MS)
const dayKey = (ms: number) => lpDate(ms).toISOString().slice(0, 10)
const isExit = (r: Row) => (r.duration ?? 0) > 0

export interface Kpis {
  views: number
  sessions: number
  pagesPerSession: number
  avgSeconds: number
  bounceRate: number
}

export interface AnalyticsSummary {
  days: number
  current: Kpis
  previous: Kpis
  timeline: { date: string; views: number; sessions: number }[]
  /** heatmap[díaSemana 0=Dom…6=Sáb][hora 0–23] */
  heatmap: number[][]
  sources: { name: string; views: number }[]
  devices: { device: string; views: number }[]
  topPages: { title: string; path: string; contentType: string; views: number }[]
  viewsByType: { type: string; views: number }[]
}

function kpis(rows: Row[]): Kpis {
  const entries = rows.filter((r) => !isExit(r))
  const exits = rows.filter(isExit)
  const perSession = new Map<string, number>()
  for (const e of entries) if (e.sessionId) perSession.set(e.sessionId, (perSession.get(e.sessionId) ?? 0) + 1)
  const sessions = perSession.size
  const bounced = [...perSession.values()].filter((n) => n === 1).length
  const durations = exits.map((e) => Math.min(e.duration ?? 0, MAX_DURATION_S))
  return {
    views: entries.length,
    sessions,
    pagesPerSession: sessions ? Math.round((entries.length / sessions) * 10) / 10 : 0,
    avgSeconds: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
    bounceRate: sessions ? Math.round((bounced / sessions) * 100) : 0,
  }
}

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia)\./
export function classifySource(referrer: string | null | undefined, ownHost = 'betaonair.com'): string {
  if (!referrer) return 'Directo'
  let host = ''
  try {
    host = new URL(referrer).hostname.replace(/^www\./, '').replace(/^m\./, '')
  } catch {
    return 'Directo'
  }
  if (!host || host.endsWith(ownHost) || host === 'localhost') return 'Directo'
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube'
  if (/(^|\.)tiktok\.com$/.test(host)) return 'TikTok'
  if (/(^|\.)instagram\.com$/.test(host)) return 'Instagram'
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host) || host === 'l.facebook.com') return 'Facebook'
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(host)) return 'WhatsApp'
  if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(host)) return 'X'
  if (SEARCH.test(host)) return 'Buscadores'
  return 'Otros sitios'
}

const tally = <K extends string>(items: K[]) => {
  const map = new Map<K, number>()
  for (const i of items) map.set(i, (map.get(i) ?? 0) + 1)
  return [...map.entries()].sort((a, b) => b[1] - a[1])
}

export function buildSummary(rows: Row[], days: number, now: number): AnalyticsSummary {
  const startCurrent = now - days * DAY_MS
  const startPrevious = now - days * 2 * DAY_MS
  const current = rows.filter((r) => timeOf(r) >= startCurrent)
  const previous = rows.filter((r) => timeOf(r) >= startPrevious && timeOf(r) < startCurrent)
  const entries = current.filter((r) => !isExit(r))

  // Línea de tiempo con días en cero incluidos
  const byDay = new Map<string, { views: number; sessions: Set<string> }>()
  for (let i = days - 1; i >= 0; i -= 1) byDay.set(dayKey(now - i * DAY_MS), { views: 0, sessions: new Set() })
  for (const e of entries) {
    const slot = byDay.get(dayKey(timeOf(e)))
    if (!slot) continue
    slot.views += 1
    if (e.sessionId) slot.sessions.add(e.sessionId)
  }
  const timeline = [...byDay.entries()].map(([date, v]) => ({ date, views: v.views, sessions: v.sessions.size }))

  // Mapa de calor día × hora (La Paz)
  const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  for (const e of entries) {
    const d = lpDate(timeOf(e))
    heatmap[d.getUTCDay()][d.getUTCHours()] += 1
  }

  const sources = tally(entries.map((e) => classifySource(e.referrer))).map(([name, views]) => ({ name, views }))
  const devices = tally(entries.map((e) => e.device || 'desktop')).map(([device, views]) => ({ device, views }))
  const viewsByType = tally(entries.map((e) => e.contentType || 'otro')).map(([type, views]) => ({ type, views }))

  const pages = new Map<string, { title: string; path: string; contentType: string; views: number }>()
  for (const e of entries) {
    if (!e.path || e.path.startsWith('/admin')) continue
    const p = pages.get(e.path)
    if (p) p.views += 1
    else pages.set(e.path, { title: e.contentTitle || e.path, path: e.path, contentType: e.contentType || 'otro', views: 1 })
  }
  const topPages = [...pages.values()].sort((a, b) => b.views - a.views).slice(0, 10)

  return { days, current: kpis(current), previous: kpis(previous), timeline, heatmap, sources, devices, topPages, viewsByType }
}
