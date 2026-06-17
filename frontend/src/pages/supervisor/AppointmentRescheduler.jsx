import { useState } from 'react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import ErrorMessage from '../../components/shared/ErrorMessage';
import StatusBadge from '../../components/shared/StatusBadge';
import FormField from '../../components/forms/FormField';
import { reschedulerService } from '../../services/reschedulerService';
import { appointmentService } from '../../services/appointmentService';
import { getApiError } from '../../services/api';

export default function AppointmentRescheduler() {
  const [form, setForm] = useState({
    doctorId: '',
    affectedStartTime: '',
    affectedEndTime: '',
    preferredStartTime: '',
    reason: ''
  });
  const [preview, setPreview] = useState(null);
  const [detailsByAppointment, setDetailsByAppointment] = useState({});
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function createPreview(event) {
    event.preventDefault();
    setError('');
    setConfirmation(null);
    setLoading(true);
    try {
      const payload = {
        ...form,
        affectedStartTime: new Date(form.affectedStartTime).toISOString(),
        affectedEndTime: new Date(form.affectedEndTime).toISOString(),
        preferredStartTime: form.preferredStartTime ? new Date(form.preferredStartTime).toISOString() : undefined,
        sameDoctorOnly: true
      };
      const result = await reschedulerService.preview(payload);
      setPreview(result);
      setSelectedAppointmentId(result.suggestions?.[0]?.appointmentId || '');
      const detailEntries = await Promise.all(
        (result.suggestions || []).map(async (item) => {
          try {
            const detail = await appointmentService.getAppointment(item.appointmentId);
            return [item.appointmentId, detail];
          } catch {
            return [item.appointmentId, null];
          }
        })
      );
      setDetailsByAppointment(Object.fromEntries(detailEntries));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function executePlan() {
    if (!preview?.planId) return;
    setError('');
    setLoading(true);
    try {
      const result = await reschedulerService.execute(preview.planId);
      setConfirmation(result);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  const rows = preview?.suggestions || [];
  const selected = rows.find((row) => row.appointmentId === selectedAppointmentId);

  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />
      {confirmation && (
        <div className="rounded-clinic border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">
          Reschedule batch {confirmation.batchId} completed for {confirmation.rescheduledAppointments} appointments.
        </div>
      )}
      <Card title="Appointment Rescheduler">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={createPreview}>
          <FormField label="Doctor ID">
            <input className="clinic-input" required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} />
          </FormField>
          <FormField label="Reason">
            <input className="clinic-input" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </FormField>
          <FormField label="Affected start">
            <input className="clinic-input" type="datetime-local" required value={form.affectedStartTime} onChange={(e) => setForm({ ...form, affectedStartTime: e.target.value })} />
          </FormField>
          <FormField label="Affected end">
            <input className="clinic-input" type="datetime-local" required value={form.affectedEndTime} onChange={(e) => setForm({ ...form, affectedEndTime: e.target.value })} />
          </FormField>
          <FormField label="New date preference">
            <input className="clinic-input" type="datetime-local" value={form.preferredStartTime} onChange={(e) => setForm({ ...form, preferredStartTime: e.target.value })} />
          </FormField>
          <div className="flex items-end">
            <Button disabled={loading}>{loading ? 'Checking' : 'List affected appointments'}</Button>
          </div>
        </form>
      </Card>
      <Card title="Affected Appointments">
        <DataTable rows={rows} emptyTitle="No affected appointments loaded" columns={[
          { key: 'select', label: 'Select', render: (row) => <input type="radio" checked={selectedAppointmentId === row.appointmentId} onChange={() => setSelectedAppointmentId(row.appointmentId)} /> },
          { key: 'appointmentId', label: 'Appointment ID' },
          { key: 'patientName', label: 'Patient Name', render: (row) => {
            const detail = detailsByAppointment[row.appointmentId];
            return detail?.patient ? `${detail.patient.firstName} ${detail.patient.lastName}` : '-';
          } },
          { key: 'doctorName', label: 'Doctor Name', render: (row) => {
            const detail = detailsByAppointment[row.appointmentId];
            return detail?.doctor ? `Dr. ${detail.doctor.firstName} ${detail.doctor.lastName}` : row.newDoctorId;
          } },
          { key: 'priorityNumber', label: 'Priority' },
          { key: 'oldStartTime', label: 'Old Date', render: (row) => row.oldStartTime ? new Date(row.oldStartTime).toLocaleString() : '-' },
          { key: 'newStartTime', label: 'New Date', render: (row) => row.newStartTime ? new Date(row.newStartTime).toLocaleString() : 'Unresolved' },
          { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.newStartTime ? 'RESCHEDULED' : 'PENDING'} /> }
        ]} />
      </Card>
      {selected && (
        <Card title="Selected Appointment">
          <div className="grid gap-4 md:grid-cols-4">
            <Info label="Patient Name" value={detailsByAppointment[selected.appointmentId]?.patient ? `${detailsByAppointment[selected.appointmentId].patient.firstName} ${detailsByAppointment[selected.appointmentId].patient.lastName}` : '-'} />
            <Info label="Doctor Name" value={detailsByAppointment[selected.appointmentId]?.doctor ? `Dr. ${detailsByAppointment[selected.appointmentId].doctor.firstName} ${detailsByAppointment[selected.appointmentId].doctor.lastName}` : selected.newDoctorId} />
            <Info label="Old Date" value={selected.oldStartTime ? new Date(selected.oldStartTime).toLocaleString() : '-'} />
            <Info label="New Date" value={selected.newStartTime ? new Date(selected.newStartTime).toLocaleString() : 'Unresolved'} />
          </div>
          <div className="mt-5">
            <Button disabled={loading || !preview?.planId} onClick={executePlan}>Trigger Reschedule</Button>
          </div>
        </Card>
      )}
      <Card title="Reschedule History">
        <DataTable rows={confirmation ? [confirmation] : []} emptyTitle="No reschedule history in this session" columns={[
          { key: 'batchId', label: 'Batch ID' },
          { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
          { key: 'rescheduledAppointments', label: 'Appointments' }
        ]} />
      </Card>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
