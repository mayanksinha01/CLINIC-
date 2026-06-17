import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/shared/Button';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../services/api';
import { getDefaultRoute } from '../../utils/roles';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(form);
      navigate(getDefaultRoute(result.user.role), { replace: true });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-xl font-bold text-slate-900">Login</h2>
      <p className="mt-1 text-sm text-slate-500">Access your clinic dashboard.</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <ErrorMessage message={error} />
        <FormField label="Email">
          <input className="clinic-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </FormField>
        <FormField label="Password">
          <input className="clinic-input" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </FormField>
        <Button className="w-full" disabled={loading}>{loading ? 'Logging in' : 'Login'}</Button>
      </form>
      <div className="mt-5 flex items-center justify-between text-sm">
        <Link className="font-medium text-primary" to="/forgot-password">Forgot password?</Link>
        <Link className="font-medium text-primary" to="/register">Create account</Link>
      </div>
    </AuthLayout>
  );
}
