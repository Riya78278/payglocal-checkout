// Runs the REAL PayGlocal client against a fake PayGlocal HTTP server and checks
// exactly what it sends: headers, encrypted body, signature over the digest.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { createServer } from 'node:http'
import { compactDecrypt, compactVerify } from 'jose'
import { createPayGlocalGateway } from '../src/payglocal/gateway.js'

const payglocalKeys = generateKeyPairSync('rsa', { modulusLength: 2048 })
const merchantKeys = generateKeyPairSync('rsa', { modulusLength: 2048 })
let fake, gateway
const seen = []
let nextStatus = { status: 'SENT_FOR_CAPTURE', data: { Amount: '259.98' } }

before(async () => {
  fake = createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    seen.push({ method: req.method, url: req.url, headers: req.headers, body })
    res.setHeader('Content-Type', 'application/json')
    if (req.url === '/gl/v1/payments/initiate/paycollect') {
      res.end(JSON.stringify({ gid: 'GID123', status: 'CREATED', data: { redirectUrl: 'https://pay.example/xyz' } }))
    } else if (req.url === '/gl/v1/payments/GID123/status') {
      res.end(JSON.stringify(nextStatus))
    } else if (req.url === '/gl/v1/payments/BAD/status') {
      res.statusCode = 401
      res.end(JSON.stringify({ status: 'REQUEST_ERROR', message: 'Invalid signature' }))
    } else {
      res.statusCode = 404
      res.end('{}')
    }
  })
  await new Promise((r) => fake.listen(0, '127.0.0.1', r))
  gateway = createPayGlocalGateway(
    {
      merchantId: 'M123',
      privateKey: merchantKeys.privateKey,
      privateKeyId: 'priv-kid',
      publicKey: payglocalKeys.publicKey,
      publicKeyId: 'pub-kid',
      baseUrl: `http://127.0.0.1:${fake.address().port}`,
      initiatePath: '/gl/v1/payments/initiate/paycollect',
      statusPath: '/gl/v1/payments/{gid}/status',
      successStatuses: ['SENT_FOR_CAPTURE', 'CAPTURED'],
      pendingStatuses: ['INPROGRESS', 'PENDING'],
    },
    { backendUrl: 'https://shop.example' },
  )
})

after(() => fake.close())

test('initiate sends an encrypted body signed over its digest, and returns the redirect URL', async () => {
  const order = { id: 'SC1', amount: '259.98', currency: 'USD' }
  const result = await gateway.initiatePayment(order)
  assert.deepEqual(result, { gatewayTxnId: 'GID123', redirectUrl: 'https://pay.example/xyz' })

  const req = seen.at(-1)
  assert.equal(req.method, 'POST')
  assert.equal(req.headers['content-type'], 'text/plain')

  // PayGlocal (holding its private key) can decrypt the body
  const { plaintext } = await compactDecrypt(req.body, payglocalKeys.privateKey)
  const payload = JSON.parse(new TextDecoder().decode(plaintext))
  assert.equal(payload.merchantTxnId, 'SC1')
  assert.equal(payload.paymentData.totalAmount, '259.98')
  assert.equal(payload.paymentData.txnCurrency, 'USD')
  assert.equal(payload.merchantCallbackURL, 'https://shop.example/api/payment/callback?orderId=SC1')

  // The signature verifies with the merchant's public key and matches the body digest
  const { payload: sigBody } = await compactVerify(req.headers['x-gl-token-external'], merchantKeys.publicKey)
  const { digest } = JSON.parse(new TextDecoder().decode(sigBody))
  assert.equal(digest, createHash('sha256').update(req.body).digest('base64'))
})

test('status check signs the URL path and maps PayGlocal statuses', async () => {
  const order = { id: 'SC1', amount: '259.98', gatewayTxnId: 'GID123' }

  let r = await gateway.getPaymentStatus(order)
  assert.equal(r.status, 'paid')
  assert.equal(r.amount, '259.98')
  const req = seen.at(-1)
  const { payload } = await compactVerify(req.headers['x-gl-token-external'], merchantKeys.publicKey)
  assert.equal(
    JSON.parse(new TextDecoder().decode(payload)).digest,
    createHash('sha256').update('/gl/v1/payments/GID123/status').digest('base64'),
  )

  nextStatus = { status: 'INPROGRESS' }
  r = await gateway.getPaymentStatus(order)
  assert.equal(r.status, 'pending')

  nextStatus = { status: 'ISSUER_DECLINE' }
  r = await gateway.getPaymentStatus(order)
  assert.equal(r.status, 'failed')
})

test('PayGlocal errors become clear exceptions without leaking keys', async () => {
  await assert.rejects(
    gateway.getPaymentStatus({ id: 'SC2', gatewayTxnId: 'BAD' }),
    (err) => err.message === 'PayGlocal responded 401' && err.details.message === 'Invalid signature',
  )
})
