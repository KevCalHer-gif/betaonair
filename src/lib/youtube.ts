export interface PlaylistVideo {
  id: string
  title: string
  publishedAt: string
  thumbnail: string
}

const CACHE_TTL_MS = 60 * 60 * 1000
const MAX_PAGES = 10
const cache = new Map<string, { expires: number; videos: PlaylistVideo[] }>()
const inflight = new Map<string, Promise<PlaylistVideo[]>>()

interface Thumbnails {
  maxres?: { url?: string }
  high?: { url?: string }
  medium?: { url?: string }
}

interface PlaylistItem {
  snippet?: {
    title?: string
    publishedAt?: string
    resourceId?: { videoId?: string }
    thumbnails?: Thumbnails
  }
}

interface PlaylistItemsResponse {
  items?: PlaylistItem[]
  nextPageToken?: string
}

function pickThumbnail(item: PlaylistItem, videoId: string): string {
  const t = item.snippet?.thumbnails
  const url = t?.maxres?.url || t?.high?.url || t?.medium?.url
  return url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

async function fetchPage(playlistId: string, pageToken?: string): Promise<PlaylistItemsResponse> {
  const params = new URLSearchParams({
    part: 'snippet',
    maxResults: '50',
    playlistId,
  })
  if (pageToken) params.set('pageToken', pageToken)
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
    {
      headers: { 'X-Goog-Api-Key': process.env.YOUTUBE_API_KEY || '' },
      cache: 'no-store',
    },
  )
  if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
  return (await res.json()) as PlaylistItemsResponse
}

export async function getPlaylistVideos(playlistId: string): Promise<PlaylistVideo[]> {
  if (!playlistId) return []

  const cached = cache.get(playlistId)
  if (cached && cached.expires > Date.now()) return cached.videos
  if (cached) cache.delete(playlistId)

  const existing = inflight.get(playlistId)
  if (existing) return existing

  const promise = (async () => {
    try {
      const videos: PlaylistVideo[] = []
      let pageToken: string | undefined
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const data = await fetchPage(playlistId, pageToken)
        for (const item of data.items || []) {
          const videoId = item.snippet?.resourceId?.videoId
          const title = item.snippet?.title
          if (!videoId) continue
          if (title === 'Private video' || title === 'Deleted video') continue
          videos.push({
            id: videoId,
            title: title || videoId,
            publishedAt: item.snippet?.publishedAt || '',
            thumbnail: pickThumbnail(item, videoId),
          })
        }
        if (!data.nextPageToken) break
        pageToken = data.nextPageToken
      }
      cache.set(playlistId, { expires: Date.now() + CACHE_TTL_MS, videos })
      return videos
    } catch (error) {
      console.error('Error fetching playlist videos:', error)
      return []
    } finally {
      inflight.delete(playlistId)
    }
  })()

  inflight.set(playlistId, promise)
  return promise
}

export type LiveStatus =
  | { status: 'live'; videoId: string; title: string; thumbnail: string }
  | {
      status: 'upcoming'
      videoId: string
      title: string
      thumbnail: string
      scheduledStartTime?: string
    }
  | { status: 'offline' }

const CHANNEL_HANDLE = 'Betaonair'
const LIVE_CACHE_TTL_MS = 60 * 1000
const CHANNEL_CACHE_TTL_MS = 24 * 60 * 60 * 1000

interface ChannelInfo {
  uploadsPlaylistId: string
}

let channelInfoCache: { expires: number; info: ChannelInfo } | null = null
let channelInfoInflight: Promise<ChannelInfo | null> | undefined

const liveStatusCache = new Map<string, { expires: number; status: LiveStatus }>()
const liveStatusInflight = new Map<string, Promise<LiveStatus>>()

const apiKey = () => process.env.YOUTUBE_API_KEY || ''

function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  return fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey() },
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  })
}

