const { TextDecoder } = require('node:util');
const { failure } = require('../response');

/** Parse callback JSON only AFTER raw-byte signature verification has succeeded. */
function jsonBody(req, res, next) {
    const contentType = req.get('Content-Type') || '';
    if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?\s*$/i.test(contentType)) {
        return failure(res, 400, 'Expected application/json with UTF-8 encoding');
    }
    try {
        const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            return failure(res, 400, 'Expected a JSON object');
        }
        req.body = value;
        return next();
    } catch {
        return failure(res, 400, 'Invalid JSON body');
    }
}

module.exports = jsonBody;
