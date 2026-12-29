import { session } from '../auth/session';
import { ApiError } from './errors';
import { readJson, send } from './http';

export type OrderStatus =
  'created' | 'paid' | 'preparing' | 'completed' | 'delivered' | 'cancelled';

export type Address = {
  line1: string;
  line2?: string | null;
  postalCode: string;
  city: string;
  countryIsoCode: string;
  instructions?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  restaurantId: string;
  restaurantName: string;
  shippingAddress: Address;
  items: {
    productId: string;
    name: string;
    choices: { choiceId: string; label: string }[];
    quantity: number;
    lineTotalCents: number;
  }[];
  itemsTotalCents: number;
  shippingTotalCents: number;
  discountTotalCents: number;
  grandTotalCents: number;
  submittedAt: string;
};

export type OrderPage = { items: Order[]; total: number };

export type NewOrder = {
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  shippingAddress: Address;
  requestedDeliveryAt: string;
};

export type Payment = {
  id: string;
  status: 'pending' | 'accepted' | 'refused' | 'refunded';
  failureReason: string | null;
};

export type PaymentSession = Payment & { clientSecret: string | null };

export type DeliveryStatus =
  | 'pending_payment'
  | 'scheduled'
  | 'preparing'
  | 'ready'
  | 'in_delivery'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export type Tracking = {
  trackingOpen: boolean;
  courierPosition: {
    latitude: number;
    longitude: number;
    recordedAt: string;
  } | null;
  address: Address;
};

export type Delivery = {
  id: string;
  status: DeliveryStatus;
  scheduledAt: string;
  statusHistory: { status: DeliveryStatus; at: string; reason?: string }[];
  late: boolean;
};

export type DeliverySlots = {
  timezone: string;
  slots: { startsAt: string; endsAt: string }[];
};

async function request<T>(path: string, method = 'GET', body?: unknown) {
  const response = await session.fetch(path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return readJson<T>(response);
}

const ORDERS = '/order/v1/orders';
const orderPath = (orderId: string) =>
  `${ORDERS}/${encodeURIComponent(orderId)}`;

export const ordersApi = {
  create: (order: NewOrder) => request<Order>(ORDERS, 'POST', order),
  list: (limit: number) =>
    request<OrderPage>(`${ORDERS}?page=1&limit=${limit}`),
  get: (orderId: string) => request<Order>(orderPath(orderId)),
  pay: (orderId: string) =>
    request<PaymentSession>(`${orderPath(orderId)}/payments`, 'POST'),
  payments: (orderId: string) =>
    request<Payment[]>(`${orderPath(orderId)}/payments`),
};

export const deliveryApi = {
  tracking: (deliveryId: string) =>
    request<Tracking>(
      `/delivery/v1/deliveries/${encodeURIComponent(deliveryId)}/tracking`,
    ),
  slots: async (restaurantId: string, date: string) =>
    readJson<DeliverySlots>(
      await send(
        `/delivery/v1/restaurants/${encodeURIComponent(restaurantId)}/delivery-slots?date=${date}`,
      ),
    ),
  // La livraison n'existe qu'une fois la commande reçue par le service Livraison
  forOrder: async (orderId: string) => {
    try {
      return await request<Delivery>(
        `/delivery/v1/orders/${encodeURIComponent(orderId)}/delivery`,
      );
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 404) return null;
      throw reason;
    }
  },
};
