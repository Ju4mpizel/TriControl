import { useState } from 'react';
import { Navigate } from 'react-router';
import { Waves } from 'lucide-react';
import { signIn, signUp, useAuth } from '../../data/repo/auth.js';
import { supabaseConfigured } from '../../data/supabase.js';
import { usePhase } from '../../app/usePhase.js';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import LoginDecor from '../../components/ui/LoginDecor.jsx';
import TextField from '../../components/ui/TextField.jsx';

const COPY = {
  login: {
    lead: 'Ingresa con tu cuenta.',
    submit: 'Ingresar',
    busy: 'Ingresando…',
    switchText: '¿Primera vez?',
    switchAction: 'Crear cuenta',
  },
  signup: {
    lead: 'Crea tu cuenta para entrar a la app.',
    submit: 'Crear cuenta',
    busy: 'Creando…',
    switchText: '¿Ya tienes cuenta?',
    switchAction: 'Ingresar',
  },
};

/** J1 · Ingreso con Supabase Auth (correo y contraseña) y alta de cuenta. */
export default function LoginPage() {
  usePhase(null);
  const status = useAuth((s) => s.status);
  const [mode, setMode] = useState(/** @type {'login' | 'signup'} */ ('login'));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'in') return <Navigate to="/eventos" replace />;

  const copy = COPY[mode];
  const signup = mode === 'signup';

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (signup) {
        const res = await signUp({ name, email, password });
        if (res.error) setError(res.error);
        else if (res.confirmEmail) {
          setNotice('Te enviamos un correo para confirmar tu cuenta. Después vuelve a ingresar.');
          setMode('login');
          setPassword('');
        }
      } else {
        setError(await signIn(email, password));
      }
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode(signup ? 'login' : 'signup');
    setError('');
    setNotice('');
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
          <p className="mt-1 text-[15px] text-mut">{copy.lead}</p>
        </div>

        {!supabaseConfigured ? (
          <EmptyState>
            Falta configurar Supabase: copia <code>.env.example</code> como <code>.env.local</code>{' '}
            y completa la URL y la publishable key.
          </EmptyState>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
            {signup && (
              <TextField
                label="Nombre y apellido"
                autoComplete="name"
                placeholder="Ana Mendoza"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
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
            />
            <TextField
              label="Contraseña"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              placeholder={signup ? 'Al menos 8 caracteres' : '••••••••'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              error={error}
            />
            {notice && (
              <p role="status" className="text-[13px] text-acc">
                {notice}
              </p>
            )}
            <Button type="submit" variant="white" block disabled={busy}>
              {busy ? copy.busy : copy.submit}
            </Button>
          </form>
        )}
      </div>

      {supabaseConfigured && (
        <p className="relative mt-2 text-center text-[13px] text-mut">
          {copy.switchText}{' '}
          <button
            type="button"
            onClick={switchMode}
            className="inline-flex min-h-11 items-center px-1 font-semibold text-ink"
          >
            {copy.switchAction}
          </button>
        </p>
      )}
    </main>
  );
}
