import mongoose from 'mongoose';
import { readEnv } from './config/env.js';
import { createApp } from './app.js';

let server;
try {
  const env = readEnv();
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  server = createApp({ ...env, serveClient: true }).listen(env.port, () =>
    console.log(`ResolveHub API listening on port ${env.port}`),
  );
} catch (error) {
  console.error('Startup failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
}
async function stop() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
