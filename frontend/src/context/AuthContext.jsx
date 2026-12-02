import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getMe, login as apiLogin } from '../api/auth';
import { setUnauthorizedHandler, TOKEN_KEY } from '../api/client';

const INACTIVITY_MS = 15 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];

const AuthContext = createContext({
  user: null,
  token: null,
  loading: true,
  isAuthenticated: false,
  notice: null,
  clearNotice: () => {},
  login: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(window.localStorage.getItem(TOKEN_KEY)));
  const [notice, setNotice] = useState(null);
  const timerRef = useRef(null);

  const clearNotice = useCallback(() => setNotice(null), []);

  const logout = useCallback(reason => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setLoading(false);
    if (reason) setNotice(reason);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(reason => logout(reason));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    getMe()
      .then(profile => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) {
          window.localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!user) return undefined;

    const resetTimer = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        logout('Signed out after 15 minutes of inactivity.');
      }, INACTIVITY_MS);
    };

    resetTimer();
    ACTIVITY_EVENTS.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      ACTIVITY_EVENTS.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [user, logout]);

  const login = useCallback(async (username, password) => {
    setNotice(null);
    const data = await apiLogin(username, password);
    window.localStorage.setItem(TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    const profile = await getMe();
    setUser(profile);
    return profile;
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user),
    notice,
    clearNotice,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
