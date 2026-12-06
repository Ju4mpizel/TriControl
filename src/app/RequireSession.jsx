import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router';
import { useUser } from '../data/repo/users.js';
import { useSessionStore } from './useSessionStore.js';

/**
 * Deja pasar solo con sesión. Si el usuario ya no existe en el dispositivo (por ejemplo, se
 * borraron los datos de prueba), cierra la sesión y vuelve al ingreso.
 * Las pantallas hijas reciben el usuario con `useOutletContext()`.
 */
export default function RequireSession() {
  const userId = useSessionStore((s) => s.userId);
  const logout = useSessionStore((s) => s.logout);
  const user = useUser(userId);

  useEffect(() => {
    if (userId && user === null) logout();
  }, [userId, user, logout]);

  if (!userId || user === null) return <Navigate to="/" replace />;
  if (user === undefined) return null;
  return <Outlet context={{ user }} />;
}
