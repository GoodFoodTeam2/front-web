import type { DeliveryStatus } from '../api/orders';

export const COURIER_STATUS: Record<DeliveryStatus, string> = {
  pending_payment: 'En attente de paiement',
  scheduled: 'Planifiée',
  preparing: 'En préparation au restaurant',
  ready: 'Prête à récupérer',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  failed: 'Livraison impossible',
  cancelled: 'Annulée',
};

// Le livreur peut se désister tant qu'il n'est pas parti
export const CAN_RELEASE: DeliveryStatus[] = [
  'scheduled',
  'preparing',
  'ready',
];

export const isFinished = (status: DeliveryStatus) =>
  ['delivered', 'failed', 'cancelled'].includes(status);

export const formatTime = (value: string) =>
  new Date(value).toLocaleString('fr-FR', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const directions = (destination: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
