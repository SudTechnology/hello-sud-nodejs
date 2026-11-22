/** Read configuration explicitly so tests do not depend on a developer's .env. */
function readConfig(env = process.env) {
    for (const name of ['APP_ID', 'APP_SECRET']) {
        if (typeof env[name] !== 'string' || !env[name].trim()
            || env[name].startsWith('your_')) {
            throw new Error(`${name} must be configured with a non-placeholder value`);
        }
    }
    const verify = env.VERIFY_CALLBACK_SIGNATURE || 'false';
    if (!['true', 'false'].includes(verify.toLowerCase())) {
        throw new Error('VERIFY_CALLBACK_SIGNATURE must be true or false');
    }
    const port = Number(env.PORT || '8000');
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer between 1 and 65535');
    }
    return {
        appId: env.APP_ID,
        appSecret: env.APP_SECRET,
        verifySignature: verify.toLowerCase() === 'true',
        host: env.HOST || '127.0.0.1',
        port
    };
}

module.exports = { readConfig };
