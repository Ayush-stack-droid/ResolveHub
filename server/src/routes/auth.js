import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, adminOnly } from '../middleware/auth.js';
import { authController } from '../controllers/auth.js';
export function authRoutes(secret) {
  const router = Router();
  const controller = authController(secret);
  const limit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 40,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes.' },
  });
  router.post('/register', limit, controller.register);
  router.post('/login', limit, controller.login);
  router.get('/me', authenticate(secret), controller.me);
  router.get('/team', authenticate(secret), adminOnly, controller.team);
  return router;
}
