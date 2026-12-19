import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { authRoutes } from './routes/auth.js';
import { ticketRoutes } from './routes/tickets.js';
import { errorHandler, HttpError } from './utils/http.js';

export function createApp({ jwtSecret, clientOrigin, serveClient = false }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { 'img-src': ["'self'", 'data:'], 'style-src': ["'self'", "'unsafe-inline'"] },
      },
    }),
  );
  app.use(
    cors({
      origin: clientOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res
      .status(ready ? 200 : 503)
      .json({
        status: ready ? 'ok' : 'unavailable',
        database: ready ? 'connected' : 'disconnected',
      });
  });
  app.use('/api/auth', authRoutes(jwtSecret));
  app.use('/api/tickets', ticketRoutes(jwtSecret));
  app.use('/api', () => {
    throw new HttpError(404, 'API endpoint not found.');
  });
  if (serveClient) {
    const build = fileURLToPath(new URL('../../client/dist', import.meta.url));
    if (fs.existsSync(path.join(build, 'index.html'))) {
      app.use(express.static(build));
      app.get('/{*rest}', (_req, res) => res.sendFile(path.join(build, 'index.html')));
    }
  }
  app.use((_req, _res, next) => next(new HttpError(404, 'Page not found.')));
  app.use(errorHandler);
  return app;
}
