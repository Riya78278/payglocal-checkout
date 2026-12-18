import { test } from 'node:test'
import assert from 'node:assert/strict'
import { priceCart } from '../src/catalog.js'

test('uses server prices and ignores prices sent by the browser', () => {
  const r = priceCart([{ id: 1, quantity: 2, price: 0.01 }])
  assert.equal(r.amount, '259.98')
})

test('totals several items exactly (no float drift)', () => {
  const r = priceCart([
    { id: 1, quantity: 1 }, // 129.99
    { id: 4, quantity: 1 }, // 74.99
    { id: 9, quantity: 1 }, // 1099.00
    { id: 10, quantity: 1 }, // 14.99
  ])
  assert.equal(r.amount, '1318.97')
  assert.equal(r.lines.length, 4)
})

test('merges duplicate lines for the same product', () => {
  const r = priceCart([
    { id: 10, quantity: 1 },
    { id: 10, quantity: 2 },
  ])
  assert.equal(r.lines.length, 1)
  assert.equal(r.lines[0].quantity, 3)
  assert.equal(r.amount, '44.97')
})

test('rejects empty carts, unknown products and bad quantities', () => {
  for (const bad of [[], null, [{ id: 999, quantity: 1 }], [{ id: 1, quantity: 0 }], [{ id: 1, quantity: 1.5 }], [{ id: 1, quantity: -2 }], [{ id: 1, quantity: 100 }]]) {
    assert.throws(() => priceCart(bad), (err) => err.status === 400, JSON.stringify(bad))
  }
})
