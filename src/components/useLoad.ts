import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/errors';

type State<T> = { key: string; data: T | null; error: string | null };

// Les données précédentes restent affichées pendant le chargement ; les réponses périmées sont ignorées
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State<T>>({
    key: '',
    data: null,
    error: null,
  });
  const current = `${key}#${attempt}`;

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ key: current, data, error: null }),
      (reason) =>
        active &&
        setState({ key: current, data: null, error: errorMessage(reason) }),
    );
    return () => {
      active = false;
    };
    // `load` est entièrement décrit par `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const loading = state.key !== current;

  return {
    data: state.data,
    error: loading ? null : state.error,
    loading,
    retry,
  };
}
