import { describe, expect, it } from 'vitest'
import { buildSummary, classifySource, type Row } from '../../src/lib/api/analytics-core'

// Miércoles 2026-12-09 15:00 UTC = 11:00 en La Paz
const NOW = Date.parse('2026-12-09T15:00:00Z')
const H = 3600_000
const row = (over: Partial<Row> & { ago: number }): Row => ({
  path: '/', sessionId: 's1', device: 'mobile', referrer: '', duration: 0,
  createdAt: new Date(NOW - over.ago).toISOString(), timestamp: new Date(NOW - over.ago).toISOString(), ...over,
})

describe('analytics', () => {
  it('clasifica el origen del tráfico', () => {
    expect(classifySource('')).toBe('Directo')
    expect(classifySource('https://l.instagram.com/x')).toBe('Instagram')
    expect(classifySource('https://www.youtube.com/watch?v=1')).toBe('YouTube')
    expect(classifySource('https://www.google.com/')).toBe('Buscadores')
    expect(classifySource('https://betaonair.com/programas')).toBe('Directo')
    expect(classifySource('https://foo.example.com')).toBe('Otros sitios')
  })

  it('no cuenta dos veces cada visita (entrada + salida) y calcula rebote y tiempo', () => {
    const rows: Row[] = [
      // sesión A: 2 páginas (entrada+salida cada una)
      row({ ago: 3 * H, sessionId: 'A', path: '/' }),
      row({ ago: 3 * H - 1000, sessionId: 'A', path: '/', duration: 30 }),
      row({ ago: 2 * H, sessionId: 'A', path: '/programas' }),
      row({ ago: 2 * H - 1000, sessionId: 'A', path: '/programas', duration: 90 }),
      // sesión B: 1 página → rebote
      row({ ago: 1 * H, sessionId: 'B', path: '/', referrer: 'https://www.tiktok.com/', device: 'desktop' }),
    ]
    const s = buildSummary(rows, 7, NOW)
    expect(s.current.views).toBe(3)
    expect(s.current.sessions).toBe(2)
    expect(s.current.pagesPerSession).toBe(1.5)
    expect(s.current.bounceRate).toBe(50)
    expect(s.current.avgSeconds).toBe(60)
    expect(s.sources.find((x) => x.name === 'TikTok')?.views).toBe(1)
    expect(s.timeline).toHaveLength(7)
    expect(s.timeline.reduce((a, d) => a + d.views, 0)).toBe(3)
  })

  it('compara con el período anterior y usa hora de La Paz en el mapa de calor', () => {
    const rows: Row[] = [
      row({ ago: 1 * H, sessionId: 'N' }), // miércoles 10:00 La Paz
      row({ ago: 8 * 24 * H, sessionId: 'P1' }),
      row({ ago: 9 * 24 * H, sessionId: 'P2' }),
    ]
    const s = buildSummary(rows, 7, NOW)
    expect(s.current.views).toBe(1)
    expect(s.previous.views).toBe(2)
    expect(s.heatmap[3][10]).toBe(1)
  })
})
