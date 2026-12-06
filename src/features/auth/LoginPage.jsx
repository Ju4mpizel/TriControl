import { useCallback, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Database, Waves } from 'lucide-react';
import { findUserByEmail, useTestAccounts } from '../../data/repo/users.js';
import { useDataSummary } from '../../data/repo/devData.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { useToastStore } from '../../app/useToastStore.js';
import { usePhase } from '../../app/usePhase.js';
import Button from '../../components/ui/Button.jsx';
import LoginDecor from '../../components/ui/LoginDecor.jsx';
import Pill from '../../components/ui/Pill.jsx';
import TextField from '../../components/ui/TextField.jsx';
import DevDataPanel from '../uikit/DevDataPanel.jsx';
import { ROLE_LABELS } from '../events/roles.js';

/** J1 · Ingreso. */
export default function LoginPage() {
  usePhase(null);
  const userId = useSessionStore((s) => s.userId);
  const login = useSessionStore((s) => s.login);
  const showToast = useToastStore((s) => s.showToast);
  const accounts = useTestAccounts();
  const summary = useDataSummary();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [devOpen, setDevOpen] = useState(false);
  const onDevMessage = useCallback((text) => showToast(text), [showToast]);

  if (userId) return <Navigate to="/eventos" replace />;

  const enter = (user) => {
    login(user.id);
    navigate('/eventos', { replace: true });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Escribe tu correo.');
      return;
    }
    const user = await findUserByEmail(email);
    if (!user) {
      setError('No hay ninguna cuenta con ese correo en este dispositivo.');
      return;
    }
    enter(user);
  };

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden px-4 pt-[22px] pb-4">
      <LoginDecor />
      <div className="relative flex flex-1 flex-col justify-center gap-[22px] px-1 py-2">
        <div
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-[18px] bg-ink text-black"
        >
          <Waves size={30} strokeWidth={2.2} />
        </div>
        <div>
          <h1 className="font-display text-[40px] leading-[1.1] font-semibold">TriControl</h1>
          <p className="mt-1 text-[15px] text-mut">Ingresa con tu cuenta de juez.</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <TextField
            label="Correo"
            type="email"
            autoComplete="username"
            inputMode="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
            error={error}
          />
          <TextField
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" variant="white" block>
            Ingresar
          </Button>
        </form>

        <div className="flex items-center gap-2.5 text-xs text-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          Cuentas de prueba
        </div>
        {accounts?.length ? (
          <div className="grid grid-cols-2 gap-2">
            {accounts.map(({ user, role }) => (
              <Button
                key={user.id}
                variant="ghost"
                className="flex-col !gap-0 px-2.5 py-2.5"
                onClick={() => enter(user)}
              >
                <span className="truncate">{user.name}</span>
                <small className="text-[13px] text-mut">{ROLE_LABELS[role] ?? 'Sin evento'}</small>
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-center text-[13px] text-mut">
            {accounts === undefined
              ? 'Leyendo…'
              : 'No hay cuentas en este dispositivo. Carga los datos de prueba.'}
          </p>
        )}

        <p className="text-center text-xs text-faint">
          Por ahora la contraseña no se revisa: las cuentas viven en este dispositivo.
        </p>
      </div>

      <div className="relative mt-2 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => setDevOpen((v) => !v)}
          aria-expanded={devOpen}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs text-faint"
        >
          <Database size={14} aria-hidden="true" />
          {devOpen ? 'Ocultar datos de prueba' : 'Datos de prueba'}
          {summary?.seeded && !devOpen && <Pill tone="acc">Cargados</Pill>}
        </button>
        {devOpen && (
          <div className="w-full">
            <DevDataPanel onMessage={onDevMessage} />
          </div>
        )}
      </div>
    </main>
  );
}
