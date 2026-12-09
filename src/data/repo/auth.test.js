import { describe, expect, it } from 'vitest';
import { authMessage, signIn, signUp } from './auth.js';
import { OFFLINE_MESSAGE } from './records.js';

describe('authMessage', () => {
  it('traduce los errores conocidos', () => {
    expect(authMessage({ code: 'invalid_credentials' })).toBe('Correo o contraseña incorrectos.');
    expect(authMessage({ code: 'email_not_confirmed' })).toMatch(/Confirma tu correo/);
    expect(authMessage({ code: 'user_already_exists' })).toMatch(/Ya hay una cuenta/);
  });

  it('sin conexión', () => {
    expect(authMessage({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' })).toBe(
      OFFLINE_MESSAGE,
    );
  });

  it('sin error, texto vacío', () => {
    expect(authMessage(null)).toBe('');
  });
});

describe('sin Supabase configurado', () => {
  it('ingresar y crear cuenta avisan qué falta', async () => {
    expect(await signIn('a@b.c', 'x')).toMatch(/\.env\.local/);
    expect((await signUp({ name: 'A', email: 'a@b.c', password: '12345678' })).error).toMatch(
      /\.env\.local/,
    );
  });
});
