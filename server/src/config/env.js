import 'dotenv/config';
import 'dotenv/config';
import dns from 'node:dns';

if (process.env.USE_GOOGLE_DNS === 'true') {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}
export function readEnv() {
  const { MONGODB_URI, JWT_SECRET } = process.env;
  if (!MONGODB_URI)
    throw new Error('MONGODB_URI is required. Copy server/.env.example to server/.env.');
  if (!JWT_SECRET || JWT_SECRET.length < 32 || JWT_SECRET.startsWith('replace-with')) {
    throw new Error('JWT_SECRET must be a unique secret of at least 32 characters.');
  }
  return {
    mongoUri: MONGODB_URI,
    jwtSecret: JWT_SECRET,
    port: Number(process.env.PORT || 5000),
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  };
}
