import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/errors';
import {
  deliveryApi,
  ordersApi,
  type Delivery,
  type Order,
} from '../api/orders';

const REFRESH_MS = 10_000;

type State = {
  orderId: string;
  order: Order | null;
  delivery: Delivery | null;
  error: string | null;
};

export function useOrderTracking(orderId: string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({
    orderId,
    order: null,
    delivery: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let timer: number;
    const load = async () => {
      let finished = false;
      try {
        const order = await ordersApi.get(orderId);
        if (!active) return;
        setState((previous) => ({
          orderId,
          order,
          delivery: previous.orderId === orderId ? previous.delivery : null,
          error: previous.error,
        }));
        const delivery = await deliveryApi.forOrder(orderId);
        if (!active) return;
        setState({ orderId, order, delivery, error: null });
        finished =
          order.status === 'cancelled' ||
          delivery?.status === 'delivered' ||
          delivery?.status === 'failed';
      } catch (reason) {
        if (!active) return;
        // Les dernières données reçues restent affichées
        setState((previous) => ({ ...previous, error: errorMessage(reason) }));
      }
      if (!finished) timer = window.setTimeout(load, REFRESH_MS);
    };
    void load();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [orderId, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const current = state.orderId === orderId;

  return {
    order: current ? state.order : null,
    delivery: current ? state.delivery : null,
    error: current ? state.error : null,
    retry,
  };
}
