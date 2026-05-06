import React from 'react';

export default function StatusBadge({ status }) {
  const cls = status ? `badge badge-${status.toLowerCase()}` : 'badge';
  return <span className={cls}>{status}</span>;
}
