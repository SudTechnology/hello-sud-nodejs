/** Keep the HTTP envelope independent from the SDK response types. */
function success(res, data) {
    return res.json({ ret_code: 0, ret_msg: '', sdk_error_code: 0, data });
}

function failure(res, status, message, sdkErrorCode = 0) {
    return res.status(status).json({
        ret_code: 1,
        ret_msg: message,
        sdk_error_code: sdkErrorCode,
        data: {}
    });
}

module.exports = { success, failure };
