export const STATUSES = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
];

export const PRIORITIES = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const CATEGORIES = [
  'Infrastructure',
  'Network',
  'Application',
  'Security',
  'Access',
  'Other',
];

export const TRANSITIONS = {
  Open: ['In Progress', 'Resolved', 'Closed'],
  'In Progress': ['Open', 'Resolved', 'Closed'],
  Resolved: ['In Progress', 'Closed'],
  Closed: ['Open'],
};