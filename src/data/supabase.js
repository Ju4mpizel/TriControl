import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
// Solo la publishable key (sb_publishable_...). La secret key nunca entra a la app.
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** ¿Están las variables de `.env.local`? Sin ellas la app muestra cómo configurarlas. */
export const supabaseConfigured = Boolean(url && key);

/**
 * Cliente de Supabase. Solo lo usan `src/data/repo/*`; las pantallas nunca lo importan.
 * `null` si faltan las variables de entorno (por ejemplo, en los tests).
 */
export const supabase = supabaseConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tricontrol-auth' },
    })
  : null;
