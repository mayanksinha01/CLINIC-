import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';

export default function FollowUp() {
  const { data, loading, error } = useAsync(() => appointmentService.listAppointments(), []);
  if (loading) return <Loading label="Loading follow-ups" />;
  const followUps = (data || []).filter((item) => ['COMPLETED', 'RESCHEDULED', 'CONFIRMED'].includes(item.status));
  return (
    <Card title="Appointment Follow-Up">
      <ErrorMessage message={error} />
      <DataTable
        rows={followUps}
        emptyTitle="No follow-up appointments found"
        columns={[
          { key: 'startTime', label: 'Date', render: (row) => new Date(row.startTime).toLocaleString() },
          { key: 'doctor', label: 'Doctor', render: (row) => row.doctor ? `Dr. ${row.doctor.firstName} ${row.doctor.lastName}` : row.doctorId },
          { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
        ]}
      />
    </Card>
  );
}
