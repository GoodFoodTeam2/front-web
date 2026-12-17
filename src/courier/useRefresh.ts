import { useEffect } from 'react';

export const REFRESH_MS = 15_000;

// Relance un chargement à intervalle régulier tant que `active` est vrai
export function useRefresh(retry: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(retry, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [retry, active]);
}
