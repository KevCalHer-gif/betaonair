import config from '@payload-config'
import { getPayload } from 'payload'
import { buildSummary, type AnalyticsSummary, type Row } from './analytics-core'

export type { AnalyticsSummary } from './analytics-core'

const DAY_MS = 86_400_000

/** Lee los pageviews de los últimos 2×N días (período actual + anterior) y calcula las métricas. */
export async function getAnalyticsSummary(days: number, now = Date.now()): Promise<AnalyticsSummary> {
  const payload = await getPayload({ config })
  const since = new Date(now - days * 2 * DAY_MS).toISOString()
  const { docs } = await payload.find({
    collection: 'pageviews',
    where: { timestamp: { greater_than: since } },
    select: {
      path: true, sessionId: true, device: true, referrer: true, duration: true,
      contentType: true, contentSlug: true, contentTitle: true, timestamp: true,
    },
    limit: 50000,
    pagination: false,
    depth: 0,
  })
  return buildSummary(docs as unknown as Row[], days, now)
}
