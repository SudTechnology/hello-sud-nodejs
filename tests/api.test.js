const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac, randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { gzipSync } = require('node:zlib');
const { createApp } = require('../src/app');
const { readConfig } = require('../src/config');

const appId = 'local-test-app';
const appSecret = randomBytes(32).toString('hex');

function signedHeaders(body) {
    const timestamp = String(Date.now());
    const nonce = randomBytes(12).toString('hex');
    return {
        'Sud-AppId': appId,
        'Sud-Timestamp': timestamp,
        'Sud-Nonce': nonce,
        'Sud-Signature': createHmac('sha1', appSecret)
            .update(`${appId}\n${timestamp}\n${nonce}\n`).update(body).update('\n').digest('hex')
    };
}

// Deliberately create protocol edge cases independently of the SDK under test.
function token(payload) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const content = `${header}.${body}`;
    return `${content}.${createHmac('sha256', appSecret).update(content).digest('base64url')}`;
}

test('uses the public SDK 2.0.0 package', () => {
    assert.equal(require('sud-gip-auth-nodejs/package.json').version, '2.0.0');
});

test('configuration fails clearly without disclosing values', () => {
    const env = { APP_ID: appId, APP_SECRET: appSecret };
    assert.equal(readConfig(env).verifySignature, false);
    for (const change of [{ APP_ID: '' }, { APP_SECRET: 'your_app_secret' },
        { PORT: 'invalid' }, { PORT: '65536' }, { VERIFY_CALLBACK_SIGNATURE: 'typo' }]) {
        assert.throws(() => readConfig({ ...env, ...change }));
    }
});

for (const verifySignature of [false, true]) {
    test(`HTTP integration (signature ${verifySignature ? 'enabled' : 'disabled'})`, async t => {
        const server = createApp({ appId, appSecret, verifySignature }).listen(0, '127.0.0.1');
        await once(server, 'listening');
        t.after(() => new Promise(resolve => server.close(resolve)));
        const base = `http://127.0.0.1:${server.address().port}`;

        // Run the same standalone HTTP checks that developers can run manually.
        const child = spawn('python3', ['tests/http_smoke.py', base], {
            env: { ...process.env, APP_ID: appId, APP_SECRET: appSecret,
                VERIFY_CALLBACK_SIGNATURE: String(verifySignature) },
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let output = '';
        child.stdout.on('data', chunk => { output += chunk; });
        child.stderr.on('data', chunk => { output += chunk; });
        const [exitCode] = await once(child, 'exit');
        assert.equal(exitCode, 0, output);
        console.log(output.trim());

        async function post(path, bytes, extra = {}) {
            const response = await fetch(base + path, {
                method: 'POST', body: bytes,
                headers: { 'Content-Type': 'application/json',
                    ...(verifySignature ? signedHeaders(bytes) : {}), ...extra }
            });
            return { status: response.status, body: await response.json() };
        }
        const payload = { uid: 'test-user', app_id: appId, exp: Math.floor(Date.now() / 1000) + 600 };
        for (const [path, field] of [['/api/getSSToken', 'code'], ['/api/updateSSToken', 'ss_token']]) {
            const expired = await post(path, JSON.stringify({ [field]: token({ ...payload, exp: 1 }) }));
            assert.equal(expired.status, 400);
            assert.equal(expired.body.sdk_error_code, 1005);
            const missingUid = { ...payload };
            delete missingUid.uid;
            const invalid = await post(path, JSON.stringify({ [field]: token(missingUid) }));
            assert.equal(invalid.body.sdk_error_code, 1004);
        }
        const valid = await post('/api/getSSToken', JSON.stringify({ code: token(payload) }));
        assert.equal(valid.status, 200);
        assert.deepEqual(valid.body.data.user_info, {
            uid: 'test-user', nick_name: 'Demo User', avatar_url: 'https://example.com/avatar.png',
            gender: 'female', is_ai: 0, ai_level: 0
        });
        assert.equal(Number.isSafeInteger(valid.body.data.expire_date), true);
        const refresh = await post('/api/updateSSToken', JSON.stringify({ ss_token: valid.body.data.ss_token }));
        assert.deepEqual(Object.keys(refresh.body.data).sort(), ['expire_date', 'ss_token']);
        assert.equal((await post('/api/getSSToken', gzipSync('{}'), { 'Content-Encoding': 'gzip' })).status, 400);
        assert.equal((await post('/api/getSSToken', Buffer.from([0xff]))).status, 400);
        assert.equal((await post('/api/getSSToken', 'x'.repeat(102401))).status, 413);
        assert.equal((await fetch(base + '/api/getCode?uid=a&uid=b')).status, 400);
        assert.equal((await fetch(base + '/api/getCode?uid=' + 'a'.repeat(201))).status, 400);
        assert.equal((await fetch(base + '/api/getCode', { method: 'POST' })).status, 405);
        if (verifySignature) {
            // Alternate casing or trailing slashes must not bypass the signature gate.
            assert.equal((await fetch(base + '/api/GETCODE?uid=x')).status, 403);
            assert.equal((await fetch(base + '/api/getCode/?uid=x')).status, 403);
        }
    });
}
