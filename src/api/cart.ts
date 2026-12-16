import { session } from '../auth/session';
import { readJson } from './http';

const PREFIX = '/order/v1/cart';

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  choices: { choiceId: string; label: string }[];
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
};

export type Cart = {
  restaurant: { id: string; name: string } | null;
  items: CartItem[];
  itemsCount: number;
  itemsTotalCents: number;
};

export type NewCartItem = {
  restaurantId: string;
  productId: string;
  quantity: number;
  choiceIds: string[];
};

async function request(path: string, method = 'GET', body?: unknown) {
  const response = await session.fetch(`${PREFIX}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return readJson<Cart>(response);
}

const itemPath = (itemId: string) => `/items/${encodeURIComponent(itemId)}`;

export const cartApi = {
  get: () => request(''),
  add: (item: NewCartItem) => request('/items', 'POST', item),
  setQuantity: (itemId: string, quantity: number) =>
    request(itemPath(itemId), 'PATCH', { quantity }),
  remove: (itemId: string) => request(itemPath(itemId), 'DELETE'),
  clear: () => request('', 'DELETE'),
};
