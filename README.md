# Sud GIP Auth Node.js Demo Server

This example shows how to use **sud-gip-auth-nodejs 2.1.0** to build a demo server
with Express controllers and services. The SDK signs and validates tokens; the
server maps HTTP input, calls the SDK, and returns the Sud callback response format.

## Features

- Generate a Code from a demo UID.
- Validate a Code, issue an SSToken, and return a mocked user profile.
- Validate an SSToken and issue a refreshed token.
- Optional callback signature verification over the **original request-body bytes**.
- Consistent error envelopes and HTTP tests for both signature modes.

## Prerequisites

- Node.js 22 or later and npm, or Docker.
- Python 3 for the HTTP test suite.
- A Sud-issued APP_ID and APP_SECRET for integration with Sud services.

## Installation

```bash
git clone https://github.com/SudTechnology/hello-sud-nodejs.git
cd hello-sud-nodejs
npm ci
cp .env.example .env
```

If `.env` already exists, keep it and update its values instead of overwriting it:

```dotenv
APP_ID=your_app_id
APP_SECRET=your_app_secret
HOST=127.0.0.1
PORT=8000
VERIFY_CALLBACK_SIGNATURE=false
```

Placeholders cannot be used to run this demo. Keep your issued secret unchanged;
do not pad or hash it. Environment variables take precedence over `.env`. Never
commit real credentials or tokens. For isolated local tests, use a test App ID
and generate a secret using `openssl rand -hex 32`. A locally generated key does
not provision Sud credentials or enable interoperability with Sud services.

## Running the Server

```bash
npm start
```

For automatic restart while editing source files, use `npm run dev`. Restart after
changing configuration. The default address is `http://127.0.0.1:8000`. If that port
is occupied, change PORT and use the same address in the test commands.

```bash
curl -sS http://127.0.0.1:8000/health
```

Expected response:

```json
{"ret_code":0,"ret_msg":"","sdk_error_code":0,"data":{"status":"ok"}}
```

### Docker

```bash
docker build -t hello-sud-nodejs:test .
docker run --rm --name hello-sud-node-test \
  --env-file .env -e HOST=0.0.0.0 \
  -p 127.0.0.1:8000:8000 hello-sud-nodejs:test
```

The container port defaults to 8000; if `.env` changes PORT, adjust the container
side of `-p` too. Credentials are supplied at runtime and excluded from the image.
Recreate the container after editing `.env`; rebuild after code or dependency changes.
This is a demonstration server, not a complete production deployment.

## Building Your Own SDK Integration

### 1. Initialize the SDK

```js
const SudGIPAuth = require('sud-gip-auth-nodejs');
const auth = new SudGIPAuth(process.env.APP_ID, process.env.APP_SECRET);
```

See `src/app.js` for dependency initialization and middleware ordering. Do not
implement token signing or decoding yourself in the application.

### 2. Generate a Code

```js
const result = auth.getCode(uid);
const data = { code: result.code };
```

The demo accepts UID via `GET /api/getCode?uid=test-user-001`. In your own server,
derive UID from your authenticated user session. This endpoint is intentionally
excluded from callback verification. Never expose arbitrary UID issuance publicly.

### 3. Exchange a Code for an SSToken

The core sequence in `src/services/AuthService.js` is:

```js
const user = auth.getUidByCode(code);
if (!user.isSuccess) {
    // Return a failure envelope with user.errorCode; do not issue a token.
    return;
}

const token = auth.getSSToken(user.uid);
const data = {
    ss_token: token.token,
    expire_date: token.expireDate,
    user_info: {
        uid: user.uid,
        nick_name: 'Demo User',
        avatar_url: 'https://example.com/avatar.png',
        gender: 'female',
        is_ai: 0,
        ai_level: 0
    }
};
```

Only `uid` comes from the verified Code. Replace the mock profile values with a
lookup in your own user database. The avatar URL is a placeholder, not a hosted image.

