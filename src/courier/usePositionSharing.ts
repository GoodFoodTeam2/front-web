import { useEffect, useState } from 'react';
import { courierApi } from '../api/courier';
import { errorMessage } from '../api/errors';

const SEND_EVERY_MS = 10_000;

export type Sharing =
  | { state: 'waiting' }
  | { state: 'sharing'; sentAt: number }
  | { state: 'unavailable' }
  | { state: 'denied' }
  | { state: 'error'; message: string };

// La géolocalisation du navigateur n'existe que sur une page sécurisée (HTTPS)
const supported = () => window.isSecureContext && 'geolocation' in navigator;

// Envoie la position du téléphone pendant la livraison, au plus toutes les 10 s
export function usePositionSharing(deliveryId: string, active: boolean) {
  const [sharing, setSharing] = useState<Sharing>({ state: 'waiting' });

  useEffect(() => {
    if (!active || !supported()) return;
    let lastSent = 0;
    const watch = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const now = Date.now();
        if (now - lastSent < SEND_EVERY_MS) return;
        lastSent = now;
        courierApi
          .reportPosition(deliveryId, {
            latitude: coords.latitude,
            longitude: coords.longitude,
            recordedAt: new Date(timestamp).toISOString(),
          })
          .then(
            () => setSharing({ state: 'sharing', sentAt: now }),
            (reason) =>
              setSharing({ state: 'error', message: errorMessage(reason) }),
          );
      },
      (error) =>
        setSharing(
          error.code === error.PERMISSION_DENIED
            ? { state: 'denied' }
            : {
                state: 'error',
                message: 'Position introuvable pour le moment.',
              },
        ),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [deliveryId, active]);

  return active && !supported() ? { state: 'unavailable' as const } : sharing;
}

export function sharingMessage(sharing: Sharing): string {
  switch (sharing.state) {
    case 'waiting':
      return 'Recherche de votre position…';
    case 'sharing':
      return 'Position partagée avec le client.';
    case 'unavailable':
      return 'Partage de position indisponible sur ce navigateur (connexion sécurisée requise).';
    case 'denied':
      return 'Partage de position refusé : autorisez la localisation pour que le client vous suive.';
    case 'error':
      return sharing.message;
  }
}
