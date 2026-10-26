// Utility functions

// Format relative time (e.g., "2 hours ago")
export function timeAgo(date) {
  const now = new Date();
  const d = new Date(date);
  const seconds = Math.floor((now - d) / 1000);

  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? 's' : ''} ago`;
    }
  }

  return 'Just now';
}

// Format date for display
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Format date with time
export function formatDateTime(date) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Get initials from name
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Get avatar color based on name hash
export function getAvatarColor(name) {
  const colors = ['blue', 'purple', 'green', 'amber'];
  let hash = 0;
  for (let i = 0; i < (name || '').length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

// Category display config
export const CATEGORIES = {
  interest: { label: 'Interest', color: 'blue', icon: '💡' },
  objection: { label: 'Objection', color: 'red', icon: '🚫' },
  pain_point: { label: 'Pain Point', color: 'amber', icon: '⚡' },
  commitment: { label: 'Commitment', color: 'green', icon: '🤝' },
  risk: { label: 'Risk', color: 'red', icon: '⚠️' },
  question: { label: 'Question', color: 'purple', icon: '❓' },
  decision_process: { label: 'Decision Process', color: 'cyan', icon: '🔄' },
  preference: { label: 'Preference', color: 'blue', icon: '⭐' },
  observation: { label: 'Observation', color: 'gray', icon: '👁️' },
};

// Channel display config
export const CHANNELS = {
  call: { label: 'Call', icon: '📞', className: 'channel-call' },
  meeting: { label: 'Meeting', icon: '🎥', className: 'channel-meeting' },
  email: { label: 'Email', icon: '✉️', className: 'channel-email' },
  chat: { label: 'Chat', icon: '💬', className: 'channel-chat' },
  transcript: { label: 'Transcript', icon: '📄', className: 'channel-transcript' },
};

// Status display config
export const STATUSES = {
  active: { label: 'Active', color: 'green' },
  resolved: { label: 'Resolved', color: 'blue' },
  superseded: { label: 'Superseded', color: 'amber' },
  contradicted: { label: 'Contradicted', color: 'red' },
};

// Prospect status config
export const PROSPECT_STATUSES = {
  active: { label: 'Active', color: 'green' },
  inactive: { label: 'Inactive', color: 'gray' },
  converted: { label: 'Converted', color: 'blue' },
  lost: { label: 'Lost', color: 'red' },
};

// Truncate text
export function truncate(text, maxLength = 120) {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '…';
}

// Confidence level
export function getConfidenceLevel(confidence) {
  if (confidence >= 80) return 'high';
  if (confidence >= 50) return 'medium';
  return 'low';
}

// Debounce
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Generate a simple unique ID (for client-side temp use)
export function generateId() {
  return Math.random().toString(36).substring(2, 15);
}
