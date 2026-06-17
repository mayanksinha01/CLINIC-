export default function Loading({ label = 'Loading' }) {
  return (
    <div className="flex min-h-40 items-center justify-center rounded-clinic border border-slate-200 bg-white text-sm text-slate-600">
      {label}...
    </div>
  );
}
