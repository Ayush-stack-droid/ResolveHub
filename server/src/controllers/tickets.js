import { randomBytes } from 'node:crypto';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { STATUSES, PRIORITIES, TRANSITIONS } from '../config/constants.js';
import { HttpError, validate } from '../utils/http.js';
import {
  createTicketSchema,
  updateTicketSchema,
  listSchema,
  commentSchema,
  objectId,
} from '../utils/validation.js';

export const scopeFor = (user) => (user.role === 'admin' ? {} : { createdBy: user._id });
const escapeRegex = (value) => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
const people = (query) => query.populate('createdBy assignee', 'name email role');
const detail = (query) => people(query).populate('comments.author activity.actor', 'name role');
async function getAccessible(req) {
  const id = validate(objectId, req.params.id);
  const ticket = await Ticket.findOne({ _id: id, ...scopeFor(req.user) });
  if (!ticket) throw new HttpError(404, 'Ticket not found.');
  return ticket;
}
const log = (ticket, actor, action) => {
  ticket.activity.push({ actor, action });
  if (ticket.activity.length > 100) ticket.activity.splice(0, ticket.activity.length - 100);
};
export function allowedChanges(ticket, user, changes) {
  if (user.role !== 'admin') {
    if (ticket.status !== 'Open')
      throw new HttpError(403, 'Only open tickets can be edited by requesters.');
    if ('status' in changes || 'assignee' in changes)
      throw new HttpError(403, 'Only administrators manage status and assignment.');
  }
  if (
    changes.status &&
    changes.status !== ticket.status &&
    !TRANSITIONS[ticket.status].includes(changes.status)
  ) {
    throw new HttpError(400, 'This status transition is not allowed.');
  }
}

export async function listTickets(req, res) {
  const { search, status, priority, category, completion, assigned, page, limit, sort } = validate(
    listSchema,
    req.query,
  );
  const filter = { ...scopeFor(req.user) };
  if (status) filter.status = status;
  else if (completion) filter.status = { $in: ['Resolved', 'Closed'] };
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (assigned === 'me') filter.assignee = req.user._id;
  if (assigned === 'unassigned') filter.assignee = null;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { code: regex }, { description: regex }];
  }
  const sortBy =
    sort === 'oldest'
      ? { createdAt: 1, _id: 1 }
      : sort === 'updated'
        ? { updatedAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };
  const [items, total] = await Promise.all([
    people(
      Ticket.find(filter)
        .select('-comments -activity')
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
    Ticket.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
export async function createTicket(req, res) {
  const fields = validate(createTicketSchema, req.body);
  // 8 hexadecimal characters offer ample space for this small application; retry collisions.
  for (let i = 0; i < 3; i++) {
    try {
      const ticket = await Ticket.create({
        ...fields,
        code: 'RH-' + randomBytes(4).toString('hex').toUpperCase(),
        createdBy: req.user._id,
        activity: [{ actor: req.user._id, action: 'Created this ticket' }],
      });
      return res.status(201).json({ ticket: await detail(Ticket.findById(ticket._id)) });
    } catch (error) {
      if (error.code !== 11000 || i === 2) throw error;
    }
  }
}
export async function getTicket(req, res) {
  const ticket = await getAccessible(req);
  res.json({ ticket: await detail(Ticket.findById(ticket._id)) });
}
export async function updateTicket(req, res) {
  const changes = validate(updateTicketSchema, req.body);
  const ticket = await getAccessible(req);
  allowedChanges(ticket, req.user, changes);
  if (changes.assignee && !(await User.exists({ _id: changes.assignee, role: 'admin' }))) {
    throw new HttpError(400, 'Assignee must be an administrator.');
  }
  for (const [key, value] of Object.entries(changes)) {
    if (String(ticket[key] ?? '') === String(value ?? '')) continue;
    const action =
      key === 'status' || key === 'priority'
        ? `Changed ${key} from ${ticket[key]} to ${value}`
        : key === 'assignee'
          ? value
            ? 'Updated assignment'
            : 'Removed assignment'
          : `Updated ${key}`;
    ticket[key] = value;
    log(ticket, req.user._id, action);
  }
  await ticket.save();
  res.json({ ticket: await detail(Ticket.findById(ticket._id)) });
}
export async function deleteTicket(req, res) {
  const ticket = await getAccessible(req);
  if (req.user.role !== 'admin' && ticket.status !== 'Open')
    throw new HttpError(403, 'Only open tickets can be deleted by requesters.');
  const result = await Ticket.deleteOne({ _id: ticket._id, __v: ticket.__v });
  if (!result.deletedCount) throw new HttpError(409, 'Ticket changed. Refresh and retry.');
  res.status(204).end();
}
export async function addComment(req, res) {
  const { body } = validate(commentSchema, req.body);
  const ticket = await getAccessible(req);
  if (ticket.status === 'Closed')
    throw new HttpError(409, 'Closed tickets must be reopened before commenting.');
  if (ticket.comments.length >= 100)
    throw new HttpError(409, 'Comment limit reached for this ticket.');
  ticket.comments.push({ body, author: req.user._id });
  log(ticket, req.user._id, 'Added a comment');
  await ticket.save();
  res.status(201).json({ ticket: await detail(Ticket.findById(ticket._id)) });
}
export async function stats(req, res) {
  const scope = scopeFor(req.user);
  const [groups, priorities, recent] = await Promise.all([
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    people(
      Ticket.find(scope).sort({ updatedAt: -1 }).limit(5).select('-comments -activity'),
    ).lean(),
  ]);
  const status = Object.fromEntries(
    STATUSES.map((s) => [s, groups.find((g) => g._id === s)?.count || 0]),
  );
  const priority = Object.fromEntries(
    PRIORITIES.map((p) => [p, priorities.find((g) => g._id === p)?.count || 0]),
  );
  res.json({ status, priority, total: Object.values(status).reduce((a, b) => a + b, 0), recent });
}
