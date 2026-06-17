export default function ErrorMessage({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-clinic border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
      {message}
    </div>
  );
}
