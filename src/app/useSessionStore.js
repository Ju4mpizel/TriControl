import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useUiStore } from './useUiStore.js';

/**
 * @typedef {{
 *   userId: string | null,
 *   eventId: string | null,
 *   raceId: string | null,
 *   laneChoice: Record<string, number>,
 *   login: (userId: string) => void,
 *   logout: () => void,
 *   selectEvent: (eventId: string | null) => void,
 *   selectRace: (eventId: string, raceId: string | null) => void,
 *   chooseLane: (waveId: string, lane: number) => void,
 * }} SessionState
 */

const EMPTY = { userId: null, eventId: null, raceId: null, laneChoice: {} };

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
      // Carril elegido antes de tener nadadores; con nadadores manda lo guardado en el repo.
      chooseLane: (waveId, lane) =>
        set((s) => ({ laneChoice: { ...s.laneChoice, [waveId]: lane } })),
    }),
    { name: 'tricontrol-session' },
  ),
);
