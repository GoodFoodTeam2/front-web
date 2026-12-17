import { useEffect, useState } from 'react';
import { catalogueApi, type RestaurantSummary } from '../api/catalogue';

// Un même restaurant revient sur plusieurs livraisons : une seule requête par restaurant
const cache = new Map<string, Promise<RestaurantSummary | null>>();

function load(restaurantId: string) {
  let pending = cache.get(restaurantId);
  if (!pending) {
    pending = catalogueApi.restaurant(restaurantId).catch(() => {
      cache.delete(restaurantId);
      return null;
    });
    cache.set(restaurantId, pending);
  }
  return pending;
}

export function useRestaurant(restaurantId: string) {
  const [restaurant, setRestaurant] = useState<RestaurantSummary | null>(null);

  useEffect(() => {
    let active = true;
    void load(restaurantId).then((loaded) => active && setRestaurant(loaded));
    return () => {
      active = false;
    };
  }, [restaurantId]);

  return restaurant?.id === restaurantId ? restaurant : null;
}

export const clearRestaurantCache = () => cache.clear();
