import { readFileSync } from 'node:fs'
import { createPrivateKey, createPublicKey } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const list = (value, fallback) =>
  (value ?? fallback)
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)

const isPlaceholder = (value) => !value || value.startsWith('PASTE_')

export function loadConfig(env = process.env) {
  const mode = (env.PAYMENT_MODE || 'mock').toLowerCase()
  if (!['mock', 'payglocal'].includes(mode)) {
    throw new Error(`PAYMENT_MODE must be "mock" or "payglocal", got "${mode}"`)
  }
  if (mode === 'mock' && env.NODE_ENV === 'production') {
    throw new Error('PAYMENT_MODE=mock is not allowed when NODE_ENV=production')
  }

  const port = Number(env.PORT || 3001)
  const config = {
    mode,
    port,
    backendUrl: (env.BACKEND_PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, ''),
    frontendUrl: (env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, ''),
    currency: env.CURRENCY || 'USD',
    dataFile: path.resolve(SERVER_ROOT, env.ORDERS_FILE || 'data/orders.json'),
    payglocal: null,
  }

  if (mode === 'payglocal') {
    const missing = [
      'MERCHANT_ID',
      'MERCHANT_PRIVATE_KEY_ID',
      'PAYGLOCAL_PUBLIC_KEY_ID',
    ].filter((name) => isPlaceholder(env[name]))
    if (missing.length) {
      throw new Error(
        `PAYMENT_MODE=payglocal but these are not filled in server/.env: ${missing.join(', ')}`,
      )
    }

    config.payglocal = {
      merchantId: env.MERCHANT_ID,
      privateKeyId: env.MERCHANT_PRIVATE_KEY_ID,
      publicKeyId: env.PAYGLOCAL_PUBLIC_KEY_ID,
      privateKey: readKey(env.MERCHANT_PRIVATE_KEY_PATH || 'keys/merchant_private.pem', 'private'),
      publicKey: readKey(env.PAYGLOCAL_PUBLIC_KEY_PATH || 'keys/payglocal_public.pem', 'public'),
      baseUrl: (env.PAYGLOCAL_BASE_URL || 'https://api.uat.payglocal.in').replace(/\/$/, ''),
      initiatePath: env.PAYGLOCAL_INITIATE_PATH || '/gl/v1/payments/initiate/paycollect',
      statusPath: env.PAYGLOCAL_STATUS_PATH || '/gl/v1/payments/{gid}/status',
      successStatuses: list(env.PAYGLOCAL_SUCCESS_STATUSES, 'SENT_FOR_CAPTURE,CAPTURED'),
      pendingStatuses: list(env.PAYGLOCAL_PENDING_STATUSES, 'INPROGRESS,PENDING'),
    }
  }

  return config
}

function readKey(relativePath, type) {
  const file = path.resolve(SERVER_ROOT, relativePath)
  let pem
  try {
    pem = readFileSync(file, 'utf8')
  } catch {
    throw new Error(`Cannot read ${type} key file at server/${relativePath}. Put the .pem file there.`)
  }
  try {
    return type === 'private' ? createPrivateKey(pem) : createPublicKey(pem)
  } catch {
    throw new Error(`server/${relativePath} is not a valid PEM ${type} key.`)
  }
}
