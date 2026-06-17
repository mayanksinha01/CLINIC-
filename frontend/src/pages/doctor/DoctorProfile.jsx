import Card from '../../components/shared/Card';
import { useAuth } from '../../context/AuthContext';

export default function DoctorProfile() {
  const { user } = useAuth();
  const doctor = user?.profile?.doctor;
  return (
    <Card title="Doctor Profile">
      <dl className="grid gap-4 md:grid-cols-2">
        <Info label="Email" value={user?.email} />
        <Info label="Doctor ID" value={user?.doctorId} />
        <Info label="Name" value={doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : '-'} />
        <Info label="Specialization" value={doctor?.specialization || '-'} />
      </dl>
    </Card>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium text-slate-900">{value || '-'}</dd>
    </div>
  );
}
