import { useEffect, useState } from 'react';
import { errorMessage } from '../api/errors';
import { deliveryApi, type Tracking } from '../api/orders';

const REFRESH_MS = 5000;

export function useCourierTracking(deliveryId: string) {
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: number;
    const load = async () => {
      try {
        const next = await deliveryApi.tracking(deliveryId);
        if (!active) return;
        setTracking(next);
        setError(null);
        if (!next.trackingOpen) return;
      } catch (reason) {
        if (!active) return;
        setError(errorMessage(reason));
      }
      timer = window.setTimeout(load, REFRESH_MS);
    };
    void load();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [deliveryId]);

  return { tracking, error };
}
