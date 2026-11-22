const express = require('express');
const SudGIPAuth = require('sud-gip-auth-nodejs');
const AuthService = require('./services/AuthService');
const authRoutes = require('./routes/auth.routes');
const callbackSignature = require('./middleware/callbackSignature');
const { success, failure } = require('./response');

/** Middleware order is part of the callback authentication contract. */
function createApp(config) {
    const app = express();
    app.disable('x-powered-by');
    app.enable('case sensitive routing');
    app.enable('strict routing');
    const service = new AuthService(new SudGIPAuth(config.appId, config.appSecret));
    app.all('/health', (req, res) => {
        if (req.method !== 'GET') {
            res.set('Allow', 'GET');
            return failure(res, 405, 'Method Not Allowed');
        }
        return success(res, { status: 'ok' });
    });
    // Capture bytes for ALL content types. Do not put express.json(), text(), or
    // urlencoded() before this. Disable inflation so compressed content cannot be
    // transformed before verification; compressed requests are rejected instead.
    app.use('/api', express.raw({ type: () => true, limit: '100kb', inflate: false }),
        callbackSignature(config), authRoutes(service));
    app.use((req, res) => failure(res, 404, 'Not Found'));
    app.use((error, req, res, next) => {
        if (res.headersSent) {
            return next(error);
        }
        if (error.type === 'entity.too.large') {
            return failure(res, 413, 'Request body too large');
        }
        if (error.status >= 400 && error.status < 500) {
            return failure(res, 400, 'Invalid request body or unsupported content encoding');
        }
        // Do not expose exception messages, request bodies, tokens, or secrets.
        return failure(res, 500, 'Internal Server Error', error.errorCode === 1001 ? 1001 : 0);
    });
    return app;
}

module.exports = { createApp };
