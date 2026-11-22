const { createHmac, timingSafeEqual } = require('node:crypto');
const { failure } = require('../response');

/** Optional callback authentication; token verification remains mandatory afterward. */
function callbackSignature(config) {
    return (req, res, next) => {
        // This middleware is mounted at /api; only the exact getCode path is exempt.
        if (!config.verifySignature || req.path === '/getCode') {
            return next();
        }
        const appId = req.get('Sud-AppId');
        const timestamp = req.get('Sud-Timestamp');
        const nonce = req.get('Sud-Nonce');
        const signature = req.get('Sud-Signature');
        if (appId !== config.appId || !timestamp || !nonce
            || !/^[0-9a-f]{40}$/.test(signature || '')) {
            return failure(res, 403, 'Callback signature verification failed');
        }

        // CRITICAL: use the ORIGINAL received body bytes, before JSON parsing.
        // Never deserialize/re-serialize, trim, normalize whitespace or line endings,
        // decode/re-encode, or decompress the body before signing. Any byte change
        // changes the signature. The final newline is required even for an empty body.
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const expected = createHmac('sha1', config.appSecret)
            .update(`${appId}\n${timestamp}\n${nonce}\n`, 'utf8')
            .update(rawBody)
            .update('\n')
            .digest();
        if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
            return failure(res, 403, 'Callback signature verification failed');
        }
        // This recipe authenticates the body, not the URL/method/query. It does not
        // enforce timestamp freshness or store nonces to prevent replay.
        return next();
    };
}

module.exports = callbackSignature;
