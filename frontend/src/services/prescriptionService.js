import api from './api';

export const prescriptionService = {
  list(patientId) {
    return api.get('/prescriptions', { params: { patientId } }).then((res) => res.data);
  },
  create(payload) {
    return api.post('/prescriptions', payload).then((res) => res.data);
  },
  update(id, payload) {
    return api.patch(`/prescriptions/${id}`, payload).then((res) => res.data);
  },
  getPdf(id) {
    return api.get(`/prescriptions/${id}/pdf`).then((res) => res.data);
  }
};
