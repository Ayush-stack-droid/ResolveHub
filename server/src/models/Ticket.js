import mongoose from 'mongoose';
import { STATUSES, PRIORITIES, CATEGORIES } from '../config/constants.js';
const reference = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };
const activitySchema = new mongoose.Schema(
  {
    actor: { ...reference, required: true },
    action: { type: String, required: true, maxlength: 500 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);
const commentSchema = new mongoose.Schema({
  author: { ...reference, required: true },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  at: { type: Date, default: Date.now },
});
const schema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
    category: { type: String, enum: CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Open' },
    createdBy: { ...reference, required: true },
    assignee: { ...reference, default: null },
    comments: { type: [commentSchema], default: [] },
    activity: { type: [activitySchema], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ createdBy: 1, createdAt: -1 });
schema.index({ status: 1, priority: 1, updatedAt: -1 });
export default mongoose.model('Ticket', schema);
