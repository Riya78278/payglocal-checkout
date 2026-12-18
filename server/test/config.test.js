import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadConfig } from '../src/config.js'

test('mock mode works with no PayGlocal settings', () => {
  const c = loadConfig({ PAYMENT_MODE: 'mock' })
  assert.equal(c.mode, 'mock')
  assert.equal(c.payglocal, null)
})

test('payglocal mode refuses placeholder values', () => {
  assert.throws(
    () => loadConfig({ PAYMENT_MODE: 'payglocal', MERCHANT_ID: 'PASTE_YOUR_MERCHANT_ID' }),
    /MERCHANT_ID/,
  )
})

test('payglocal mode explains a missing key file', () => {
  assert.throws(
    () =>
      loadConfig({
        PAYMENT_MODE: 'payglocal',
        MERCHANT_ID: 'M1',
        MERCHANT_PRIVATE_KEY_ID: 'k1',
        PAYGLOCAL_PUBLIC_KEY_ID: 'k2',
        MERCHANT_PRIVATE_KEY_PATH: 'keys/does-not-exist.pem',
      }),
    /Cannot read private key file/,
  )
})

test('mock mode is refused in production', () => {
  assert.throws(() => loadConfig({ PAYMENT_MODE: 'mock', NODE_ENV: 'production' }), /not allowed/)
})
