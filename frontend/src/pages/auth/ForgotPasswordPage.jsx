import { Link } from 'react-router-dom';
import { useState } from 'react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/shared/Button';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { authService } from '../../services/authService';
import { getApiError } from '../../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const result = await authService.forgotPassword(email);
      setMessage(result.message || 'If the account exists, reset instructions will be sent.');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-xl font-bold text-slate-900">Forgot Password</h2>
      <p className="mt-1 text-sm text-slate-500">Enter your email to request reset instructions.</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <ErrorMessage message={error} />
        {message && <div className="rounded-clinic border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">{message}</div>}
        <FormField label="Email">
          <input className="clinic-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <Button className="w-full" disabled={loading}>{loading ? 'Sending' : 'Send reset link'}</Button>
      </form>
      <Link className="mt-5 block text-center text-sm font-medium text-primary" to="/login">Back to login</Link>
    </AuthLayout>
  );
}
