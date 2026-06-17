export default function FormField({ label, error, children }) {
  return (
    <label className="block">
      <span className="clinic-label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}
