const express = require('express');
const AuthController = require('../controllers/AuthController');
const jsonBody = require('../middleware/jsonBody');
const { failure } = require('../response');

function authRoutes(service) {
    const router = express.Router({ caseSensitive: true, strict: true });
    const controller = new AuthController(service);
    const methodNotAllowed = method => (req, res) => {
        res.set('Allow', method);
        return failure(res, 405, 'Method Not Allowed');
    };
    // Explicit method checks also reject implicit Express HEAD handling.
    router.all('/getCode', (req, res) => req.method === 'GET'
        ? controller.getCode(req, res) : methodNotAllowed('GET')(req, res));
    for (const name of ['getSSToken', 'updateSSToken']) {
        router.all(`/${name}`, (req, res, next) => req.method === 'POST'
            ? next() : methodNotAllowed('POST')(req, res), jsonBody,
        (req, res) => controller[name](req, res));
    }
    return router;
}

module.exports = authRoutes;
