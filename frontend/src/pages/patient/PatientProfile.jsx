import { useEffect, useState } from 'react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import Loading from '../../components/shared/Loading';
import { useAuth } from '../../context/AuthContext';
import { patientService } from '../../services/patientService';
import { getApiError } from '../../services/api';

export default function PatientProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', emergencyContact: '' });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const profile = await patientService.getMe();
        setForm({
          firstName: profile.patient?.firstName || '',
          lastName: profile.patient?.lastName || '',
          emergencyContact: profile.patient?.emergencyContact || ''
        });
      } catch (err) {
        setError(getApiError(err));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await patientService.updateProfile(form);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading label="Loading profile" />;

  return (
    <Card title="Patient Profile">
      <form className="max-w-2xl space-y-4" onSubmit={save}>
        <ErrorMessage message={error} />
        {message && <div className="rounded-clinic border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">{message}</div>}
        <FormField label="Email">
          <input className="clinic-input" value={user?.email || ''} disabled />
        </FormField>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="First name">
            <input className="clinic-input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </FormField>
          <FormField label="Last name">
            <input className="clinic-input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </FormField>
        </div>
        <FormField label="Emergency contact">
          <input className="clinic-input" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
        </FormField>
        <Button disabled={saving}>{saving ? 'Saving' : 'Update profile'}</Button>
      </form>
    </Card>
  );
}
