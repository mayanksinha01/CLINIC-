import api from './api';

export const authService = {
  register(payload) {
    return api.post('/auth/register', payload).then((res) => res.data);
  },
  login(payload) {
    return api.post('/auth/login', payload).then((res) => res.data);
  },
  logout(refreshToken) {
    return api.post('/auth/logout', { refreshToken }).then((res) => res.data);
  },
  refresh(refreshToken) {
    return api.post('/auth/refresh', { refreshToken }).then((res) => res.data);
  },
  forgotPassword(email) {
    return api.post('/auth/forgot-password', { email }).then((res) => res.data);
  },
  resetPassword(payload) {
    return api.post('/auth/reset-password', payload).then((res) => res.data);
  }
};
