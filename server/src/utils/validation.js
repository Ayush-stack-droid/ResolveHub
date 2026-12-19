import { z } from 'zod';
import { STATUSES, PRIORITIES, CATEGORIES } from '../config/constants.js';
const email = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((s) => s.toLowerCase());
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID.');
const password = z
  .string()
  .min(8)
  .max(72)
  .refine((s) => Buffer.byteLength(s, 'utf8') <= 72, 'Password must be at most 72 bytes.');
export const registerSchema = z
  .object({ name: z.string().trim().min(2).max(60), email, password })
  .strict();
export const loginSchema = z
  .object({
    email,
    password: z
      .string()
      .min(1)
      .max(72)
      .refine((s) => Buffer.byteLength(s, 'utf8') <= 72),
  })
  .strict();
const fields = {
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(3000),
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITIES),
};
export const createTicketSchema = z
  .object({ ...fields, priority: fields.priority.default('Medium') })
  .strict();
export const updateTicketSchema = z
  .object({ ...fields, status: z.enum(STATUSES), assignee: objectId.nullable() })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one change.');
export const listSchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    category: z.enum(CATEGORIES).optional(),
    completion: z.literal('1').optional(),
    assigned: z.enum(['me', 'unassigned']).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(8),
    sort: z.enum(['newest', 'oldest', 'updated']).default('newest'),
  })
  .strict();
export const commentSchema = z.object({ body: z.string().trim().min(1).max(2000) }).strict();
export { objectId };
