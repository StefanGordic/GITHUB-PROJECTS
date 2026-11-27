import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'albatron_user_v1';
const USERS_URL = `${import.meta.env.BASE_URL}data/users.json`;
const AuthContext = createContext(null);

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const login = useCallback(async (identifier, password) => {
    const res = await fetch(USERS_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('Servis za prijavu trenutno nije dostupan.');
    const users = await res.json();

    const id = identifier.trim().toLowerCase();
    const found = users.find(
      (u) => (u.username.toLowerCase() === id || u.email.toLowerCase() === id) && u.password === password,
    );
    if (!found) throw new Error('Pogrešno korisničko ime/email ili lozinka.');

    // eslint-disable-next-line no-unused-vars
    const { password: _omit, ...safeUser } = found; // lozinka se nikad ne čuva u browseru
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
    return safeUser;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth mora biti unutar <AuthProvider>');
  return ctx;
};
