import api from './api';

export const consultationService = {
  list(patientId) {
    return api.get('/consultations', { params: { patientId } }).then((res) => res.data);
  },
  create(payload) {
    return api.post('/consultations', payload).then((res) => res.data);
  },
  update(id, payload) {
    return api.patch(`/consultations/${id}`, payload).then((res) => res.data);
  }
};
