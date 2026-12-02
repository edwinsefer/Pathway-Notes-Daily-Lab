import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'

test('Vercel applies restrictive browser security headers', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  const headers = config.headers.find((entry) => entry.source === '/(.*)')?.headers ?? []
  const values = Object.fromEntries(headers.map(({ key, value }) => [key.toLowerCase(), value]))
  const csp = values['content-security-policy'] ?? ''

  assert.match(csp, /default-src 'self'/)
  assert.match(csp, /script-src 'self'/)
  assert.doesNotMatch(csp, /unsafe-eval/)
  assert.match(csp, /connect-src 'self'/)
  assert.match(csp, /object-src 'none'/)
  assert.match(csp, /frame-ancestors 'none'/)
  assert.equal(values['x-content-type-options'], 'nosniff')
  assert.equal(values['x-frame-options'], 'DENY')
  assert.equal(values['referrer-policy'], 'strict-origin-when-cross-origin')
  assert.match(values['permissions-policy'], /camera=\(\)/)
})
