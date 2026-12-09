import { create } from 'zustand';
import { supabase } from '../supabase.js';
import { OFFLINE_MESSAGE } from './records.js';
import { startRealtime, stopRealtime } from './live.js';

/**
 * Sesión de Supabase Auth (correo y contraseña). La guarda supabase-js en el dispositivo:
 * al reabrir la app se entra directo.
 *
 * @typedef {{ status: 'loading' | 'in' | 'out', userId: string | null }} AuthState
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<AuthState>>}
 */
export const useAuth = create(() => ({
  status: /** @type {AuthState['status']} */ (supabase ? 'loading' : 'out'),
  userId: null,
}));

let started = false;

/** Escucha los cambios de sesión. Se llama una vez al arrancar la app. */
export function startAuth() {
  if (started || !supabase) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    const userId = session?.user?.id ?? null;
    const prev = useAuth.getState().userId;
    useAuth.setState({ status: userId ? 'in' : 'out', userId });
    if (userId === prev) return;
    // Fuera del callback: supabase-js no admite otras llamadas dentro de él.
    setTimeout(() => {
      stopRealtime();
      if (userId) startRealtime();
    }, 0);
  });
}

/**
 * Texto para el usuario a partir de un error de Supabase Auth.
 * @param {{ code?: string, message?: string, name?: string, status?: number } | null | undefined} error
 * @returns {string}
 */
export function authMessage(error) {
  if (!error) return '';
  switch (error.code) {
    case 'invalid_credentials':
      return 'Correo o contraseña incorrectos.';
    case 'email_not_confirmed':
      return 'Confirma tu correo antes de ingresar: revisa tu bandeja de entrada.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya hay una cuenta con ese correo. Ingresa con tu contraseña.';
    case 'weak_password':
      return 'La contraseña es muy débil: usa al menos 8 caracteres.';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Revisa el correo: no parece válido.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Demasiados intentos. Espera un momento y vuelve a probar.';
    case 'signup_disabled':
      return 'Por ahora no se pueden crear cuentas nuevas.';
    default:
      break;
  }
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return OFFLINE_MESSAGE;
  if (/fetch|network/i.test(error.message ?? '')) return OFFLINE_MESSAGE;
  return error.message || 'No se pudo ingresar. Intenta de nuevo.';
}

const cleanEmail = (email) =>
  String(email ?? '')
    .trim()
    .toLowerCase();

/**
 * Ingresa con correo y contraseña. Devuelve el texto del error, o `''` si entró.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function signIn(email, password) {
  if (!supabase) return 'Falta configurar Supabase en .env.local.';
  if (!cleanEmail(email)) return 'Escribe tu correo.';
  if (!password) return 'Escribe tu contraseña.';
  const { error } = await supabase.auth.signInWithPassword({
    email: cleanEmail(email),
    password,
  });
  return authMessage(error);
}

/**
 * Crea una cuenta nueva (siempre `user`). Si Supabase pide confirmar el correo, no queda
 * con sesión y `confirmEmail` es `true`.
 * @param {{ name: string, email: string, password: string }} input
 * @returns {Promise<{ error: string, confirmEmail: boolean }>}
 */
export async function signUp({ name, email, password }) {
  if (!supabase) return { error: 'Falta configurar Supabase en .env.local.', confirmEmail: false };
  if (!String(name ?? '').trim()) return { error: 'Escribe tu nombre.', confirmEmail: false };
  if (!cleanEmail(email)) return { error: 'Escribe tu correo.', confirmEmail: false };
  if (String(password ?? '').length < 8) {
    return { error: 'La contraseña debe tener al menos 8 caracteres.', confirmEmail: false };
  }
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail(email),
    password,
    options: { data: { full_name: name.trim() } },
  });
  if (error) return { error: authMessage(error), confirmEmail: false };
  return { error: '', confirmEmail: !data.session };
}

/** Cierra la sesión en este dispositivo. */
export async function signOut() {
  if (!supabase) return;
  await supabase.auth.signOut({ scope: 'local' });
}
