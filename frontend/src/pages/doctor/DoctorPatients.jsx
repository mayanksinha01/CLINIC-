import { useState } from 'react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { consultationService } from '../../services/consultationService';
import { medicalRecordService } from '../../services/medicalRecordService';
import { prescriptionService } from '../../services/prescriptionService';
import { getApiError } from '../../services/api';

export default function DoctorPatients() {
  const [patientId, setPatientId] = useState('');
  const [consultations, setConsultations] = useState([]);
  const [records, setRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [error, setError] = useState('');

  async function loadPatient(event) {
    event.preventDefault();
    setError('');
    try {
      const [nextConsultations, nextRecords, nextPrescriptions] = await Promise.all([
        consultationService.list(patientId),
        medicalRecordService.getHistory(patientId),
        prescriptionService.list(patientId)
      ]);
      setConsultations(nextConsultations);
      setRecords(nextRecords);
      setPrescriptions(nextPrescriptions);
    } catch (err) {
      setError(getApiError(err));
    }
  }

  return (
    <div className="space-y-6">
      <Card title="Find Patient History">
        <form className="grid gap-4 md:grid-cols-[1fr_auto]" onSubmit={loadPatient}>
          <FormField label="Patient ID">
            <input className="clinic-input" required value={patientId} onChange={(e) => setPatientId(e.target.value)} />
          </FormField>
          <div className="flex items-end">
            <Button>Load History</Button>
          </div>
        </form>
      </Card>
      <ErrorMessage message={error} />
      <Card title="Consultation History">
        <DataTable rows={consultations} emptyTitle="No consultation history" columns={[
          { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleString() },
          { key: 'status', label: 'Status' }
        ]} />
      </Card>
      <Card title="Uploaded Documents">
        <DataTable rows={records} emptyTitle="No uploaded documents" columns={[
          { key: 'title', label: 'Title' },
          { key: 'recordType', label: 'Type' },
          { key: 'createdAt', label: 'Uploaded', render: (row) => new Date(row.createdAt).toLocaleDateString() }
        ]} />
      </Card>
      <Card title="Prescriptions">
        <DataTable rows={prescriptions} emptyTitle="No prescriptions" columns={[
          { key: 'id', label: 'Prescription ID' },
          { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() }
        ]} />
      </Card>
    </div>
  );
}
