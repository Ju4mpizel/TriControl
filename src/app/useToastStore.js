import { create } from 'zustand';

let seq = 0;

/**
 * Aviso breve de la app (uno a la vez). Lo muestra `AppLayout`.
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<{
 *   toast: { id: number, text: string } | null,
 *   showToast: (text: string) => void,
 *   clearToast: () => void,
 * }>>}
 */
export const useToastStore = create((set) => ({
  toast: null,
  showToast: (text) => set({ toast: { id: (seq += 1), text } }),
  clearToast: () => set({ toast: null }),
}));
