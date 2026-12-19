import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { readEnv } from './config/env.js';
import User from './models/User.js';
import Ticket from './models/Ticket.js';

const env = readEnv();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || 'Workspace Admin';
if (
  !email ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  !password ||
  password.length < 8 ||
  Buffer.byteLength(password) > 72 ||
  password.includes('change-this')
) {
  throw new Error('Set valid ADMIN_EMAIL and unique ADMIN_PASSWORD (8–72 bytes) in server/.env.');
}
try {
  await mongoose.connect(env.mongoUri);
  let admin = await User.findOne({ email });
  if (!admin)
    admin = await User.create({
      email,
      name,
      role: 'admin',
      passwordHash: await bcrypt.hash(password, 12),
    });
  else if (admin.role !== 'admin')
    throw new Error('This email belongs to a requester. Use a different email.');
  console.log('Admin account ready:', email, '(existing passwords are not overwritten)');
  if (process.env.SEED_DEMO === 'true') {
    if (process.env.NODE_ENV === 'production')
      throw new Error('Demo seeding is disabled in production.');
    const records = [
      [
        'API gateway returning 502 errors',
        'Infrastructure',
        'Critical',
        'In Progress',
        'The production API gateway is intermittently returning HTTP 502 responses. Investigate proxy and upstream health.',
      ],
      [
        'VPN connection fails for remote team',
        'Network',
        'High',
        'Open',
        'Several remote teammates report timeout errors while connecting to the company VPN.',
      ],
      [
        'Dashboard loading slowly on mobile',
        'Application',
        'Medium',
        'Open',
        'The analytics dashboard takes several seconds longer to render on smaller devices.',
      ],
      [
        'Rotate staging environment keys',
        'Security',
        'High',
        'In Progress',
        'Rotate the staging environment access keys and update the affected service configuration.',
      ],
      [
        'Unable to access project workspace',
        'Access',
        'Medium',
        'Resolved',
        'A team member was unable to open their assigned workspace following a role update.',
      ],
      [
        'Database backup alert misconfigured',
        'Infrastructure',
        'High',
        'Open',
        'Scheduled database backup alerts are not reaching the incident response channel.',
      ],
      [
        'Update internal knowledge base link',
        'Other',
        'Low',
        'Closed',
        'The onboarding page linked to an outdated internal knowledge base article.',
      ],
      [
        'Authentication session expires early',
        'Application',
        'Medium',
        'In Progress',
        'Users are being prompted to sign in again earlier than expected.',
      ],
      [
        'SSO configuration needs review',
        'Security',
        'High',
        'Open',
        'Review the single sign-on settings for users in the engineering workspace.',
      ],
      [
        'Intermittent DNS resolution errors',
        'Network',
        'Critical',
        'Resolved',
        'DNS requests intermittently failed for internal resources during the morning.',
      ],
      [
        'Add read access to reporting database',
        'Access',
        'Low',
        'Open',
        'The reporting team needs read-only access to the analytics database.',
      ],
      [
        'Notification service delivery lag',
        'Application',
        'Low',
        'Closed',
        'Notifications arrived later than expected; queue settings have been reviewed.',
      ],
    ];
    for (const [i, [title, category, priority, status, description]] of records.entries()) {
      const date = new Date(Date.now() - i * 5 * 60 * 60 * 1000);
      await Ticket.updateOne(
        { code: `RH-${1048 - i}` },
        {
          $setOnInsert: {
            code: `RH-${1048 - i}`,
            title,
            category,
            priority,
            status,
            description,
            createdBy: admin._id,
            assignee: status === 'Open' ? null : admin._id,
            comments: [],
            activity: [{ actor: admin._id, action: 'Created this ticket', at: date }],
            createdAt: date,
            updatedAt: date,
          },
        },
        { upsert: true, timestamps: false, runValidators: true },
      );
    }
    console.log('12 fictional sample tickets are ready.');
  }
} finally {
  await mongoose.disconnect();
}
