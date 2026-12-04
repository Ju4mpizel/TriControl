import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** @typedef {'swim' | 'bike' | 'run' | null} Phase */

/**
 * Estado de interfaz que sobrevive a cerrar la app.
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<{ phase: Phase, setPhase: (phase: Phase) => void }>>}
 */
export const useUiStore = create()(
  persist(
    (set) => ({
      phase: null,
      setPhase: (phase) => set({ phase }),
    }),
    { name: 'tricontrol-ui' },
  ),
);
