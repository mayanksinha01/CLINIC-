import { useState } from 'react';
import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import FormField from '../../components/forms/FormField';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';

export default function SupervisorAppointments() {
  const { data, loading, error } = useAsync(() => appointmentService.listAppointments(), []);
  const [status, setStatus] = useState('');
  if (loading) return <Loading label="Loading appointments" />;

  const rows = (data || []).filter((item) => !status || item.status === status);

  return (
    <div className="space-y-6">
      <Card title="Filter Appointments">
        <div className="max-w-xs">
          <FormField label="Status">
            <select className="clinic-input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="RESCHEDULED">Rescheduled</option>
            </select>
          </FormField>
        </div>
      </Card>
      <Card title="Current Appointments">
        <ErrorMessage message={error} />
        <DataTable rows={rows} emptyTitle="No appointments found" columns={[
          { key: 'patient', label: 'Patient', render: (row) => row.patient ? `${row.patient.firstName} ${row.patient.lastName}` : row.patientId },
          { key: 'doctor', label: 'Doctor', render: (row) => row.doctor ? `Dr. ${row.doctor.firstName} ${row.doctor.lastName}` : row.doctorId },
          { key: 'startTime', label: 'Date', render: (row) => new Date(row.startTime).toLocaleString() },
          { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
        ]} />
      </Card>
    </div>
  );
}
