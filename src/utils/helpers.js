import supabase from '../lib/supabase';

// Generate unique reference number
export async function generateRefNumber(prefix, table, column) {
  const year = new Date().getFullYear();
  let attempts = 0;
  while (attempts < 20) {
    const seq = String(Math.floor(1000 + Math.random() * 9000));
    const ref = `${prefix}-${year}-${seq}`;
    const { data } = await supabase.from(table).select('id').eq(column, ref).single();
    if (!data) return ref;
    attempts++;
  }
  throw new Error('Could not generate unique reference number');
}

export function formatCurrency(amount) {
  if (!amount || amount === 0) return 'Free';
  return `₱${parseFloat(amount).toFixed(2)}`;
}

export function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function formatTime(time) {
  if (!time) return '—';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
}

export const COMPLAINT_TYPES = [
  'Physical Assault', 'Verbal Abuse', 'Property Damage', 'Theft/Robbery',
  'Trespassing', 'Noise Disturbance', 'Domestic Dispute', 'Debt/Lending',
  'Estafa/Fraud', 'Threat/Intimidation', 'Harassment', 'Child Abuse',
  'Drug-Related', 'Illegal Gambling', 'Other'
];

export const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Separated', 'Annulled'];

export const SCHEDULE_OUTCOMES = [
  'Appeared-Rescheduled',
  'Did Not Appear-No Response',
  'Appeared-Resolved',
  'Resolved',
  'Escalated'
];

export const CONTINUE_OUTCOMES = ['Appeared-Rescheduled', 'Did Not Appear-No Response'];
export const TERMINAL_OUTCOMES = ['Appeared-Resolved', 'Resolved', 'Escalated'];

export function getStatusColor(status) {
  const colors = {
    Pending: '#f59e0b',
    Processing: '#3b82f6',
    Ready: '#10b981',
    Released: '#8b5cf6',
    Scheduled: '#3b82f6',
    Resolved: '#10b981',
    Escalated: '#8b5cf6',
  };
  return colors[status] || '#6b7280';
}

export function getStatusBg(status) {
  const colors = {
    Pending: 'bg-amber-100 text-amber-800',
    Processing: 'bg-blue-100 text-blue-800',
    Ready: 'bg-emerald-100 text-emerald-800',
    Released: 'bg-purple-100 text-purple-800',
    Scheduled: 'bg-blue-100 text-blue-800',
    Resolved: 'bg-emerald-100 text-emerald-800',
    Escalated: 'bg-purple-100 text-purple-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}
