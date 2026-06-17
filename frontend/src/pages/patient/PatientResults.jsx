import Card from '../../components/shared/Card';
import DataTable from '../../components/shared/DataTable';
import Loading from '../../components/shared/Loading';
import ErrorMessage from '../../components/shared/ErrorMessage';
import { useAsync } from '../../hooks/useAsync';
import { consultationService } from '../../services/consultationService';

export default function PatientResults() {
  const { data, loading, error } = useAsync(() => consultationService.list(), []);
  if (loading) return <Loading label="Loading consultation results" />;
  return (
    <Card title="Consultation Results">
      <ErrorMessage message={error} />
      <DataTable
        rows={data || []}
        emptyTitle="No consultation results found"
        columns={[
          { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleString() },
          { key: 'doctorId', label: 'Doctor ID' },
          { key: 'status', label: 'Status' }
        ]}
      />
    </Card>
  );
}
