const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { readConfig } = require('./config');
const { createApp } = require('./app');

try {
    // Existing process environment takes precedence over values in .env.
    const config = readConfig();
    const server = createApp(config).listen(config.port, config.host, () => {
        console.log(`Demo server listening on http://${config.host}:${config.port}`);
        console.log(`Callback signature verification: ${config.verifySignature ? 'enabled' : 'disabled'}`);
    });
    server.on('error', error => {
        console.error(error.code === 'EADDRINUSE'
            ? `Port ${config.port} is already in use; choose another PORT.`
            : 'Unable to start the HTTP server.');
        process.exitCode = 1;
    });
    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.on(signal, () => server.close());
    }
} catch (error) {
    // Configuration errors contain field names only, never configured values.
    console.error(`Startup failed: ${error.message}`);
    process.exitCode = 1;
}
