const { success, failure } = require('../response');

const usableString = value => typeof value === 'string' && value.trim().length > 0;

/** Controllers validate transport input; the service handles SDK orchestration. */
class AuthController {
    constructor(service) {
        this.service = service;
    }

    getCode(req, res) {
        const uid = req.query.uid;
        if (!usableString(uid) || Buffer.byteLength(uid, 'utf8') > 200) {
            return failure(res, 400, 'uid must be a non-empty string of at most 200 UTF-8 bytes');
        }
        // Demo only: a real application derives UID from its authenticated session.
        return success(res, this.service.getCode(uid));
    }

    getSSToken(req, res) {
        if (!usableString(req.body.code)) {
            return failure(res, 400, 'Missing or invalid code parameter');
        }
        const result = this.service.getSSToken(req.body.code);
        if (result.errorCode) {
            return failure(res, 400, '', result.errorCode);
        }
        return success(res, result.data);
    }

    updateSSToken(req, res) {
        if (!usableString(req.body.ss_token)) {
            return failure(res, 400, 'Missing or invalid ss_token parameter');
        }
        const result = this.service.updateSSToken(req.body.ss_token);
        if (result.errorCode) {
            return failure(res, 400, '', result.errorCode);
        }
        return success(res, result.data);
    }
}

module.exports = AuthController;
