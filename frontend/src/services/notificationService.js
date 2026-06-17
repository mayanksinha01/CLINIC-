import api from './api';

export const notificationService = {
  list() {
    return api.get('/notifications').then((res) => res.data);
  }
};
