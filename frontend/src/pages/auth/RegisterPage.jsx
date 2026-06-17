import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/shared/Button';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../services/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    email: '',
    password: '',
    phone: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-xl font-bold text-slate-900">Patient Registration</h2>
      <p className="mt-1 text-sm text-slate-500">Create a patient account.</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <ErrorMessage message={error} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="First name">
            <input className="clinic-input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </FormField>
          <FormField label="Last name">
            <input className="clinic-input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </FormField>
        </div>
        <FormField label="Email">
          <input className="clinic-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </FormField>
        <FormField label="Password">
          <input className="clinic-input" type="password" minLength={12} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Date of birth">
            <input className="clinic-input" type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
          </FormField>
          <FormField label="Gender">
            <select className="clinic-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">Select</option>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
              <option value="OTHER">Other</option>
            </select>
          </FormField>
        </div>
        <FormField label="Phone">
          <input className="clinic-input" placeholder="+15551234567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </FormField>
        <Button className="w-full" disabled={loading}>{loading ? 'Creating account' : 'Register'}</Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-500">
        Already registered? <Link className="font-medium text-primary" to="/login">Login</Link>
      </p>
    </AuthLayout>
  );
}
