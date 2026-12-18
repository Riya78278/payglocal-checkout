// End-to-end flow against the mock gateway: start payment → mock checkout →
// signed callback → status check → order result.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { generateKeyPairSync } from 'node:crypto'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { CompactSign } from 'jose'
import { createApp } from '../src/app.js'
import { createOrderStore } from '../src/orders.js'
import { createMockGateway } from '../src/payglocal/mockGateway.js'

let server, base, gateway, dir
const quiet = { info() {}, warn() {}, error() {} }

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'shopcart-test-'))
  // The gateway needs the server URL, so listen first, then build the app
  let app
  server = createServer((req, res) => app(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
  gateway = createMockGateway({ backendUrl: base })
  app = createApp({
    config: { mode: 'mock', currency: 'USD', frontendUrl: 'http://front.test' },
    store: createOrderStore(path.join(dir, 'orders.json')),
    gateway,
    log: quiet,
  })
})

after(() => {
  server?.close()
  rmSync(dir, { recursive: true, force: true })
})

async function startPayment(items = [{ id: 1, quantity: 2 }]) {
  const res = await fetch(`${base}/api/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  return { status: res.status, body: await res.json() }
}

// Simulate the shopper clicking a button on the mock checkout page and
// return the signed callback form PayGlocal would auto-post.
async function completeOnGateway(redirectUrl, outcome) {
  const gid = new URL(redirectUrl).searchParams.get('gid')
  const res = await fetch(`${base}/mock-payglocal/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ gid, outcome }),
  })
  const html = await res.text()
  const action = html.match(/action="([^"]+)"/)[1].replaceAll('&amp;', '&')
  const token = html.match(/name="x-gl-token" value="([^"]+)"/)[1]
  return { action, token, gid }
}

async function postCallback(action, token) {
  const res = await fetch(action, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(token ? { 'x-gl-token': token } : {}),
  })
  return res
}

const getOrder = async (id) => (await fetch(`${base}/api/orders/${id}`)).json()

test('successful payment ends as paid and redirects to the result page', async () => {
  const { status, body } = await startPayment()
  assert.equal(status, 200)
  assert.match(body.redirectUrl, /mock-payglocal\/checkout/)
  assert.equal((await getOrder(body.orderId)).status, 'pending')

  const { action, token } = await completeOnGateway(body.redirectUrl, 'success')
  const cb = await postCallback(action, token)
  assert.equal(cb.status, 303)
  assert.equal(cb.headers.get('location'), `http://front.test/payment/result?orderId=${body.orderId}`)

  const order = await getOrder(body.orderId)
  assert.equal(order.status, 'paid')
  assert.equal(order.amount, '259.98')
})

test('declined and cancelled payments end as failed', async () => {
  for (const outcome of ['decline', 'cancel']) {
    const { body } = await startPayment()
    const { action, token } = await completeOnGateway(body.redirectUrl, outcome)
    await postCallback(action, token)
    assert.equal((await getOrder(body.orderId)).status, 'failed', outcome)
  }
})

test('a forged callback cannot mark an unpaid order as paid', async () => {
  const { body } = await startPayment()
  const action = `${base}/api/payment/callback?orderId=${body.orderId}`

  // No token at all
  await postCallback(action, null)
  assert.equal((await getOrder(body.orderId)).status, 'pending')

  // Token claiming success, signed with an attacker's key
  const attacker = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const fake = await new CompactSign(
    new TextEncoder().encode(JSON.stringify({ merchantTxnId: body.orderId, status: 'SENT_FOR_CAPTURE' })),
  )
    .setProtectedHeader({ alg: 'RS256' })
    .sign(attacker.privateKey)
  await postCallback(action, fake)
  assert.equal((await getOrder(body.orderId)).status, 'pending', 'status comes from the gateway, not the token')
})

test('a repeated callback does not change a finished order', async () => {
  const { body } = await startPayment()
  const { action, token, gid } = await completeOnGateway(body.redirectUrl, 'success')
  await postCallback(action, token)
  gateway._txns.get(gid).status = 'ISSUER_DECLINE' // gateway changes its mind later
  await postCallback(action, token)
  assert.equal((await getOrder(body.orderId)).status, 'paid')
})

test('an amount mismatch from the gateway is treated as failed', async () => {
  const { body } = await startPayment()
  const { action, token, gid } = await completeOnGateway(body.redirectUrl, 'success')
  gateway._txns.get(gid).amount = '0.01'
  await postCallback(action, token)
  assert.equal((await getOrder(body.orderId)).status, 'failed')
})

test('a pending order is re-checked when the result page asks (lost callback)', async () => {
  const { body } = await startPayment()
  // Shopper paid, but the callback never reached us
  gateway._txns.get(new URL(body.redirectUrl).searchParams.get('gid')).status = 'SENT_FOR_CAPTURE'
  assert.equal((await getOrder(body.orderId)).status, 'paid')
})

test('bad carts are rejected before anything is sent to the gateway', async () => {
  for (const items of [[], [{ id: 999, quantity: 1 }], [{ id: 1, quantity: 0 }]]) {
    const { status } = await startPayment(items)
    assert.equal(status, 400)
  }
  const bad = await fetch(`${base}/api/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
  assert.equal(bad.status, 400)
})

test('unknown order ids return 404', async () => {
  const res = await fetch(`${base}/api/orders/NOPE`)
  assert.equal(res.status, 404)
})
