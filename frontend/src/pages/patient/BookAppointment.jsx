import { useState } from 'react';
import { Search } from 'lucide-react';
import Card from '../../components/shared/Card';
import Button from '../../components/shared/Button';
import DataTable from '../../components/shared/DataTable';
import ErrorMessage from '../../components/shared/ErrorMessage';
import Loading from '../../components/shared/Loading';
import FormField from '../../components/forms/FormField';
import { doctorService } from '../../services/doctorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiError } from '../../services/api';

export default function BookAppointment() {
  const [search, setSearch] = useState({ q: '', specialization: '' });
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [booking, setBooking] = useState({ startTime: '', reason: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function searchDoctors(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      setDoctors(await doctorService.searchDoctors(search));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadAvailability(doctor) {
    setSelectedDoctor(doctor);
    setBooking({ startTime: '', reason: '' });
    setError('');
    try {
      setAvailability(await doctorService.getAvailability(doctor.id || doctor.doctorId));
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function bookSlot(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await appointmentService.createAppointment({
        doctorId: selectedDoctor.id || selectedDoctor.doctorId,
        startTime: booking.startTime,
        reason: booking.reason
      });
      setMessage('Appointment booked successfully.');
      setBooking({ startTime: '', reason: '' });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  return (
    <div className="space-y-6">
      <Card title="Search Doctor">
        <form className="grid gap-4 md:grid-cols-[1fr_1fr_auto]" onSubmit={searchDoctors}>
          <FormField label="Doctor name">
            <input className="clinic-input" value={search.q} onChange={(e) => setSearch({ ...search, q: e.target.value })} />
          </FormField>
          <FormField label="Specialization">
            <input className="clinic-input" value={search.specialization} onChange={(e) => setSearch({ ...search, specialization: e.target.value })} />
          </FormField>
          <div className="flex items-end">
            <Button disabled={loading}><Search size={18} /> Search</Button>
          </div>
        </form>
      </Card>
      <ErrorMessage message={error} />
      {message && <div className="rounded-clinic border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">{message}</div>}
      {loading ? <Loading /> : (
        <Card title="Doctors">
          <DataTable
            rows={doctors}
            emptyTitle="Search doctors to book an appointment"
            columns={[
              { key: 'name', label: 'Doctor', render: (row) => `Dr. ${row.firstName || ''} ${row.lastName || ''}` },
              { key: 'specialization', label: 'Specialization' },
              { key: 'action', label: 'Action', render: (row) => <Button variant="secondary" onClick={() => loadAvailability(row)}>View Availability</Button> }
            ]}
          />
        </Card>
      )}
      {selectedDoctor && (
        <Card title={`Book Slot - Dr. ${selectedDoctor.firstName} ${selectedDoctor.lastName}`}>
          <div className="mb-4">
            <DataTable
              rows={availability}
              emptyTitle="No availability found"
              columns={[
                { key: 'startTime', label: 'Start', render: (row) => new Date(row.startTime).toLocaleString() },
                { key: 'endTime', label: 'End', render: (row) => new Date(row.endTime).toLocaleString() },
                { key: 'type', label: 'Type' }
              ]}
            />
          </div>
          <form className="grid gap-4 md:grid-cols-[1fr_1fr_auto]" onSubmit={bookSlot}>
            <FormField label="Appointment date/time">
              <input className="clinic-input" type="datetime-local" required value={booking.startTime} onChange={(e) => setBooking({ ...booking, startTime: new Date(e.target.value).toISOString() })} />
            </FormField>
            <FormField label="Reason">
              <input className="clinic-input" required value={booking.reason} onChange={(e) => setBooking({ ...booking, reason: e.target.value })} />
            </FormField>
            <div className="flex items-end">
              <Button>Book Slot</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
