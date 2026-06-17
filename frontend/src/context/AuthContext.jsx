import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { patientService } from '../services/patientService';
import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setAccessToken,
  setRefreshToken,
  setStoredUser
} from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [token, setToken] = useState(getAccessToken());
  const [initializing, setInitializing] = useState(Boolean(getAccessToken()));

  useEffect(() => {
    async function hydrateUser() {
      if (!getAccessToken()) {
        setInitializing(false);
        return;
      }
      try {
        const profile = await patientService.getMe();
        const normalized = {
          id: profile.id,
          email: profile.email,
          role: profile.role?.name || profile.role,
          patientId: profile.patient?.id,
          doctorId: profile.doctor?.id,
          profile
        };
        setUser(normalized);
        setStoredUser(normalized);
      } catch {
        clearAuthStorage();
        setUser(null);
        setToken(null);
      } finally {
        setInitializing(false);
      }
    }
    hydrateUser();
  }, []);

  async function login(credentials) {
    const result = await authService.login(credentials);
    setAccessToken(result.accessToken);
    setRefreshToken(result.refreshToken);
    const nextUser = result.user;
    setStoredUser(nextUser);
    setToken(result.accessToken);
    setUser(nextUser);
    return result;
  }

  async function register(payload) {
    return authService.register(payload);
  }

  async function logout() {
    try {
      await authService.logout(getRefreshToken());
    } finally {
      clearAuthStorage();
      setToken(null);
      setUser(null);
    }
  }

  const value = useMemo(() => ({
    user,
    token,
    initializing,
    isAuthenticated: Boolean(token && user),
    login,
    register,
    logout
  }), [user, token, initializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
