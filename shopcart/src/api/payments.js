// Calls to our own backend (server/). Vite forwards /api to it in development.

async function request(url, options) {
  let res
  try {
    res = await fetch(url, options)
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (data.error) throw new Error(data.error)
    throw new Error(
      res.status >= 500
        ? 'The payment service is unavailable right now. Please try again in a moment.'
        : `Request failed (${res.status})`,
    )
  }
  return data
}

/** Start a payment. Sends only product ids + quantities; the server sets prices. */
export function startPayment(items) {
  return request('/api/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items.map(({ id, quantity }) => ({ id, quantity })),
    }),
  })
}

export function getOrder(orderId) {
  return request(`/api/orders/${encodeURIComponent(orderId)}`)
}
