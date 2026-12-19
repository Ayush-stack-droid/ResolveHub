// Shared ticket business rules
export {
  STATUSES,
  PRIORITIES,
  CATEGORIES,
  TRANSITIONS,
} from '../../../shared/ticketRules.js';

// Frontend-specific status colors
export const statusColor = {
  Open: '#e2a742',
  'In Progress': '#537ac7',
  Resolved: '#298c79',
  Closed: '#8b9aab',
};

// Generate user initials
export const initials = (name) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

// Format date
export const dateLabel = (date) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));

// Format date and time
export const dateTime = (date) =>
  new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));