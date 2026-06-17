import { Link } from 'react-router-dom';
import Button from '../components/shared/Button';

export default function Unauthorized() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-appbg px-4">
      <div className="clinic-card max-w-md p-8 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-500">Your account does not have permission to view this area.</p>
        <Link to="/login" className="mt-6 inline-block">
          <Button>Back to login</Button>
        </Link>
      </div>
    </main>
  );
}
