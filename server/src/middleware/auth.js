import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../utils/http.js';
export function authenticate(secret) {
  return async (req, _res, next) => {
    const raw = req.get('Authorization') || '';
    if (!raw.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in.');
    let payload;
    try {
      payload = jwt.verify(raw.slice(7), secret, {
        algorithms: ['HS256'],
        issuer: 'resolvehub',
        audience: 'resolvehub-web',
      });
    } catch {
      throw new HttpError(401, 'Your session has expired. Please sign in again.');
    }
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Account not found.');
    req.user = user;
    next();
  };
}
export function adminOnly(req, _res, next) {
  if (req.user.role !== 'admin') throw new HttpError(403, 'Administrator access required.');
  next();
}
export function signToken(user, secret) {
  return jwt.sign({}, secret, {
    subject: user.id,
    expiresIn: '8h',
    issuer: 'resolvehub',
    audience: 'resolvehub-web',
    algorithm: 'HS256',
  });
}
