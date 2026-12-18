# ShopCart + PayGlocal

A React storefront (`shopcart/`) with a Node backend (`server/`) that takes payments through **PayGlocal**.

```
shopcart-project/
├── shopcart/   React + Vite app: products, cart, Pay button, payment result page
└── server/     Express API: prices the cart, talks to PayGlocal, verifies results
```

## Run it

```bash
npm install                    # once, in this folder
npm install --prefix server    # once
npm install --prefix shopcart  # once
cp server/.env.example server/.env   # once
npm run dev                    # starts server (3001) + web app (5173)
```

Open http://localhost:5173. By default `PAYMENT_MODE=mock`, so **Pay** opens a fake
local payment page where you choose success, decline or cancel. No keys needed.

`npm test` runs the server tests (pricing, encryption/signing, full payment flow).

---

## Switching to real PayGlocal (UAT): where to paste your details

You only touch **two places**, both git-ignored:

### 1. Key files → `server/keys/`

| Save as                              | What it is |
|--------------------------------------|------------|
| `server/keys/merchant_private.pem`   | **Your private key** (signs requests) |
| `server/keys/payglocal_public.pem`   | **PayGlocal's public key** (encrypts requests) |

Paste each key into a plain text file with exactly that name, including the
`-----BEGIN ...-----` and `-----END ...-----` lines.

### 2. Settings → `server/.env`

```env
PAYMENT_MODE=payglocal
MERCHANT_ID=your merchant id
MERCHANT_PRIVATE_KEY_ID=kid of your private key
PAYGLOCAL_PUBLIC_KEY_ID=kid of PayGlocal's public key
```

Then restart `npm run dev`. The server prints `payment mode: payglocal` and the API
URL it uses. If anything is missing it stops with a message saying exactly what.

### 3. Confirm with your team's PayGlocal docs

These are set to PayGlocal's usual values; change them in `server/.env` if your docs differ:

| Setting | Default |
|---|---|
| `PAYGLOCAL_BASE_URL` | `https://api.uat.payglocal.in` (UAT) |
| `PAYGLOCAL_INITIATE_PATH` | `/gl/v1/payments/initiate/paycollect` |
| `PAYGLOCAL_STATUS_PATH` | `/gl/v1/payments/{gid}/status` |
| `PAYGLOCAL_SUCCESS_STATUSES` | `SENT_FOR_CAPTURE,CAPTURED` |
| `PAYGLOCAL_PENDING_STATUSES` | `INPROGRESS,PENDING` |
| `CURRENCY` | `USD` (the shop shows prices in USD; use what your merchant account supports) |

If PayGlocal needs extra payload fields (for example `billingData` or `riskData`),
add them in `server/src/payglocal/gateway.js` → `initiatePayment`. The JWE/JWS
header fields are in `server/src/payglocal/crypto.js`.

---

## How a payment works

1. **Pay** → React sends only product ids + quantities to `POST /api/pay`.
2. The server prices the cart **from its own price list**, creates an order, encrypts
   the payload with PayGlocal's public key (JWE), signs its SHA-256 digest with your
   private key (JWS), and calls PayGlocal's initiate API.
3. The browser is redirected to PayGlocal's hosted payment page.
4. PayGlocal sends the shopper back to `/api/payment/callback`. The server verifies the
   token and **confirms the result with PayGlocal's status API** (it never trusts the
   browser alone), checks the amount matches, and updates the order.
5. The shopper lands on `/payment/result`, which reads the order from the server.
   The cart is cleared only when the server says `paid`.

Orders are stored in `server/data/orders.json` (git-ignored). Use a real database for production.

## Before going live

- [ ] Production keys and `PAYGLOCAL_BASE_URL` from PayGlocal; `PAYMENT_MODE=payglocal`, `NODE_ENV=production`
- [ ] HTTPS, and `BACKEND_PUBLIC_URL` / `FRONTEND_URL` set to the real public URLs
- [ ] Callback URL reachable by PayGlocal (for local UAT testing of server-to-server
      notifications, use a tunnel such as ngrok and set `BACKEND_PUBLIC_URL` to it)
- [ ] Orders moved to a database; keys stored in a secrets manager, not files
- [ ] Never commit `server/.env` or `server/keys/*`
