import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { compactDecrypt, compactVerify, decodeProtectedHeader } from 'jose'
import { encryptPayload, signDigest, verifyToken } from '../src/payglocal/crypto.js'

// Throwaway keys, standing in for PayGlocal's key pair and the merchant's key pair
const payglocal = generateKeyPairSync('rsa', { modulusLength: 2048 })
const merchant = generateKeyPairSync('rsa', { modulusLength: 2048 })
const cfg = {
  merchantId: 'TESTMERCHANT',
  publicKey: payglocal.publicKey,
  publicKeyId: 'pub-kid-1',
  privateKey: merchant.privateKey,
  privateKeyId: 'priv-kid-1',
}

test('payload is encrypted so only the PayGlocal private key can read it', async () => {
  const payload = { merchantTxnId: 'SC1', paymentData: { totalAmount: '10.00', txnCurrency: 'USD' } }
  const jwe = await encryptPayload(payload, cfg)

  const header = decodeProtectedHeader(jwe)
  assert.equal(header.alg, 'RSA-OAEP-256')
  assert.equal(header.enc, 'A128CBC-HS256')
  assert.equal(header.kid, 'pub-kid-1')
  assert.equal(header['issued-by'], 'TESTMERCHANT')
  assert.ok(!jwe.includes('SC1'), 'plain text must not appear in the JWE')

  const { plaintext } = await compactDecrypt(jwe, payglocal.privateKey)
  assert.deepEqual(JSON.parse(new TextDecoder().decode(plaintext)), payload)

  await assert.rejects(compactDecrypt(jwe, merchant.privateKey), 'wrong key must fail')
})

test('signature covers a SHA-256 digest of the content and verifies with the merchant public key', async () => {
  const content = 'some.jwe.body.text.here'
  const jws = await signDigest(content, cfg)

  const { payload, protectedHeader } = await compactVerify(jws, merchant.publicKey)
  const body = JSON.parse(new TextDecoder().decode(payload))
  assert.equal(body.digest, createHash('sha256').update(content).digest('base64'))
  assert.equal(body.digestAlgorithm, 'SHA-256')
  assert.equal(protectedHeader.alg, 'RS256')
  assert.equal(protectedHeader.kid, 'priv-kid-1')
  assert.equal(protectedHeader['x-gl-merchantId'], 'TESTMERCHANT')
})

test('verifyToken accepts the right key and rejects wrong keys, tampering and junk', async () => {
  const jws = await signDigest('abc', cfg)
  assert.equal((await verifyToken(jws, merchant.publicKey)).valid, true)
  assert.equal((await verifyToken(jws, payglocal.publicKey)).valid, false)

  const [h, p, s] = jws.split('.')
  const tampered = `${h}.${Buffer.from('{"digest":"x"}').toString('base64url')}.${s}`
  assert.equal((await verifyToken(tampered, merchant.publicKey)).valid, false)
  assert.equal((await verifyToken('not-a-token', merchant.publicKey)).valid, false)
  assert.equal((await verifyToken(undefined, merchant.publicKey)).valid, false)
  assert.ok(p)
})
