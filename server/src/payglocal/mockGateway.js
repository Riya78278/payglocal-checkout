// DEVELOPMENT ONLY: a fake PayGlocal that runs inside this server.
// It lets you click through the whole payment flow before you have real keys.
// It is refused when NODE_ENV=production (see config.js).
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { CompactSign } from 'jose'
import express from 'express'
import { verifyToken } from './crypto.js'
import { mapGatewayStatus } from './statusMap.js'

const STATUS_FOR_OUTCOME = {
  success: 'SENT_FOR_CAPTURE',
  decline: 'ISSUER_DECLINE',
  cancel: 'ABANDONED',
}
const STATUS_LISTS = {
  successStatuses: ['SENT_FOR_CAPTURE', 'CAPTURED'],
  pendingStatuses: ['INPROGRESS', 'PENDING'],
}

export function createMockGateway({ backendUrl }) {
  // Stands in for PayGlocal's own signing key
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const txns = new Map()

  const router = express.Router()
  router.use(express.urlencoded({ extended: false }))

  router.get('/checkout', (req, res) => {
    const txn = txns.get(String(req.query.gid))
    if (!txn) return res.status(404).send('Unknown mock transaction')
    res.type('html').send(checkoutPage(txn))
  })

  router.post('/complete', async (req, res) => {
    const txn = txns.get(String(req.body.gid))
    const outcome = String(req.body.outcome)
    if (!txn || !STATUS_FOR_OUTCOME[outcome]) return res.status(400).send('Bad request')
    if (txn.status === 'INPROGRESS') txn.status = STATUS_FOR_OUTCOME[outcome]

    // Like PayGlocal: send the browser back to the merchant with a signed token
    const token = await new CompactSign(
      new TextEncoder().encode(
        JSON.stringify({ gid: txn.gid, merchantTxnId: txn.orderId, status: txn.status }),
      ),
    )
      .setProtectedHeader({ alg: 'RS256', kid: 'mock-payglocal' })
      .sign(privateKey)

    res.type('html').send(autoPostPage(txn.callbackUrl, { 'x-gl-token': token }))
  })

  return {
    name: 'mock',
    router,

    async initiatePayment(order) {
      const gid = `MOCK${randomBytes(6).toString('hex').toUpperCase()}`
      txns.set(gid, {
        gid,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        status: 'INPROGRESS',
        callbackUrl: `${backendUrl}/api/payment/callback?orderId=${encodeURIComponent(order.id)}`,
      })
      return { gatewayTxnId: gid, redirectUrl: `${backendUrl}/mock-payglocal/checkout?gid=${gid}` }
    },

    async getPaymentStatus(order) {
      const txn = txns.get(order.gatewayTxnId)
      if (!txn) return { status: 'failed', gatewayStatus: 'NOT_FOUND', amount: null }
      return {
        status: mapGatewayStatus(txn.status, STATUS_LISTS),
        gatewayStatus: txn.status,
        amount: txn.amount,
      }
    },

    verifyCallbackToken(token) {
      return verifyToken(token, publicKey)
    },

    // test helper
    _txns: txns,
  }
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function checkoutPage(txn) {
  const btn = (outcome, label, color) =>
    `<button name="outcome" value="${outcome}" style="background:${color}">${label}</button>`
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mock PayGlocal checkout</title>
<style>body{font-family:system-ui,sans-serif;background:#f1f5f9;display:grid;place-items:center;min-height:100vh;margin:0}
.box{background:#fff;padding:28px;border-radius:12px;box-shadow:0 4px 20px #0001;width:min(380px,90vw)}
.warn{background:#fef3c7;color:#92400e;padding:8px 10px;border-radius:6px;font-size:13px}
.amt{font-size:28px;font-weight:700;margin:16px 0}
button{display:block;width:100%;padding:12px;margin-top:10px;border:0;border-radius:8px;color:#fff;font-size:15px;font-weight:600;cursor:pointer}</style></head>
<body><form class="box" method="post" action="/mock-payglocal/complete">
<div class="warn">MOCK GATEWAY, for local testing only. No real payment happens.</div>
<p>Order <b>${esc(txn.orderId)}</b></p>
<div class="amt">${esc(txn.currency)} ${esc(txn.amount)}</div>
<input type="hidden" name="gid" value="${esc(txn.gid)}">
${btn('success', 'Pay (simulate success)', '#16a34a')}
${btn('decline', 'Simulate card declined', '#dc2626')}
${btn('cancel', 'Cancel and go back', '#64748b')}
</form></body></html>`
}

function autoPostPage(url, fields) {
  const inputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
    .join('')
  return `<!doctype html><html><body><form id="f" method="post" action="${esc(url)}">${inputs}
<noscript><button>Continue</button></noscript></form>
<script>document.getElementById('f').submit()</script></body></html>`
}
