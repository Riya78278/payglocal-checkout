import express from 'express'
import { priceCart } from './catalog.js'
import { ORDER_STATUS } from './orders.js'

/**
 * Build the Express app. `gateway` is either the real PayGlocal gateway or
 * the mock one; both have the same methods.
 */
export function createApp({ config, store, gateway, log = console }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '20kb' }))

  if (gateway.router) app.use('/mock-payglocal', gateway.router)

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, paymentMode: config.mode })
  })

  // 1. Start a payment ------------------------------------------------------
  app.post('/api/pay', async (req, res) => {
    let pricing
    try {
      // Only product ids + quantities are trusted from the browser
      pricing = priceCart(req.body?.items)
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message })
    }

    const order = store.create({
      lines: pricing.lines,
      amount: pricing.amount,
      currency: config.currency,
    })

    try {
      const { gatewayTxnId, redirectUrl } = await gateway.initiatePayment(order)
      store.update(order.id, { status: ORDER_STATUS.PENDING, gatewayTxnId }, 'sent to gateway')
      log.info(`[pay] order ${order.id} amount ${order.amount} → gateway txn ${gatewayTxnId}`)
      res.json({ orderId: order.id, redirectUrl })
    } catch (err) {
      store.update(order.id, { status: ORDER_STATUS.FAILED }, `initiate failed: ${err.message}`)
      log.error(`[pay] order ${order.id} could not start payment: ${err.message}`, err.details ?? '')
      res.status(502).json({ error: 'Payment could not be started. Please try again.' })
    }
  })

  // 2. PayGlocal sends the shopper back here --------------------------------
  // Accepts POST (form) or GET. The final answer always comes from the
  // gateway's status API, never from the browser alone.
  const handleCallback = async (req, res) => {
    const token = req.body?.['x-gl-token'] ?? req.get('x-gl-token') ?? req.query['x-gl-token']
    const verified = token ? await gateway.verifyCallbackToken(token) : { valid: false, reason: 'no token' }

    let orderId = typeof req.query.orderId === 'string' ? req.query.orderId : null
    if (verified.valid) {
      const tokenOrderId = verified.payload?.merchantTxnId ?? verified.payload?.merchantUniqueId
      if (orderId && tokenOrderId && tokenOrderId !== orderId) {
        log.warn(`[callback] token order ${tokenOrderId} does not match URL order ${orderId}`)
        return redirectToResult(res, orderId)
      }
      orderId ??= tokenOrderId
    } else {
      log.warn(`[callback] token not verified (${verified.reason}); relying on status API`)
    }

    const order = orderId ? store.get(orderId) : null
    if (!order) {
      log.warn(`[callback] unknown order ${orderId}`)
      return res.redirect(303, `${config.frontendUrl}/payment/result`)
    }

    await refreshOrderStatus(order, 'callback')
    redirectToResult(res, order.id)
  }
  app.post('/api/payment/callback', express.urlencoded({ extended: false, limit: '20kb' }), handleCallback)
  app.get('/api/payment/callback', handleCallback)

  // 3. The React result page asks for the order's status --------------------
  app.get('/api/orders/:id', async (req, res) => {
    let order = store.get(req.params.id)
    if (!order) return res.status(404).json({ error: 'Order not found' })

    // If the callback never arrived (tab closed, network issue), check now
    if (order.status === ORDER_STATUS.PENDING) {
      order = (await refreshOrderStatus(order, 'status poll')) ?? order
    }

    res.json({
      id: order.id,
      status: order.status,
      amount: order.amount,
      currency: order.currency,
      itemCount: order.lines.reduce((n, l) => n + l.quantity, 0),
      createdAt: order.createdAt,
    })
  })

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' })
    log.error('[server] unexpected error', err)
    res.status(500).json({ error: 'Something went wrong' })
  })

  async function refreshOrderStatus(order, source) {
    // Final states never change again (makes repeated callbacks harmless)
    if (order.status === ORDER_STATUS.PAID || order.status === ORDER_STATUS.FAILED) return order

    let result
    try {
      result = await gateway.getPaymentStatus(order)
    } catch (err) {
      log.error(`[${source}] status check failed for ${order.id}: ${err.message}`, err.details ?? '')
      return order // stay pending; the result page can retry
    }

    let status = result.status
    let note = `${source}: gateway status ${result.gatewayStatus}`
    if (status === ORDER_STATUS.PAID && result.amount != null) {
      if (Number(result.amount).toFixed(2) !== order.amount) {
        status = ORDER_STATUS.FAILED
        note = `${source}: AMOUNT MISMATCH gateway ${result.amount} vs order ${order.amount}`
        log.error(`[${source}] ${order.id} ${note}`)
      }
    }

    if (status === order.status) return order
    log.info(`[${source}] order ${order.id} → ${status} (${result.gatewayStatus})`)
    return store.update(order.id, { status, gatewayStatus: result.gatewayStatus }, note)
  }

  function redirectToResult(res, orderId) {
    res.redirect(303, `${config.frontendUrl}/payment/result?orderId=${encodeURIComponent(orderId)}`)
  }

  return app
}