async function resolveUploadsPlaylistId(): Promise<string | null> {
  if (!apiKey()) return null
  if (channelInfoCache && channelInfoCache.expires > Date.now()) {
    return channelInfoCache.info.uploadsPlaylistId
  }
  if (!channelInfoInflight) {
    channelInfoInflight = (async () => {
      try {
        const params = new URLSearchParams({
          part: 'contentDetails',
          forHandle: CHANNEL_HANDLE,
        })
        const res = await fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/channels?${params.toString()}`,
        )
        if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
        const data = await res.json()
        const uploads = data?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads as
          | string
          | undefined
        if (!uploads) throw new Error('Uploads playlist not found')
        const info: ChannelInfo = { uploadsPlaylistId: uploads }
        channelInfoCache = { expires: Date.now() + CHANNEL_CACHE_TTL_MS, info }
        return info
      } catch (error) {
        console.error('Error resolving YouTube channel:', error)
        return null
      } finally {
        channelInfoInflight = undefined
      }
    })()
  }
  const info = await channelInfoInflight
  return info ? info.uploadsPlaylistId : null
}

async function detectLiveStatus(uploadsPlaylistId: string): Promise<LiveStatus> {
  const itemsParams = new URLSearchParams({
    part: 'snippet',
    playlistId: uploadsPlaylistId,
    maxResults: '5',
  })
  const itemsRes = await fetchWithTimeout(
    `https://www.googleapis.com/youtube/v3/playlistItems?${itemsParams.toString()}`,
  )
  if (!itemsRes.ok) throw new Error(`YouTube API error ${itemsRes.status}`)
  const itemsData = await itemsRes.json()
  const videoIds = (itemsData?.items || [])
    .map((item: PlaylistItem) => item.snippet?.resourceId?.videoId)
    .filter((id?: string): id is string => Boolean(id))

  if (videoIds.length === 0) return { status: 'offline' }

  const videosParams = new URLSearchParams({
    part: 'snippet,liveStreamingDetails',
    id: videoIds.join(','),
  })
  const videosRes = await fetchWithTimeout(
    `https://www.googleapis.com/youtube/v3/videos?${videosParams.toString()}`,
  )
  if (!videosRes.ok) throw new Error(`YouTube API error ${videosRes.status}`)
  const videosData = await videosRes.json()

  let upcoming: LiveStatus | null = null
  for (const video of videosData?.items || []) {
    const broadcast = video?.snippet?.liveBroadcastContent
    if (broadcast !== 'live' && broadcast !== 'upcoming') continue
    const videoId = video?.id as string
    const title = (video?.snippet?.title as string) || videoId
    const thumbnail =
      video?.snippet?.thumbnails?.high?.url || video?.snippet?.thumbnails?.medium?.url || ''
    if (broadcast === 'live') {
      return { status: 'live', videoId, title, thumbnail }
    }
    if (!upcoming) {
      const scheduledStartTime = video?.liveStreamingDetails?.scheduledStartTime as
        | string
        | undefined
      upcoming = {
        status: 'upcoming',
        videoId,
        title,
        thumbnail,
        ...(scheduledStartTime ? { scheduledStartTime } : {}),
      }
    }
  }
  return upcoming || { status: 'offline' }
}

export async function getActiveLiveStream(): Promise<LiveStatus> {
  if (!apiKey()) return { status: 'offline' }

  const cached = liveStatusCache.get(CHANNEL_HANDLE)
  if (cached && cached.expires > Date.now()) return cached.status

  if (!liveStatusInflight.has(CHANNEL_HANDLE)) {
    const promise = (async () => {
      try {
        const uploads = await resolveUploadsPlaylistId()
        if (!uploads) return { status: 'offline' } as LiveStatus
        const status = await detectLiveStatus(uploads)
        liveStatusCache.set(CHANNEL_HANDLE, {
          expires: Date.now() + LIVE_CACHE_TTL_MS,
          status,
        })
        return status
      } catch (error) {
        console.error('Error fetching live status:', error)
        return { status: 'offline' } as LiveStatus
      } finally {
        liveStatusInflight.delete(CHANNEL_HANDLE)
      }
    })()
    liveStatusInflight.set(CHANNEL_HANDLE, promise)
  }

  return liveStatusInflight.get(CHANNEL_HANDLE) as Promise<LiveStatus>
}

export interface ChannelShort {
  id: string
  title: string
  thumbnail: string
}

const LATEST_CACHE_TTL_MS = 60 * 60 * 1000
const SHORTS_CACHE_TTL_MS = 60 * 60 * 1000

let latestVideoCache: { expires: number; video: PlaylistVideo | null } | null = null
let latestVideoInflight: Promise<PlaylistVideo | null> | null = null

/** Último video publicado en el canal (playlist de uploads), con caché. */
export async function getLatestVideo(): Promise<PlaylistVideo | null> {
  if (!apiKey()) return null
  if (latestVideoCache && latestVideoCache.expires > Date.now()) {
    return latestVideoCache.video
  }
  if (latestVideoInflight) return latestVideoInflight

  latestVideoInflight = (async () => {
    try {
      const uploads = await resolveUploadsPlaylistId()
      if (!uploads) return null
      const params = new URLSearchParams({
        part: 'snippet',
        maxResults: '10',
        playlistId: uploads,
      })
      const res = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
        8000,
      )
      if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
      const data = (await res.json()) as PlaylistItemsResponse
      for (const item of data.items || []) {
        const videoId = item.snippet?.resourceId?.videoId
        const title = item.snippet?.title
        if (!videoId) continue
        if (title === 'Private video' || title === 'Deleted video') continue
        const video: PlaylistVideo = {
          id: videoId,
          title: title || videoId,
          publishedAt: item.snippet?.publishedAt || '',
          thumbnail: pickThumbnail(item, videoId),
        }
        latestVideoCache = { expires: Date.now() + LATEST_CACHE_TTL_MS, video }
        return video
      }
      latestVideoCache = { expires: Date.now() + LATEST_CACHE_TTL_MS, video: null }
      return null
    } catch (error) {
      console.error('Error fetching latest video:', error)
      return null
    } finally {
      latestVideoInflight = null
    }
  })()

  return latestVideoInflight
}

let shortsCache: { expires: number; shorts: ChannelShort[] } | null = null
let shortsInflight: Promise<ChannelShort[]> | null = null

function parseIsoDuration(duration?: string): number {
  if (!duration) return Infinity
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration)
  if (!match) return Infinity
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
}

/** Shorts recientes del canal (videos verticales cortos del feed de uploads). */
export async function getChannelShorts(limit = 8): Promise<ChannelShort[]> {
  if (!apiKey()) return []
  if (shortsCache && shortsCache.expires > Date.now()) return shortsCache.shorts
  if (shortsInflight) return shortsInflight

  shortsInflight = (async () => {
    try {
      const uploads = await resolveUploadsPlaylistId()
      if (!uploads) return []
      const items: PlaylistItem[] = []
      let pageToken: string | undefined
      for (let page = 0; page < 4 && items.length < 50; page += 1) {
        const params = new URLSearchParams({
          part: 'snippet',
          maxResults: '50',
          playlistId: uploads,
        })
        if (pageToken) params.set('pageToken', pageToken)
        const res = await fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
          8000,
        )
        if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
        const data = (await res.json()) as PlaylistItemsResponse
        items.push(...(data.items || []))
        if (!data.nextPageToken) break
        pageToken = data.nextPageToken
      }

      const videoIds = items
        .map((item) => item.snippet?.resourceId?.videoId)
        .filter((id?: string): id is string => Boolean(id))
        .slice(0, 50)
      if (videoIds.length === 0) return []

      const params = new URLSearchParams({
        part: 'snippet,contentDetails',
        id: videoIds.join(','),
      })
      const res = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/videos?${params.toString()}`,
        8000,
      )
      if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
      const data = await res.json()

      const shorts: ChannelShort[] = []
      for (const video of data?.items || []) {
        const duration = parseIsoDuration(video?.contentDetails?.duration)
        const broadcast = video?.snippet?.liveBroadcastContent
        if (duration < 1 || duration > 180) continue
        if (broadcast === 'live' || broadcast === 'upcoming') continue
        const videoId = video?.id as string
        const title = (video?.snippet?.title as string) || videoId
        if (title === 'Private video' || title === 'Deleted video') continue
        shorts.push({
          id: videoId,
          title,
          thumbnail:
            video?.snippet?.thumbnails?.high?.url ||
            video?.snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        })
        if (shorts.length >= limit) break
      }
      shortsCache = { expires: Date.now() + SHORTS_CACHE_TTL_MS, shorts }
      return shorts
    } catch (error) {
      console.error('Error fetching channel shorts:', error)
      return []
    } finally {
      shortsInflight = null
    }
  })()

  return shortsInflight
}

let recentVideosCache: { expires: number; videos: PlaylistVideo[] } | null = null
let recentVideosInflight: Promise<PlaylistVideo[]> | null = null

/** Videos más recientes del canal (playlist de uploads), con caché de 1 hora. */
export async function getRecentVideos(limit = 4): Promise<PlaylistVideo[]> {
  if (!apiKey()) return []
  if (recentVideosCache && recentVideosCache.expires > Date.now()) {
    return recentVideosCache.videos.slice(0, limit)
  }
  if (recentVideosInflight) return (await recentVideosInflight).slice(0, limit)

  recentVideosInflight = (async () => {
    try {
      const uploads = await resolveUploadsPlaylistId()
      if (!uploads) return []
      const params = new URLSearchParams({
        part: 'snippet',
        maxResults: '12',
        playlistId: uploads,
      })
      const res = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
        8000,
      )
      if (!res.ok) throw new Error(`YouTube API error ${res.status}`)
      const data = (await res.json()) as PlaylistItemsResponse
      const videos: PlaylistVideo[] = []
      for (const item of data.items || []) {
        const videoId = item.snippet?.resourceId?.videoId
        const title = item.snippet?.title
        if (!videoId) continue
        if (title === 'Private video' || title === 'Deleted video') continue
        videos.push({
          id: videoId,
          title: title || videoId,
          publishedAt: item.snippet?.publishedAt || '',
          thumbnail: pickThumbnail(item, videoId),
        })
      }
      recentVideosCache = { expires: Date.now() + LATEST_CACHE_TTL_MS, videos }
      return videos
    } catch (error) {
      console.error('Error fetching recent videos:', error)
      return []
    } finally {
      recentVideosInflight = null
    }
  })()

  return (await recentVideosInflight).slice(0, limit)
}
