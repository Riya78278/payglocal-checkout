import { ORDER_STATUS } from '../orders.js'

/** Map a raw PayGlocal status string onto our order status. */
export function mapGatewayStatus(raw, { successStatuses, pendingStatuses }) {
  const s = String(raw ?? '').toUpperCase()
  if (successStatuses.includes(s)) return ORDER_STATUS.PAID
  if (pendingStatuses.includes(s)) return ORDER_STATUS.PENDING
  return ORDER_STATUS.FAILED
}
