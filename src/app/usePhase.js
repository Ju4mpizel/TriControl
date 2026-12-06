import { useEffect } from 'react';
import { useUiStore } from './useUiStore.js';

/**
 * Fija el color de la app al entrar a una pantalla (`null` = blanco, sin etapa).
 * @param {import('./useUiStore.js').Phase} phase
 */
export function usePhase(phase) {
  const setPhase = useUiStore((s) => s.setPhase);
  useEffect(() => {
    setPhase(phase);
  }, [phase, setPhase]);
}
