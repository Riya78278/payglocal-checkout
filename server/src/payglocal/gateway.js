// Real PayGlocal gateway: start a payment, check its status, verify callbacks.
// Endpoints and status names come from server/.env so they can be matched to
// your team's docs without code changes.
import { encryptPayload, signDigest, verifyToken } from './crypto.js'
import { mapGatewayStatus } from './statusMap.js'

const TIMEOUT_MS = 15000

export function createPayGlocalGateway(cfg, { backendUrl }) {
  async function call(path, init) {
    const res = await fetch(cfg.baseUrl + path, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    const text = await res.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      data = { raw: text.slice(0, 500) }
    }
    if (!res.ok) {
      const err = new Error(`PayGlocal responded ${res.status}`)
      err.details = summarize(data)
      throw err
    }
    return data
  }

  return {
    name: 'payglocal',

    async initiatePayment(order) {
      // Payload fields: CHECK AGAINST YOUR TEAM'S DOCS. Add billingData /
      // riskData here if your merchant account requires them.
      const payload = {
        merchantTxnId: order.id,
        paymentData: {
          totalAmount: order.amount,
          txnCurrency: order.currency,
        },
        merchantCallbackURL: `${backendUrl}/api/payment/callback?orderId=${encodeURIComponent(order.id)}`,
      }

      const jwe = await encryptPayload(payload, cfg)
      const jws = await signDigest(jwe, cfg)

      const data = await call(cfg.initiatePath, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain', 'x-gl-token-external': jws },
        body: jwe,
      })

      const redirectUrl = data?.data?.redirectUrl ?? data?.redirectUrl
      const gatewayTxnId = data?.gid ?? data?.data?.gid ?? null
      if (!redirectUrl) {
        const err = new Error('PayGlocal did not return a redirect URL')
        err.details = summarize(data)
        throw err
      }
      return { gatewayTxnId, redirectUrl }
    },

    async getPaymentStatus(order) {
      if (!order.gatewayTxnId) {
        return { status: 'failed', gatewayStatus: 'NO_GATEWAY_ID', amount: null }
      }
      const path = cfg.statusPath.replace('{gid}', encodeURIComponent(order.gatewayTxnId))
      // GET requests sign a digest of the URL path instead of a body
      const jws = await signDigest(path, cfg)
      const data = await call(path, {
        method: 'GET',
        headers: { 'x-gl-token-external': jws },
      })
      const gatewayStatus = String(data?.status ?? data?.data?.status ?? '').toUpperCase()
      const amount =
        data?.data?.Amount ?? data?.data?.amount ?? data?.data?.totalAmount ?? null
      return { status: mapGatewayStatus(gatewayStatus, cfg), gatewayStatus, amount }
    },

    verifyCallbackToken(token) {
      return verifyToken(token, cfg.publicKey)
    },
  }
}

// Keep error logs useful without dumping full responses
function summarize(data) {
  if (!data || typeof data !== 'object') return data
  const { status, message, errors, gid, raw } = data
  return { status, message, errors, gid, raw }
}
