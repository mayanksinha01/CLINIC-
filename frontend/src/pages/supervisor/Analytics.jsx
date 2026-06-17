import { CalendarDays, RefreshCcw, Stethoscope, XCircle } from 'lucide-react';
import Card from '../../components/shared/Card';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import { useAsync } from '../../hooks/useAsync';
import { appointmentService } from '../../services/appointmentService';

export default function Analytics() {
  const { data, loading, error } = useAsync(() => appointmentService.listAppointments(), []);
  if (loading) return <Loading label="Loading analytics" />;
  const rows = data || [];
  const completed = rows.filter((item) => item.status === 'COMPLETED').length;
  const cancelled = rows.filter((item) => item.status === 'CANCELLED').length;
  const rescheduled = rows.filter((item) => item.status === 'RESCHEDULED').length;
  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />
      <div className="grid gap-4 md:grid-cols-4">
        <Metric icon={CalendarDays} label="Daily appointments" value={rows.length} />
        <Metric icon={Stethoscope} label="Completed visits" value={completed} />
        <Metric icon={RefreshCcw} label="Reschedules" value={rescheduled} />
        <Metric icon={XCircle} label="Cancellation rate" value={rows.length ? `${Math.round((cancelled / rows.length) * 100)}%` : '0%'} />
      </div>
      <Card title="Analytics Source">
        <p className="text-sm text-slate-600">Metrics are calculated from the appointment API response. If a dedicated analytics endpoint is added later, update the analytics service layer without changing page layout.</p>
      </Card>
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="clinic-card p-5">
      <Icon className="text-primary" size={22} />
      <p className="mt-3 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