| Field | Type | Required | Meaning |
|---|---|---|---|
| uid | string | Yes | Verified user ID; maximum 200 UTF-8 bytes in demo input. |
| nick_name | string | Yes | User nickname. |
| avatar_url | string | Yes | Avatar URL; a 128×128 image is recommended. |
| gender | string | Yes | `female`, `male`, or an empty string when unknown. |
| is_ai | integer | No | 0 for a regular user, 1 for an AI user. |
| ai_level | integer | No | AI difficulty level; demo value is 0. |

### 4. Refresh an SSToken

```js
const user = auth.getUidBySSToken(ssToken);
if (!user.isSuccess) {
    // Return a failure envelope with user.errorCode.
    return;
}
const token = auth.getSSToken(user.uid);
const data = { ss_token: token.token, expire_date: token.expireDate };
```

Refresh does not return `user_info` and does not revoke the previous token.
`expire_date` is a safe JavaScript integer representing Unix time in milliseconds.
The optional protocol field `expire_date_str` is not emitted by this demo; if your
integration requires it, derive it with `String(token.expireDate)`.

## API Reference

| Method | Path | Input |
|---|---|---|
| GET | /health | None |
| GET | /api/getCode | Query string `uid` |
| POST | /api/getSSToken | JSON object with string `code` |
| POST | /api/updateSSToken | JSON object with string `ss_token` |

With signature verification disabled:

```bash
curl -sS 'http://127.0.0.1:8000/api/getCode?uid=test-user-001'
curl -sS http://127.0.0.1:8000/api/getSSToken \
  -H 'Content-Type: application/json' \
  -d '{"code":"CODE_FROM_PREVIOUS_RESPONSE"}'
curl -sS http://127.0.0.1:8000/api/updateSSToken \
  -H 'Content-Type: application/json' \
  -d '{"ss_token":"SSTOKEN_FROM_PREVIOUS_RESPONSE"}'
```

The test script below passes tokens automatically, so no manual copying is needed.
Successful exchange response:

```json
{
  "ret_code": 0,
  "ret_msg": "",
  "sdk_error_code": 0,
  "data": {
    "ss_token": "issued_token",
    "expire_date": 1795237193000,
    "user_info": {
      "uid": "test-user-001",
      "nick_name": "Demo User",
      "avatar_url": "https://example.com/avatar.png",
      "gender": "female",
      "is_ai": 0,
      "ai_level": 0
    }
  }
}
```

## Optional Callback Signature Verification

Set `VERIFY_CALLBACK_SIGNATURE=true` and restart. All `/api/**` paths are checked
before routing and JSON parsing, except the exact `/api/getCode` path. `/health`
is also exempt. `/api/getSSToken` and `/api/updateSSToken` always require a valid
signature when this option is enabled. Missing or incorrect signatures return HTTP
403. A valid callback signature never replaces the SDK's Code/SSToken validation.

Required headers: `Sud-AppId`, `Sud-Timestamp`, `Sud-Nonce`, `Sud-Signature`.
The app ID must equal configured APP_ID. The signing content is:

```text
app_id\n
timestamp\n
nonce\n
original_request_body\n
```

Use HMAC-SHA1 with APP_SECRET and encode the digest as lowercase hexadecimal.
Each line ends in LF, **including the final line**. Header values are used as received.

**Always verify the exact original body bytes. Do not deserialize, re-serialize,
trim, reformat JSON, normalize spaces or CRLF, change encoding, or decompress
before verification.** Semantically identical JSON can have different signatures.
Serialize once in the sender, sign those bytes, and transmit exactly those bytes.

`src/app.js` captures a Buffer with `express.raw()` before the signature middleware.
Inflation is disabled: compressed bodies are rejected, not transformed. No JSON,
text, or URL-encoded parser may be inserted before this stage. The signature
middleware delegates byte-preserving verification to the SDK. Only after success
does the route decode UTF-8 and parse JSON.
The middleware passes the original Buffer directly to `RequestSigner.verifySignature()`
from the SDK. It contains no signature algorithm. See
`src/middleware/callbackSignature.js` for the HTTP adapter.

