import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi, authApi } from '../services/endpoints';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('kv_token'));

  useEffect(() => {
    if (!localStorage.getItem('kv_token')) return;
    authApi.me()
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem('kv_token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('kv:logout', onLogout);
    return () => window.removeEventListener('kv:logout', onLogout);
  }, []);

  const save = (data) => { localStorage.setItem('kv_token', data.token); setUser(data.user); return data.user; };
  const login = useCallback(async (email, password) => save((await authApi.login({ email, password })).data), []);
  const adminLogin = useCallback(async (email, password) => save((await adminApi.login({ email, password })).data), []);
  const register = useCallback(async (payload) => save((await authApi.register(payload)).data), []);
  const logout = useCallback(async () => {
    try { if (localStorage.getItem('kv_token')) await authApi.logout(); } catch (e) { /* stateless JWT: ignore */ }
    localStorage.removeItem('kv_token');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, adminLogin, register, logout }), [user, loading, login, adminLogin, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
