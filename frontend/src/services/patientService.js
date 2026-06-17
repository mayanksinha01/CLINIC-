import api from './api';

export const patientService = {
  getMe() {
    return api.get('/users/me').then((res) => res.data);
  },
  updateProfile(payload) {
    return api.patch('/patients/me', payload).then((res) => res.data);
  },
  getConsultations(patientId) {
    return api.get('/consultations', { params: { patientId } }).then((res) => res.data);
  },
  getPrescriptions(patientId) {
    return api.get('/prescriptions', { params: { patientId } }).then((res) => res.data);
  }
};
