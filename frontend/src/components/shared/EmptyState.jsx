export default function EmptyState({ title = 'No records found', description = 'There is nothing to show yet.' }) {
  return (
    <div className="rounded-clinic border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}
