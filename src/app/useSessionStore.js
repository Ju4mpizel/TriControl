import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useUiStore } from './useUiStore.js';

/**
 * @typedef {{
 *   userId: string | null,
 *   eventId: string | null,
 *   raceId: string | null,
 *   login: (userId: string) => void,
 *   logout: () => void,
 *   selectEvent: (eventId: string | null) => void,
 *   selectRace: (eventId: string, raceId: string | null) => void,
 * }} SessionState
 */

const EMPTY = { userId: null, eventId: null, raceId: null };

/**
 * Sesión del juez en este dispositivo: quién entró y qué evento y distancia eligió
 * (la distancia sirve, por ejemplo, para abrir el podio en la suya).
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
      selectEvent: (eventId) => set({ eventId, raceId: null }),
      selectRace: (eventId, raceId) => set({ eventId, raceId }),
    }),
    { name: 'tricontrol-session' },
  ),
);
