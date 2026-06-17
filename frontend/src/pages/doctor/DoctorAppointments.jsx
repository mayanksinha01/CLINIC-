import { useState } from 'react';
import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import Button from '../../components/shared/Button';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import StatusBadge from '../../components/shared/StatusBadge';
import FormField from '../../components/forms/FormField';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';
import { consultationService } from '../../services/consultationService';
import { prescriptionService } from '../../services/prescriptionService';
import { getApiError } from '../../services/api';

export default function DoctorAppointments() {
  const appointments = useAsync(() => appointmentService.listAppointments(), []);
  const [selected, setSelected] = useState(null);
  const [consultation, setConsultation] = useState({ notes: '', diagnosis: '', treatmentNotes: '' });
  const [prescription, setPrescription] = useState({ medications: [{ name: '', dosage: '', frequency: '', durationDays: 7 }], instructions: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function saveConsultation(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const result = await consultationService.create({ appointmentId: selected.id, ...consultation, status: 'COMPLETED' });
      if (prescription.medications[0].name) {
        await prescriptionService.create({ consultationId: result.id, medications: prescription.medications, instructions: prescription.instructions });
      }
      setMessage('Consultation saved successfully.');
      setSelected(null);
      await appointments.execute();
    } catch (err) {
      setError(getApiError(err));
    }
  }

  if (appointments.loading) return <Loading label="Loading appointments" />;

  return (
    <div className="space-y-6">
      <ErrorMessage message={appointments.error || error} />
      {message && <div className="rounded-clinic border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">{message}</div>}
      <Card title="Appointments">
        <DataTable
          rows={appointments.data || []}
          emptyTitle="No appointments found"
          columns={[
            { key: 'patient', label: 'Patient', render: (row) => row.patient ? `${row.patient.firstName} ${row.patient.lastName}` : row.patientId },
            { key: 'startTime', label: 'Date', render: (row) => new Date(row.startTime).toLocaleString() },
            { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            { key: 'action', label: 'Consultation', render: (row) => <Button variant="secondary" onClick={() => setSelected(row)}>Add Notes</Button> }
          ]}
        />
      </Card>
      {selected && (
        <Card title="Complete Consultation">
          <form className="space-y-4" onSubmit={saveConsultation}>
            <FormField label="Notes">
              <textarea className="clinic-input min-h-24" required value={consultation.notes} onChange={(e) => setConsultation({ ...consultation, notes: e.target.value })} />
            </FormField>
            <FormField label="Diagnosis">
              <textarea className="clinic-input min-h-20" required value={consultation.diagnosis} onChange={(e) => setConsultation({ ...consultation, diagnosis: e.target.value })} />
            </FormField>
            <FormField label="Treatment notes">
              <textarea className="clinic-input min-h-20" value={consultation.treatmentNotes} onChange={(e) => setConsultation({ ...consultation, treatmentNotes: e.target.value })} />
            </FormField>
            <div className="grid gap-4 md:grid-cols-4">
              <FormField label="Medicine">
                <input className="clinic-input" value={prescription.medications[0].name} onChange={(e) => setPrescription({ ...prescription, medications: [{ ...prescription.medications[0], name: e.target.value }] })} />
              </FormField>
              <FormField label="Dosage">
                <input className="clinic-input" value={prescription.medications[0].dosage} onChange={(e) => setPrescription({ ...prescription, medications: [{ ...prescription.medications[0], dosage: e.target.value }] })} />
              </FormField>
              <FormField label="Frequency">
                <input className="clinic-input" value={prescription.medications[0].frequency} onChange={(e) => setPrescription({ ...prescription, medications: [{ ...prescription.medications[0], frequency: e.target.value }] })} />
              </FormField>
              <FormField label="Days">
                <input className="clinic-input" type="number" min="1" value={prescription.medications[0].durationDays} onChange={(e) => setPrescription({ ...prescription, medications: [{ ...prescription.medications[0], durationDays: Number(e.target.value) }] })} />
              </FormField>
            </div>
            <FormField label="Prescription instructions">
              <input className="clinic-input" value={prescription.instructions} onChange={(e) => setPrescription({ ...prescription, instructions: e.target.value })} />
            </FormField>
            <div className="flex gap-3">
              <Button>Save Consultation</Button>
              <Button type="button" variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
