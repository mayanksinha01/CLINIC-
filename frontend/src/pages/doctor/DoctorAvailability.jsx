import { useState } from 'react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { useAuth } from '../../context/AuthContext';
import { doctorService } from '../../services/doctorService';
import { getApiError } from '../../services/api';
import { useAsync } from '../../hooks/useAsync';

export default function DoctorAvailability() {
  const { user } = useAuth();
  const { data, loading, error, execute } = useAsync(() => doctorService.getAvailability(user.doctorId), [user.doctorId]);
  const [form, setForm] = useState({ startTime: '', endTime: '', type: 'AVAILABLE', reason: '' });
  const [submitError, setSubmitError] = useState('');

  async function save(event) {
    event.preventDefault();
    setSubmitError('');
    try {
      const payload = {
        ...form,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString()
      };
      if (form.type === 'AVAILABLE') await doctorService.createAvailability(payload);
      else await doctorService.markUnavailable(payload);
      setForm({ startTime: '', endTime: '', type: 'AVAILABLE', reason: '' });
      await execute();
    } catch (err) {
      setSubmitError(getApiError(err));
    }
  }

  return (
    <div className="space-y-6">
      <ErrorMessage message={error || submitError} />
      <Card title="Create Slot / Leave">
        <form className="grid gap-4 md:grid-cols-5" onSubmit={save}>
          <FormField label="Start">
            <input className="clinic-input" type="datetime-local" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </FormField>
          <FormField label="End">
            <input className="clinic-input" type="datetime-local" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </FormField>
          <FormField label="Type">
            <select className="clinic-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="AVAILABLE">Available</option>
              <option value="LEAVE">Leave</option>
              <option value="EMERGENCY">Emergency Leave</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </FormField>
          <FormField label="Reason">
            <input className="clinic-input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </FormField>
          <div className="flex items-end">
            <Button>Save</Button>
          </div>
        </form>
      </Card>
      <Card title="Manage Slots">
        {loading ? <p className="text-sm text-slate-500">Loading slots...</p> : (
          <DataTable rows={data || []} emptyTitle="No slots found" columns={[
            { key: 'startTime', label: 'Start', render: (row) => new Date(row.startTime).toLocaleString() },
            { key: 'endTime', label: 'End', render: (row) => new Date(row.endTime).toLocaleString() },
            { key: 'type', label: 'Type' },
            { key: 'status', label: 'Status' },
            { key: 'action', label: 'Action', render: (row) => <Button variant="danger" onClick={async () => { await doctorService.deleteAvailability(row.id); await execute(); }}>Delete</Button> }
          ]} />
        )}
      </Card>
    </div>
  );
}
