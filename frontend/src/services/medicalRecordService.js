import axios from 'axios';
import api from './api';

export const medicalRecordService = {
  createUploadIntent(payload) {
    return api.post('/medical-records/upload-intent', payload).then((res) => res.data);
  },
  async uploadToSignedUrl(uploadUrl, file, headers = {}) {
    await axios.put(uploadUrl, file, {
      headers: {
        'Content-Type': file.type,
        ...headers
      }
    });
  },
  getHistory(patientId) {
    return api.get('/medical-records', { params: { patientId } }).then((res) => res.data);
  },
  downloadRecord(id) {
    return api.get(`/medical-records/${id}/download`).then((res) => res.data);
  },
  deleteRecord(id) {
    return api.delete(`/medical-records/${id}`).then((res) => res.data);
  }
};
