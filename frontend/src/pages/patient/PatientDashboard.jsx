import { CalendarClock, FileText, Pill } from 'lucide-react';
import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import StatusBadge from '../../components/shared/StatusBadge';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';
import { patientService } from '../../services/patientService';
import { medicalRecordService } from '../../services/medicalRecordService';

export default function PatientDashboard() {
  const appointments = useAsync(() => appointmentService.listAppointments(), []);
  const prescriptions = useAsync(() => patientService.getPrescriptions(), []);
  const records = useAsync(() => medicalRecordService.getHistory(), []);

  if (appointments.loading || prescriptions.loading || records.loading) return <Loading label="Loading dashboard" />;

  const upcoming = (appointments.data || []).filter((item) => new Date(item.startTime) >= new Date()).slice(0, 5);

  return (
    <div className="space-y-6">
      <ErrorMessage message={appointments.error || prescriptions.error || records.error} />
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={CalendarClock} label="Upcoming appointments" value={upcoming.length} />
        <MetricCard icon={Pill} label="Recent prescriptions" value={(prescriptions.data || []).length} />
        <MetricCard icon={FileText} label="Uploaded reports" value={(records.data || []).length} />
      </div>
      <Card title="Upcoming Appointments">
        <DataTable
          rows={upcoming}
          emptyTitle="No upcoming appointments"
          columns={[
            { key: 'doctor', label: 'Doctor', render: (row) => row.doctor ? `Dr. ${row.doctor.firstName} ${row.doctor.lastName}` : row.doctorId },
            { key: 'startTime', label: 'Date', render: (row) => new Date(row.startTime).toLocaleString() },
            { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
          ]}
        />
      </Card>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="clinic-card p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-clinic bg-secondary text-primary">
          <Icon size={22} />
        </span>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
