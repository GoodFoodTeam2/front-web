import type { DeliveryStatus, OrderStatus } from '../api/orders';

export const ORDER_STATUS: Record<OrderStatus, string> = {
  created: 'En attente de paiement',
  paid: 'Payée',
  preparing: 'En préparation',
  completed: 'Préparation terminée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

export const DELIVERY_STATUS: Record<
  DeliveryStatus,
  { label: string; detail: string }
> = {
  pending_payment: {
    label: 'En attente de paiement',
    detail: 'Votre livraison sera planifiée après le paiement.',
  },
  scheduled: {
    label: 'Créneau confirmé',
    detail: 'La livraison est planifiée.',
  },
  preparing: {
    label: 'En préparation',
    detail: 'Le restaurant prépare votre commande.',
  },
  ready: {
    label: 'Commande prête',
    detail: 'Elle attend son livreur au restaurant.',
  },
  in_delivery: {
    label: 'En livraison',
    detail: 'Votre commande est en route.',
  },
  delivered: { label: 'Livrée', detail: 'Bon appétit !' },
  failed: {
    label: 'Livraison impossible',
    detail: 'La commande n’a pas pu vous être remise.',
  },
  cancelled: { label: 'Annulée', detail: 'Cette livraison a été annulée.' },
};

const format = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Date(value).toLocaleString('fr-FR', options);

export const formatDate = (value: string) =>
  format(value, { day: 'numeric', month: 'long', year: 'numeric' });

export const formatDateTime = (value: string) =>
  format(value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
