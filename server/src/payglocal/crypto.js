// PayGlocal request security:
//   1. The JSON payload is ENCRYPTED with PayGlocal's public key (JWE),
//      so only PayGlocal can read it.
//   2. A SHA-256 digest of that encrypted text is SIGNED with the merchant's
//      private key (JWS), which proves the request came from this merchant.
// Header names and fields follow PayGlocal's JWE/JWS scheme. If your team's
// docs differ, this is the only file that needs changing.
import { createHash } from 'node:crypto'
import { CompactEncrypt, CompactSign, compactVerify, decodeProtectedHeader } from 'jose'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const JWE_ALG = 'RSA-OAEP-256'
const JWE_ENC = 'A128CBC-HS256'
const JWS_ALG = 'RS256'
const TOKEN_TTL_MS = 300000 // how long PayGlocal should accept the token

/** Encrypt a JSON payload for PayGlocal. Returns a compact JWE string. */
export async function encryptPayload(payload, { merchantId, publicKey, publicKeyId }) {
  return new CompactEncrypt(encoder.encode(JSON.stringify(payload)))
    .setProtectedHeader({
      alg: JWE_ALG,
      enc: JWE_ENC,
      kid: publicKeyId,
      'issued-by': merchantId,
      iat: Date.now().toString(),
      exp: TOKEN_TTL_MS,
    })
    .encrypt(publicKey)
}

/**
 * Sign a SHA-256 digest of `content` with the merchant's private key.
 * `content` is the JWE body for POST requests, or the URL path for GET requests.
 * Returns a compact JWS string (sent in the x-gl-token-external header).
 */
export async function signDigest(content, { merchantId, privateKey, privateKeyId }) {
  const digest = createHash('sha256').update(content).digest('base64')
  const body = {
    digest,
    digestAlgorithm: 'SHA-256',
    iat: Date.now().toString(),
    exp: TOKEN_TTL_MS,
  }
  return new CompactSign(encoder.encode(JSON.stringify(body)))
    .setProtectedHeader({
      alg: JWS_ALG,
      kid: privateKeyId,
      'issued-by': merchantId,
      'is-digested': 'true',
      'x-gl-enc': 'true',
      'x-gl-merchantId': merchantId,
    })
    .sign(privateKey)
}

/**
 * Verify a signed token (e.g. the x-gl-token PayGlocal sends to the callback URL).
 * Returns { valid, payload, header }. Never throws for a bad token.
 */
export async function verifyToken(token, publicKey) {
  if (typeof token !== 'string' || token.split('.').length !== 3) {
    return { valid: false, reason: 'missing or malformed token' }
  }
  try {
    const { payload, protectedHeader } = await compactVerify(token, publicKey, {
      algorithms: [JWS_ALG],
    })
    return { valid: true, payload: parseJson(decoder.decode(payload)), header: protectedHeader }
  } catch (err) {
    let header = null
    try {
      header = decodeProtectedHeader(token)
    } catch {
      // ignore
    }
    return { valid: false, reason: err.code || err.message, header }
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
