import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from './api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    window.addEventListener('resolvehub:expired', logout);
    if (getToken())
      api('/auth/me', { signal: controller.signal })
        .then((r) => setUser(r.user))
        .catch((e) => {
          if (e.name !== 'AbortError') logout();
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    return () => {
      controller.abort();
      window.removeEventListener('resolvehub:expired', logout);
    };
  }, [logout]);
  const authenticate = async (kind, body) => {
    const { user: next, token } = await api('/auth/' + kind, { method: 'POST', body, auth: false });
    setToken(token);
    setUser(next);
  };
  return (
    <AuthContext.Provider value={{ user, loading, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
