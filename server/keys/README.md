# Put your PayGlocal key files here

These files are git-ignored and must never be committed.

| File name (default)        | What it is                                   |
|----------------------------|----------------------------------------------|
| `merchant_private.pem`     | **Your private key** from PayGlocal (signs requests) |
| `payglocal_public.pem`     | **PayGlocal's public key** (encrypts requests, verifies callbacks) |

Both should be PEM text files, starting with a line like
`-----BEGIN PRIVATE KEY-----`, `-----BEGIN RSA PRIVATE KEY-----` or `-----BEGIN PUBLIC KEY-----`.

If your files have other names, change the paths in `server/.env`.
