import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useUiStore } from './useUiStore.js';
import { signOut } from '../data/repo/auth.js';

/**
 * Rol con el que el developer usa la app ("Ver como"). Participante llega en el paso 9.
 * @typedef {'head_judge' | 'judge' | 'participant'} ViewAs
 */

/**
 * @typedef {{
 *   eventId: string | null,
 *   raceId: string | null,
 *   laneChoice: Record<string, number>,
 *   viewAs: ViewAs,
 *   selectEvent: (eventId: string | null) => void,
 *   selectRace: (eventId: string, raceId: string | null) => void,
 *   chooseLane: (raceId: string, lane: number) => void,
 *   setViewAs: (viewAs: ViewAs) => void,
 *   logout: () => Promise<void>,
 * }} SessionState
 */

const EMPTY = { eventId: null, raceId: null, laneChoice: {}, viewAs: 'head_judge' };

/**
 * Lo que el juez eligió en este dispositivo: evento, distancia, carril antes de tener
 * nadadores y, si es developer, "Ver como". Quién entró lo sabe Supabase Auth
 * (`data/repo/auth.js`). Sobrevive a recargar; "Salir" lo borra y vuelve la app a blanco.
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<SessionState>>}
 */
export const useSessionStore = create()(
  persist(
    (set) => ({
      ...EMPTY,
      selectEvent: (eventId) => set({ eventId, raceId: null }),
      selectRace: (eventId, raceId) => set({ eventId, raceId }),
      // Carril elegido antes de tener nadadores; con nadadores manda lo guardado en la base.
      chooseLane: (raceId, lane) =>
        set((s) => ({ laneChoice: { ...s.laneChoice, [raceId]: lane } })),
      setViewAs: (viewAs) => set({ viewAs }),
      logout: async () => {
        useUiStore.getState().setPhase(null);
        set(EMPTY);
        await signOut();
      },
    }),
    {
      name: 'tricontrol-session',
      version: 2,
      // Versión 1 (pasos 4 y 5) guardaba el usuario local: se descarta.
      migrate: () => EMPTY,
    },
  ),
);
