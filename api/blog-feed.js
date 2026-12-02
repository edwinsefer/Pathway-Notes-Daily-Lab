const BLOGGER_FEED_URL =
  'https://pathwaynotes.blogspot.com/feeds/posts/default?alt=json&max-results=20'

const MAX_UPSTREAM_BYTES = 1024 * 1024
const UPSTREAM_TIMEOUT_MS = 8000

async function readLimitedBody(response) {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const chunks = []
  let totalBytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > MAX_UPSTREAM_BYTES) {
        await reader.cancel()
        const error = new Error('Blogger feed response is too large')
        error.code = 'FEED_TOO_LARGE'
        throw error
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const combined = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    combined.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(combined)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.setHeader('X-Content-Type-Options', 'nosniff')

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)

  try {
    const upstream = await fetch(BLOGGER_FEED_URL, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })

    if (!upstream.ok) {
      return res.status(502).json({ error: 'Blogger feed is temporarily unavailable' })
    }

    const contentType = upstream.headers.get('content-type') ?? ''
    if (!contentType.toLowerCase().includes('application/json')) {
      return res.status(502).json({ error: 'Unexpected Blogger feed content type' })
    }

    const declaredLength = Number(upstream.headers.get('content-length') ?? 0)
    if (declaredLength > MAX_UPSTREAM_BYTES) {
      return res.status(502).json({ error: 'Blogger feed response is too large' })
    }

    const body = await readLimitedBody(upstream)

    let payload
    try {
      payload = JSON.parse(body)
    } catch {
      return res.status(502).json({ error: 'Blogger feed returned invalid JSON' })
    }

    if (!payload || typeof payload !== 'object' || !payload.feed || typeof payload.feed !== 'object') {
      return res.status(502).json({ error: 'Blogger feed response has an invalid structure' })
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    return res.status(200).send(JSON.stringify(payload))
  } catch (error) {
    if (error?.code === 'FEED_TOO_LARGE') {
      return res.status(502).json({ error: 'Blogger feed response is too large' })
    }
    const timedOut = error?.name === 'AbortError'
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'Blogger feed request timed out' : 'Blogger feed is temporarily unavailable',
    })
  } finally {
    clearTimeout(timeout)
  }
}
