const colors = {
  CONFIRMED: 'bg-green-50 text-success',
  COMPLETED: 'bg-blue-50 text-primary',
  CANCELLED: 'bg-red-50 text-danger',
  RESCHEDULED: 'bg-amber-50 text-amber-700',
  PENDING: 'bg-slate-100 text-slate-700',
  ACTIVE: 'bg-green-50 text-success',
  QUEUED: 'bg-slate-100 text-slate-700',
  SENT: 'bg-green-50 text-success',
  FAILED: 'bg-red-50 text-danger'
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] || 'bg-slate-100 text-slate-700'}`}>
      {status || 'UNKNOWN'}
    </span>
  );
}
