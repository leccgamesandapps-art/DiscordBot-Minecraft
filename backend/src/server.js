'use strict';

const config = require('./config');
const { createStore } = require('./db');
const { createApp } = require('./app');

async function main() {
  if (!config.apiKey) {
    console.error('[backend] BACKEND_API_KEY is not set. Set it in .env.');
    process.exit(1);
  }

  const store = await createStore();
  const app = createApp(store);

  // Bind to loopback only (proot sandbox restricts binds to 127.0.0.1).
  const server = app.listen(config.port, '127.0.0.1', () => {
    console.log(`[backend] listening on http://127.0.0.1:${config.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await store.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[backend] fatal:', err);
  process.exit(1);
});
