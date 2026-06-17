import { Activity } from 'lucide-react';

export default function AuthLayout({ children }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-appbg px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-clinic bg-primary text-white">
            <Activity size={24} />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Smart Clinic</h1>
            <p className="text-sm text-slate-500">Clinic appointment and records portal</p>
          </div>
        </div>
        <div className="clinic-card p-6">{children}</div>
      </div>
    </main>
  );
}
