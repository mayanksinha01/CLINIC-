import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  CalendarClock,
  ClipboardList,
  FileClock,
  FileText,
  History,
  LayoutDashboard,
  Stethoscope,
  User,
  Users,
  CalendarPlus,
  RefreshCcw
} from 'lucide-react';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import { ROLES } from '../utils/roles';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import PatientDashboard from '../pages/patient/PatientDashboard';
import BookAppointment from '../pages/patient/BookAppointment';
import PatientResults from '../pages/patient/PatientResults';
import MedicalHistory from '../pages/patient/MedicalHistory';
import PatientProfile from '../pages/patient/PatientProfile';
import FollowUp from '../pages/patient/FollowUp';
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import DoctorAppointments from '../pages/doctor/DoctorAppointments';
import DoctorPatients from '../pages/doctor/DoctorPatients';
import DoctorAvailability from '../pages/doctor/DoctorAvailability';
import DoctorProfile from '../pages/doctor/DoctorProfile';
import SupervisorAppointments from '../pages/supervisor/SupervisorAppointments';
import AppointmentRescheduler from '../pages/supervisor/AppointmentRescheduler';
import SupervisorDoctorAvailability from '../pages/supervisor/SupervisorDoctorAvailability';
import Analytics from '../pages/supervisor/Analytics';
import NotFound from '../pages/NotFound';
import Unauthorized from '../pages/Unauthorized';

const patientNav = [
  { label: 'Dashboard', to: '/patient', icon: LayoutDashboard, end: true },
  { label: 'Book Appointment', to: '/patient/book-appointment', icon: CalendarPlus },
  { label: 'Results', to: '/patient/results', icon: ClipboardList },
  { label: 'Medical History', to: '/patient/medical-history', icon: FileText },
  { label: 'Profile', to: '/patient/profile', icon: User },
  { label: 'Follow-Up', to: '/patient/follow-up', icon: FileClock }
];

const doctorNav = [
  { label: 'Dashboard', to: '/doctor', icon: LayoutDashboard, end: true },
  { label: 'Appointments', to: '/doctor/appointments', icon: CalendarClock },
  { label: 'Patients', to: '/doctor/patients', icon: Users },
  { label: 'Availability', to: '/doctor/availability', icon: Stethoscope },
  { label: 'Profile', to: '/doctor/profile', icon: User }
];

const supervisorNav = [
  { label: 'Current Appointments', to: '/supervisor', icon: CalendarClock, end: true },
  { label: 'Appointment Rescheduler', to: '/supervisor/rescheduler', icon: RefreshCcw },
  { label: 'Doctor Availability', to: '/supervisor/doctor-availability', icon: Stethoscope },
  { label: 'Analytics', to: '/supervisor/analytics', icon: BarChart3 }
];

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route element={<ProtectedRoute allowedRoles={[ROLES.PATIENT]} />}>
        <Route path="/patient" element={<DashboardLayout title="Patient Dashboard" navItems={patientNav} />}>
          <Route index element={<PatientDashboard />} />
          <Route path="book-appointment" element={<BookAppointment />} />
          <Route path="results" element={<PatientResults />} />
          <Route path="medical-history" element={<MedicalHistory />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="follow-up" element={<FollowUp />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.DOCTOR]} />}>
        <Route path="/doctor" element={<DashboardLayout title="Doctor Dashboard" navItems={doctorNav} />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="patients" element={<DoctorPatients />} />
          <Route path="availability" element={<DoctorAvailability />} />
          <Route path="profile" element={<DoctorProfile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]} />}>
        <Route path="/supervisor" element={<DashboardLayout title="Supervisor Dashboard" navItems={supervisorNav} />}>
          <Route index element={<SupervisorAppointments />} />
          <Route path="rescheduler" element={<AppointmentRescheduler />} />
          <Route path="doctor-availability" element={<SupervisorDoctorAvailability />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
