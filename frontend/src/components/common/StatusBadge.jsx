const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  Preparing: 'bg-orange-50 text-orange-700 border-orange-200',
  Ready: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Served: 'bg-teal-50 text-teal-700 border-teal-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reserved: 'bg-amber-50 text-amber-700 border-amber-200',
  Occupied: 'bg-red-50 text-red-700 border-red-200',
  Cleaning: 'bg-sky-50 text-sky-700 border-sky-200',
  Seated: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Refunded: 'bg-purple-50 text-purple-700 border-purple-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  'On Leave': 'bg-amber-50 text-amber-700 border-amber-200',
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Absent: 'bg-red-50 text-red-700 border-red-200',
  'Half-Day': 'bg-amber-50 text-amber-700 border-amber-200',
  Late: 'bg-orange-50 text-orange-700 border-orange-200',
  Leave: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}

