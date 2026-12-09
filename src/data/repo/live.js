import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';

/**
 * Consultas "en vivo" sobre Supabase con el mismo contrato que `useLiveQuery` de Dexie:
 * `undefined` mientras carga y el valor después. Cada hook declara de qué tablas depende y se
 * vuelve a consultar cuando:
 * - llega un cambio por Realtime de esas tablas (otro celular tomó un carril, etc.);
 * - este mismo celular cambia algo (`notifyTables` desde el repo);
 * - la app vuelve a primer plano o recupera la conexión.
 */

/** Tablas con Realtime activado en la base (docs/DATABASE.md). */
export const REALTIME_TABLES = [
  'lane_assignments',
  'checkpoint_assignments',
  'timing_events',
  'registrations',
];

/** @type {Map<string, Set<() => void>>} */
const listeners = new Map();
const ALL = '*';

/** @type {(err: unknown) => void} */
let errorHandler = (err) => console.error(err);

/**
 * Quién avisa cuando una consulta falla (la app muestra un aviso).
 * @param {(err: unknown) => void} handler
 */
export function onLiveError(handler) {
  errorHandler = handler;
}

/**
 * Pide volver a consultar todo lo que depende de esas tablas.
 * @param {string[]} tables
 */
export function notifyTables(tables) {
  const fns = new Set(listeners.get(ALL) ?? []);
  for (const t of tables) for (const fn of listeners.get(t) ?? []) fns.add(fn);
  fns.forEach((fn) => fn());
}

/** Vuelve a consultar todo. */
export function notifyAll() {
  const fns = new Set();
  for (const set of listeners.values()) set.forEach((fn) => fns.add(fn));
  fns.forEach((fn) => fn());
}

/**
 * @param {string[]} tables
 * @param {() => void} fn
 * @returns {() => void}
 */
function listen(tables, fn) {
  for (const t of tables) {
    if (!listeners.has(t)) listeners.set(t, new Set());
    listeners.get(t).add(fn);
  }
  return () => tables.forEach((t) => listeners.get(t)?.delete(fn));
}

/** @type {import('@supabase/supabase-js').RealtimeChannel | null} */
let channel = null;

/** Se suscribe a los cambios de la base. Se llama al iniciar sesión. */
export function startRealtime() {
  if (channel || !supabase) return;
  channel = supabase.channel('tricontrol-db');
  for (const table of REALTIME_TABLES) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, () =>
      notifyTables([table]),
    );
  }
  // Al (re)conectar puede haber cambios perdidos: se consulta todo de nuevo.
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') notifyAll();
  });
}

/** Corta la suscripción. Se llama al cerrar sesión. */
export function stopRealtime() {
  if (channel && supabase) supabase.removeChannel(channel);
  channel = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', notifyAll);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') notifyAll();
  });
}

/**
 * Hook genérico: corre `fetcher` y lo repite cuando cambian las tablas indicadas.
 * Devuelve `undefined` hasta tener el primer resultado para esos `deps`; mientras se
 * vuelve a consultar por un cambio, mantiene el último valor: una actualización en tiempo
 * real nunca muestra el estado de carga.
 *
 * Si cambian los `deps` (otra distancia, otro evento), vuelve a `undefined` para no mostrar
 * datos de otra cosa; con `keepPrevious` mantiene el valor anterior hasta tener el nuevo
 * (sirve cuando los `deps` solo crecen, como la lista de jueces de los carriles).
 *
 * @template T
 * @param {() => Promise<T>} fetcher
 * @param {unknown[]} deps Valores de los que depende la consulta.
 * @param {string[]} tables Tablas de las que depende.
 * @param {{ keepPrevious?: boolean }} [options]
 * @returns {T | undefined}
 */
export function useLive(fetcher, deps, tables, { keepPrevious = false } = {}) {
  const key = JSON.stringify(deps);
  const tablesKey = tables.join(',');
  const [state, setState] = useState(
    /** @type {{ key: string | null, value: T | undefined }} */ ({
      key: null,
      value: undefined,
    }),
  );

  useEffect(() => {
    let alive = true;
    let seq = 0;
    const run = async () => {
      const mine = (seq += 1);
      try {
        const value = await fetcher();
        if (alive && mine === seq) setState({ key, value });
      } catch (err) {
        if (alive) errorHandler(err);
      }
    };
    run();
    const off = listen(tablesKey.split(','), run);
    return () => {
      alive = false;
      off();
    };
    // La consulta depende solo de `deps` (en `key`) y de las tablas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tablesKey]);

  if (state.key === key || keepPrevious) return state.value;
  return undefined;
}

/**
 * El cliente de Supabase, o un error claro si faltan las variables de entorno.
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
export function sb() {
  if (!supabase) throw new Error('Falta configurar Supabase en .env.local.');
  return supabase;
}
