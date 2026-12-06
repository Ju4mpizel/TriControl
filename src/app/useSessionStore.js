import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useUiStore } from './useUiStore.js';

/**
 * @typedef {{
 *   userId: string | null,
 *   eventId: string | null,
 *   waveId: string | null,
 *   login: (userId: string) => void,
 *   logout: () => void,
 *   selectEvent: (eventId: string | null) => void,
 *   selectWave: (eventId: string, waveId: string | null) => void,
 * }} SessionState
 */

const EMPTY = { userId: null, eventId: null, waveId: null };

/**
 * Sesión del juez en este dispositivo: quién entró y qué evento y oleada eligió.
 * Sobrevive a recargar o cerrar la app; "Salir" la borra y vuelve la app a blanco.
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<SessionState>>}
 */
export const useSessionStore = create()(
  persist(
    (set) => ({
      ...EMPTY,
      login: (userId) => set({ ...EMPTY, userId }),
      logout: () => {
        useUiStore.getState().setPhase(null);
        set(EMPTY);
      },
      selectEvent: (eventId) => set({ eventId, waveId: null }),
      selectWave: (eventId, waveId) => set({ eventId, waveId }),
    }),
    { name: 'tricontrol-session' },
  ),
);
