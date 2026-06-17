import { Navigate, Outlet } from 'react-router-dom';
import Loading from '../components/shared/Loading';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, initializing } = useAuth();

  if (initializing) return <Loading label="Checking session" />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles?.length && !allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  return <Outlet />;
}
