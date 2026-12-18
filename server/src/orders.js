// Tiny JSON-file order store. Fine for development; swap for a database later.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'

export const ORDER_STATUS = {
  CREATED: 'created', // order saved, payment not started yet
  PENDING: 'pending', // shopper sent to PayGlocal, waiting for result
  PAID: 'paid',
  FAILED: 'failed',
}

export function createOrderStore(file) {
  mkdirSync(path.dirname(file), { recursive: true })

  const read = () => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'))
    } catch {
      return {}
    }
  }

  const write = (all) => {
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(all, null, 2))
    renameSync(tmp, file) // atomic replace, so a crash never leaves half a file
  }

  return {
    create({ lines, amount, currency }) {
      const all = read()
      // Merchant transaction id: letters + digits only, unique per payment attempt
      const id = `SC${Date.now()}${randomBytes(4).toString('hex').toUpperCase()}`
      const now = new Date().toISOString()
      all[id] = {
        id,
        lines,
        amount,
        currency,
        status: ORDER_STATUS.CREATED,
        gatewayTxnId: null,
        gatewayStatus: null,
        createdAt: now,
        updatedAt: now,
        history: [{ at: now, status: ORDER_STATUS.CREATED }],
      }
      write(all)
      return all[id]
    },

    get(id) {
      return read()[id] ?? null
    },

    update(id, changes, note) {
      const all = read()
      const order = all[id]
      if (!order) return null
      const now = new Date().toISOString()
      Object.assign(order, changes, { updatedAt: now })
      order.history.push({ at: now, status: order.status, ...(note ? { note } : {}) })
      write(all)
      return order
    },
  }
}
