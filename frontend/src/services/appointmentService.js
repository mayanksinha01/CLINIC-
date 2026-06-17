import api from './api';

export const appointmentService = {
  listAppointments() {
    return api.get('/appointments').then((res) => res.data);
  },
  getAppointment(id) {
    return api.get(`/appointments/${id}`).then((res) => res.data);
  },
  createAppointment(payload) {
    return api.post('/appointments', payload, {
      headers: { 'Idempotency-Key': crypto.randomUUID?.() || Date.now().toString() }
    }).then((res) => res.data);
  },
  updateAppointment(id, payload) {
    return api.patch(`/appointments/${id}`, payload).then((res) => res.data);
  },
  cancelAppointment(id, reason) {
    return api.patch(`/appointments/${id}/cancel`, { reason }).then((res) => res.data);
  },
  completeAppointment(id) {
    return api.patch(`/appointments/${id}/complete`).then((res) => res.data);
  }
};
