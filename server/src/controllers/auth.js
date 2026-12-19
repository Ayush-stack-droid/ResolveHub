import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError, validate } from '../utils/http.js';
import { registerSchema, loginSchema } from '../utils/validation.js';
export function authController(secret) {
  return {
    register: async (req, res) => {
      const { name, email, password } = validate(registerSchema, req.body);
      if (await User.exists({ email }))
        throw new HttpError(409, 'An account already uses this email.');
      const user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
      });
      res.status(201).json({ user, token: signToken(user, secret) });
    },
    login: async (req, res) => {
      const { email, password } = validate(loginSchema, req.body);
      const user = await User.findOne({ email }).select('+passwordHash');
      // Perform a hash comparison even when the email doesn't exist.
      const hash =
        user?.passwordHash || '$2b$12$6rFma6nW6alJmrCIhgHjG.t3BcHJSBtxP9HkfC0Xx2z8pSH9RphP.';
      const valid = await bcrypt.compare(password, hash);
      if (!user || !valid) throw new HttpError(401, 'Incorrect email or password.');
      res.json({ user, token: signToken(user, secret) });
    },
    me: (req, res) => res.json({ user: req.user }),
    team: async (_req, res) =>
      res.json({
        users: await User.find({ role: 'admin' }).select('name email role').sort('name'),
      }),
  };
}
