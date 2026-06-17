import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/shared/Button';

export default function DashboardLayout({ title, navItems }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-appbg">
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 transform border-r border-slate-200 bg-white transition md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-clinic bg-primary text-white">
            <Activity size={22} />
          </span>
          <div>
            <p className="font-bold text-slate-900">Smart Clinic</p>
            <p className="text-xs text-slate-500">{user?.role}</p>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-clinic px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-secondary text-primary' : 'text-slate-600 hover:bg-slate-50'
                }`
              }
              onClick={() => setOpen(false)}
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-4 left-3 right-3">
          <Button variant="ghost" className="w-full" onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </Button>
        </div>
      </aside>

      <div className="md:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-clinic border border-slate-200 p-2 md:hidden" onClick={() => setOpen(true)}>
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium text-slate-800">{user?.email}</p>
            <p className="text-xs text-slate-500">{user?.role}</p>
          </div>
        </header>
        <main className="px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
