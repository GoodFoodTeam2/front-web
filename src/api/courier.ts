import { session } from '../auth/session';
import type { Address, DeliveryStatus } from './orders';
import { readJson } from './http';

// Parcours du livreur (service Livraison, routes réservées au rôle Courier)

export type AvailableDelivery = {
  id: string;
  orderNumber: string;
  restaurantId: string;
  status: DeliveryStatus;
  scheduledAt: string;
  postalCode: string;
  city: string;
  late: boolean;
  delayMinutes: number | null;
};

export type CourierDelivery = {
  id: string;
  orderNumber: string;
  restaurantId: string;
  status: DeliveryStatus;
  scheduledAt: string;
  statusHistory: { status: DeliveryStatus; at: string; reason?: string }[];
  address: Address;
  contact: { firstName: string; lastName: string; phone: string };
  late: boolean;
  delayMinutes: number | null;
};

export type Page<T> = { items: T[]; total: number };

export type Position = {
  latitude: number;
  longitude: number;
  recordedAt: string;
};

async function request<T = void>(path: string, method = 'GET', body?: unknown) {
  const response = await session.fetch(`/delivery/v1/deliveries${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return readJson<T>(response);
}

const deliveryPath = (deliveryId: string) =>
  `/${encodeURIComponent(deliveryId)}`;

export const courierApi = {
  available: () => request<Page<AvailableDelivery>>('/available?limit=50'),
  mine: () => request<Page<CourierDelivery>>('/mine?limit=50'),
  get: (deliveryId: string) =>
    request<CourierDelivery>(deliveryPath(deliveryId)),
  claim: (deliveryId: string) =>
    request<CourierDelivery>(`${deliveryPath(deliveryId)}/claim`, 'POST'),
  release: (deliveryId: string) =>
    request(`${deliveryPath(deliveryId)}/claim`, 'DELETE'),
  changeStatus: (
    deliveryId: string,
    status: 'in_delivery' | 'delivered' | 'failed',
    reason?: string,
  ) =>
    request<CourierDelivery>(`${deliveryPath(deliveryId)}/status`, 'POST', {
      status,
      ...(reason ? { reason } : {}),
    }),
  reportPosition: (deliveryId: string, position: Position) =>
    request(`${deliveryPath(deliveryId)}/position`, 'POST', position),
};
