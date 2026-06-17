import api from './api';

export const doctorService = {
  searchDoctors(params) {
    return api.get('/doctors', { params }).then((res) => res.data);
  },
  createDoctor(payload) {
    return api.post('/admin/doctors', payload).then((res) => res.data);
  },
  updateDoctor(id, payload) {
    return api.patch(`/admin/doctors/${id}`, payload).then((res) => res.data);
  },
  deactivateDoctor(id) {
    return api.delete(`/admin/doctors/${id}`).then((res) => res.data);
  },
  getAvailability(doctorId, params) {
    return api.get(`/doctors/${doctorId}/availability`, { params }).then((res) => res.data);
  },
  createAvailability(payload) {
    return api.post('/availability', payload).then((res) => res.data);
  },
  markUnavailable(payload) {
    return api.post('/availability/unavailable', payload).then((res) => res.data);
  },
  updateAvailability(id, payload) {
    return api.patch(`/availability/${id}`, payload).then((res) => res.data);
  },
  deleteAvailability(id) {
    return api.delete(`/availability/${id}`).then((res) => res.data);
  }
};
