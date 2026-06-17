import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { useAsync } from '../../hooks/useAsync';
import { medicalRecordService } from '../../services/medicalRecordService';
import { prescriptionService } from '../../services/prescriptionService';
import { getApiError } from '../../services/api';

export default function MedicalHistory() {
  const records = useAsync(() => medicalRecordService.getHistory(), []);
  const prescriptions = useAsync(() => prescriptionService.list(), []);
  const [form, setForm] = useState({ title: '', recordType: 'REPORT', file: null });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function uploadDocument(event) {
    event.preventDefault();
    if (!form.file) return;
    setUploading(true);
    setError('');
    try {
      const intent = await medicalRecordService.createUploadIntent({
        recordType: form.recordType,
        title: form.title,
        fileName: form.file.name,
        contentType: form.file.type,
        sizeBytes: form.file.size
      });
      await medicalRecordService.uploadToSignedUrl(intent.uploadUrl, form.file, intent.requiredHeaders);
      setForm({ title: '', recordType: 'REPORT', file: null });
      await records.execute();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setUploading(false);
    }
  }

  async function download(id) {
    const result = await medicalRecordService.downloadRecord(id);
    window.open(result.downloadUrl, '_blank', 'noopener,noreferrer');
  }

  if (records.loading || prescriptions.loading) return <Loading label="Loading medical history" />;

  return (
    <div className="space-y-6">
      <ErrorMessage message={error || records.error || prescriptions.error} />
      <Card title="Upload Document">
        <form className="grid gap-4 md:grid-cols-[1fr_180px_1fr_auto]" onSubmit={uploadDocument}>
          <FormField label="Title">
            <input className="clinic-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <FormField label="Type">
            <select className="clinic-input" value={form.recordType} onChange={(e) => setForm({ ...form, recordType: e.target.value })}>
              <option value="REPORT">Report</option>
              <option value="SCAN">Scan</option>
              <option value="PRESCRIPTION">Prescription</option>
              <option value="HISTORY">History</option>
              <option value="LAB_RESULT">Lab Result</option>
            </select>
          </FormField>
          <FormField label="File">
            <input className="clinic-input" type="file" accept="application/pdf,image/jpeg,image/png" required onChange={(e) => setForm({ ...form, file: e.target.files?.[0] })} />
          </FormField>
          <div className="flex items-end">
            <Button disabled={uploading}><Upload size={18} /> {uploading ? 'Uploading' : 'Upload'}</Button>
          </div>
        </form>
      </Card>
      <Card title="Uploaded Reports">
        <DataTable
          rows={records.data || []}
          emptyTitle="No uploaded reports"
          columns={[
            { key: 'title', label: 'Title' },
            { key: 'recordType', label: 'Type' },
            { key: 'createdAt', label: 'Uploaded', render: (row) => new Date(row.createdAt).toLocaleDateString() },
            { key: 'action', label: 'Download', render: (row) => <Button variant="secondary" onClick={() => download(row.id)}><Download size={16} /> Download</Button> }
          ]}
        />
      </Card>
      <Card title="Prescriptions">
        <DataTable
          rows={prescriptions.data || []}
          emptyTitle="No prescriptions found"
          columns={[
            { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() },
            { key: 'doctorId', label: 'Doctor ID' },
            { key: 'id', label: 'Prescription ID' }
          ]}
        />
      </Card>
    </div>
  );
}
