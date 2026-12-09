import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../data/repo/auth.js';
import { useProfile } from '../data/repo/users.js';
import { useSessionStore } from './useSessionStore.js';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Screen from '../components/ui/Screen.jsx';

/**
 * Deja pasar solo con sesión de Supabase. Las pantallas hijas reciben el perfil
 * (`{ id, name, email, globalRole }`) con `useOutletContext()`.
 */
export default function RequireSession() {
  const status = useAuth((s) => s.status);
  const userId = useAuth((s) => s.userId);
  const profile = useProfile(userId);
  const logout = useSessionStore((s) => s.logout);

  if (status === 'loading') return null;
  if (status === 'out') return <Navigate to="/" replace />;
  if (profile === undefined) return null;
  if (profile === null) {
    return (
      <Screen>
        <EmptyState className="mt-10">
          No encontramos tu perfil. Cierra sesión y vuelve a ingresar.
        </EmptyState>
        <Button variant="white" block onClick={logout}>
          Salir
        </Button>
      </Screen>
    );
  }
  return <Outlet context={{ user: profile }} />;
}
