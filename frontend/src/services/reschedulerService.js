import api from './api';

export const reschedulerService = {
  preview(payload) {
    return api.post('/rescheduler/preview', payload).then((res) => res.data);
  },
  execute(planId) {
    return api.post('/rescheduler/execute', { planId }).then((res) => res.data);
  },
  respond(id, accepted) {
    return api.post(`/rescheduler/${id}/response`, { accepted }).then((res) => res.data);
  }
};
