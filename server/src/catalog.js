// The server's own price list. It reads the same file the React app uses,
// so prices only need to change in one place. Prices sent by the browser are ignored.
import products from '../../shopcart/src/data/products.js'

const byId = new Map(products.map((p) => [p.id, p]))

export const MAX_QTY_PER_ITEM = 99

/**
 * Turn [{ id, quantity }] from the browser into priced order lines.
 * Throws an Error with .status = 400 for anything invalid.
 */
export function priceCart(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw badRequest('Cart is empty')
  }

  const merged = new Map()
  for (const raw of rawItems) {
    const id = Number(raw?.id)
    const quantity = Number(raw?.quantity)
    const product = byId.get(id)
    if (!product) throw badRequest(`Unknown product: ${raw?.id}`)
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw badRequest(`Invalid quantity for product ${id}`)
    }
    merged.set(id, (merged.get(id) ?? 0) + quantity)
  }

  const lines = []
  let totalCents = 0
  for (const [id, quantity] of merged) {
    if (quantity > MAX_QTY_PER_ITEM) throw badRequest(`Too many of product ${id}`)
    const product = byId.get(id)
    const unitCents = Math.round(product.price * 100)
    totalCents += unitCents * quantity
    lines.push({ id, title: product.title, unitPrice: unitCents / 100, quantity })
  }

  return { lines, totalCents, amount: (totalCents / 100).toFixed(2) }
}

function badRequest(message) {
  const err = new Error(message)
  err.status = 400
  return err
}
