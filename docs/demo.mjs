import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/src/app.js';

const root = fileURLToPath(new URL('../', import.meta.url));

const secret = randomBytes(48).toString('hex');
const email = 'demo-admin@example.test';
const password = randomBytes(12).toString('hex');

let mongo;
let server;

try {
  console.log('Starting MongoDB...');

  // Windows-compatible MongoDB configuration
  mongo = await MongoMemoryServer.create();

  console.log('MongoDB started successfully.');

  // Seed administrator and sample tickets
  execFileSync(process.execPath, ['src/seed.js'], {
    cwd: root + 'server',
    env: {
      ...process.env,
      MONGODB_URI: mongo.getUri(),
      JWT_SECRET: secret,
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
      ADMIN_NAME: 'Alex Morgan',
      SEED_DEMO: 'true',
      NODE_ENV: 'development',
    },
    stdio: 'inherit',
  });

  // Connect to MongoDB
  await mongoose.connect(mongo.getUri());

  console.log('Database connected successfully.');

  // Start Express server
  server = createApp({
    jwtSecret: secret,
    clientOrigin: 'http://localhost:5000',
    serveClient: true,
  }).listen(5000, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  console.log('\n========================================');
  console.log('   RESOLVEHUB - APPLICATION STARTED');
  console.log('========================================');
  console.log('Open:     http://localhost:5000');
  console.log('Email:    ' + email);
  console.log('Password: ' + password);
  console.log('========================================');
  console.log('Press Ctrl+C to stop the application.');
  console.log('Demo changes are temporary.\n');

  await new Promise((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });

} catch (error) {
  console.error('\nApplication startup failed:');
  console.error(error.message);
  process.exitCode = 1;

} finally {
  if (server?.listening) {
    await new Promise((resolve) => server.close(resolve));
  }

  await mongoose.disconnect();

  if (mongo) {
    await mongo.stop();
  }
}