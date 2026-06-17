import { useState } from 'react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { doctorService } from '../../services/doctorService';
import { getApiError } from '../../services/api';

export default function SupervisorDoctorAvailability() {
  const [doctorId, setDoctorId] = useState('');
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ startTime: '', endTime: '', type: 'AVAILABLE', reason: '' });
  const [error, setError] = useState('');

  async function loadSlots(event) {
    event?.preventDefault();
    if (!doctorId) return;
    setError('');
    try {
      setSlots(await doctorService.getAvailability(doctorId));
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function saveSlot(event) {
    event.preventDefault();
    setError('');
    try {
      const payload = {
        doctorId,
        ...form,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString()
      };
      if (form.type === 'AVAILABLE') await doctorService.createAvailability(payload);
      else await doctorService.markUnavailable(payload);
      await loadSlots();
      setForm({ startTime: '', endTime: '', type: 'AVAILABLE', reason: '' });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />
      <Card title="Doctor Availability Management">
        <form className="grid gap-4 md:grid-cols-[1fr_auto]" onSubmit={loadSlots}>
          <FormField label="Doctor ID">
            <input className="clinic-input" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} />
          </FormField>
          <div className="flex items-end">
            <Button>Load Schedule</Button>
          </div>
        </form>
      </Card>
      <Card title="Create Schedule / Leave">
        <form className="grid gap-4 md:grid-cols-5" onSubmit={saveSlot}>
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
              <option value="EMERGENCY">Emergency</option>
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
      <Card title="Doctor Schedule">
        <DataTable rows={slots} emptyTitle="No schedule loaded" columns={[
          { key: 'startTime', label: 'Start', render: (row) => new Date(row.startTime).toLocaleString() },
          { key: 'endTime', label: 'End', render: (row) => new Date(row.endTime).toLocaleString() },
          { key: 'type', label: 'Type' },
          { key: 'status', label: 'Status' },
          { key: 'action', label: 'Action', render: (row) => <Button variant="danger" onClick={async () => { await doctorService.deleteAvailability(row.id); await loadSlots(); }}>Delete</Button> }
        ]} />
      </Card>
    </div>
  );
}
