import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import StatusBadge from '../../components/shared/StatusBadge';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';

export default function DoctorDashboard() {
  const { data, loading, error } = useAsync(() => appointmentService.listAppointments(), []);
  if (loading) return <Loading label="Loading doctor dashboard" />;

  const today = new Date().toDateString();
  const appointments = data || [];
  const todaysAppointments = appointments.filter((item) => new Date(item.startTime).toDateString() === today);
  const upcoming = appointments.filter((item) => new Date(item.startTime) >= new Date()).slice(0, 8);

  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />
      <div className="grid gap-4 md:grid-cols-2">
        <Summary title="Today's appointments" value={todaysAppointments.length} />
        <Summary title="Upcoming appointments" value={upcoming.length} />
      </div>
      <Card title="Upcoming Appointments">
        <DataTable
          rows={upcoming}
          emptyTitle="No upcoming appointments"
          columns={[
            { key: 'patient', label: 'Patient', render: (row) => row.patient ? `${row.patient.firstName} ${row.patient.lastName}` : row.patientId },
            { key: 'startTime', label: 'Date', render: (row) => new Date(row.startTime).toLocaleString() },
            { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
          ]}
        />
      </Card>
    </div>
  );
}

function Summary({ title, value }) {
  return (
    <div className="clinic-card p-5">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
