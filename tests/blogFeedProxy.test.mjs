import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/blog-feed.js'

function responseRecorder() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; return this },
    status(code) { this.statusCode = code; return this },
    json(value) { this.body = value; return this },
    send(value) { this.body = value; return this },
  }
}

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })

test('rejects methods other than GET without contacting Blogger', async () => {
  globalThis.fetch = async () => { throw new Error('fetch must not run') }
  const res = responseRecorder()
  await handler({ method: 'POST' }, res)
  assert.equal(res.statusCode, 405)
  assert.equal(res.headers.Allow, 'GET')
})

test('returns Blogger JSON as data from the same-origin proxy', async () => {
  const payload = { feed: { entry: [{ title: { $t: 'Test' } }] } }
  globalThis.fetch = async () => new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=UTF-8' },
  })
  const res = responseRecorder()
  await handler({ method: 'GET' }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff')
  assert.match(res.headers['Cache-Control'], /s-maxage=300/)
  assert.deepEqual(JSON.parse(res.body), payload)
})

test('rejects an unexpected upstream content type', async () => {
  globalThis.fetch = async () => new Response('alert(1)', {
    status: 200,
    headers: { 'content-type': 'application/javascript' },
  })
  const res = responseRecorder()
  await handler({ method: 'GET' }, res)
  assert.equal(res.statusCode, 502)
})

test('rejects malformed upstream JSON and invalid feed shape', async () => {
  for (const body of ['not json', JSON.stringify({ unexpected: true })]) {
    globalThis.fetch = async () => new Response(body, {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
    const res = responseRecorder()
    await handler({ method: 'GET' }, res)
    assert.equal(res.statusCode, 502)
  }
})

test('rejects oversized upstream feed', async () => {
  globalThis.fetch = async () => new Response(' '.repeat(1024 * 1024 + 1), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  const res = responseRecorder()
  await handler({ method: 'GET' }, res)
  assert.equal(res.statusCode, 502)
})

test('enforces the response size limit while streaming when content-length is absent', async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(1024 * 1024))
      controller.enqueue(new Uint8Array(1))
      controller.close()
    },
  })
  globalThis.fetch = async () => new Response(stream, {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  const res = responseRecorder()
  await handler({ method: 'GET' }, res)
  assert.equal(res.statusCode, 502)
  assert.equal(res.body.error, 'Blogger feed response is too large')
})