The SDK also exposes `generateSignature(timestamp, nonce, rawBody)` and
`generateAuthorization(timestamp, nonce, rawBody)` for outgoing Sud API requests.
The latter returns the `Sud-Auth ...` Authorization header value; callbacks continue
to use the four `Sud-*` headers above.

This signature recipe does **not** cover the HTTP method, path, or query string.
The demo checks signature integrity but does not enforce timestamp freshness or
store used nonces. Add a suitable replay policy for your deployment if required.

## Errors and Input Compatibility

All application responses use `{ ret_code, ret_msg, sdk_error_code, data }`.
`ret_code` is 0 on success and 1 on failure; failures use `data: {}`.

- HTTP 400: missing/wrong-type fields, malformed JSON, unsupported content type or
  encoding, or invalid SDK token. Callback bodies must be UTF-8 JSON objects.
- HTTP 403: callback authentication failed.
- HTTP 404: unknown route; HTTP 405: wrong method on a known route.
- HTTP 413: body exceeds 100 KiB.
- HTTP 500: unexpected internal failure; exception details are not exposed.
- SDK 1002: token verification failed; 1004: missing/invalid required claims;
  1005: token expired; 1001: signing failed.

Unknown JSON fields are accepted for future compatibility. Routes are case-sensitive
and do not accept trailing slashes. Request size and content-encoding checks can
reject a request before the signature stage. Configuration errors prevent startup.
Tokens, secrets, and decoded claims are not logged.

## Testing

```bash
npm ls sud-gip-auth-nodejs
npm test
```

The dependency is pinned to **2.1.0 from the public npm registry**, not a local
source reference. `npm test` starts isolated servers on available loopback ports,
uses temporary test credentials, and runs unsigned and signed HTTP tests. Python 3
is required. Tests include token generation, exchange, refresh, full user profiles,
expired/malformed tokens, input validation, unknown fields, route errors, and raw-byte
tampering. Test output does not include secrets or tokens.

To test your running server manually:

```bash
VERIFY_CALLBACK_SIGNATURE=false python3 tests/http_smoke.py http://127.0.0.1:8000
```

For signed mode, restart the server with verification enabled. In the test terminal,
set APP_ID and APP_SECRET to exactly the same values as the running server, then:

```bash
VERIFY_CALLBACK_SIGNATURE=true python3 tests/http_smoke.py http://127.0.0.1:8000
```

The Python script reads environment variables, not `.env`, and never asks for input.
Changing variables in the test terminal does not reconfigure an already running server.
Tests verify that whitespace/CRLF changes fail with the old signature and succeed
when the exact modified bytes are signed again. CI runs both modes on Node.js 22/24.

## Project Structure

```text
src/
  server.js                         # Environment loading and HTTP startup
  config.js                         # Validated configuration
  app.js                            # SDK initialization and middleware ordering
  response.js                       # Common HTTP envelope
  controllers/AuthController.js     # HTTP validation and responses
  services/AuthService.js            # SDK calls and mocked user profiles
  routes/auth.routes.js              # Route and method registration
  middleware/callbackSignature.js   # Original-byte callback authentication
  middleware/jsonBody.js            # JSON parsing after authentication
tests/
  api.test.js                       # Isolated SDK/HTTP integration tests
  http_smoke.py                     # Checks against a running server
.env.example                        # Safe configuration template
Dockerfile                          # Container startup without embedded credentials
.github/workflows/tests.yml         # CI
```

## Integration Notes

This demo has no user login, persistence, or production access controls. Add those
and HTTPS before adapting it into a deployed service. Code and SSToken share the
SDK's token format; the SDK does not enforce token purpose or compare the token's
app_id against its configured app ID. Use distinct issued application secrets and
apply any additional application policy in your server.

## References

- [SDK package](https://www.npmjs.com/package/sud-gip-auth-nodejs/v/2.1.0)
- [SDK source](https://github.com/SudTechnology/sud-gip-auth-nodejs)
- [Sud getSSToken callback](https://docs.sud.tech/zh-CN/app/Server/HttpsCallback/get_sstoken.html)
- [Express API](https://expressjs.com/en/4x/api.html)

## License

MIT. See LICENSE.
