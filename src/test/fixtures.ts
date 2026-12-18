import { mock, reply } from './api';

export const restaurant = {
  id: 'r1',
  slug: 'smash',
  name: 'Smash',
  address: { city: 'Toulouse', countryIsoCode: 'FR' },
  deliveryFeeCents: 100,
  minimumOrderCents: 500,
};

export const product = {
  id: 'p1',
  name: 'Burger',
  priceCents: 1000,
  isAvailable: true,
  isVegetarian: false,
  category: { id: 'c1', name: 'Burgers' },
  allergens: [],
  options: [
    {
      id: 'o1',
      label: 'Cuisson',
      description: null,
      minSelections: 1,
      maxSelections: 1,
      choices: [
        { id: 'a', label: 'À point', priceDeltaCents: 0, isAvailable: true },
        { id: 'b', label: 'Double', priceDeltaCents: 200, isAvailable: true },
      ],
    },
  ],
};

export function cartOf(quantity: number, restaurantId = 'r1') {
  return {
    restaurant: quantity ? { id: restaurantId, name: 'Smash' } : null,
    items: quantity
      ? [
          {
            id: 'l1',
            productId: 'p1',
            name: 'Burger',
            choices: [],
            unitPriceCents: 1000,
            quantity,
            lineTotalCents: 1000 * quantity,
          },
        ]
      : [],
    itemsCount: quantity,
    itemsTotalCents: 1000 * quantity,
  };
}

export const order = {
  id: 'o1',
  orderNumber: 'GF-0001',
  status: 'created',
  restaurantName: 'Smash',
  shippingAddress: {
    line1: '1 rue des Lois',
    postalCode: '31000',
    city: 'Toulouse',
    countryIsoCode: 'FR',
  },
  items: [],
  itemsTotalCents: 1000,
  shippingTotalCents: 100,
  discountTotalCents: 0,
  grandTotalCents: 1100,
  submittedAt: '2026-12-16T12:00:00Z',
};

export const slot = {
  startsAt: '2026-12-16T19:00:00+01:00',
  endsAt: '2026-12-16T19:15:00+01:00',
};

export function payment(status = 'pending', failureReason?: string) {
  return { id: 'pay1', status, failureReason: failureReason ?? null };
}

export const paymentSession = (clientSecret = 'fake_pi_1_secret_x') => ({
  ...payment(),
  clientSecret,
});

export function mockShop(cart = cartOf(1)) {
  mock('get', '/order/v1/cart', reply(cart));
  mock('get', '/catalogue/v1/restaurants/:id', reply(restaurant));
}

export function mockCheckout() {
  mockShop();
  mock(
    'get',
    '/delivery/v1/restaurants/r1/delivery-slots',
    reply({ timezone: 'Europe/Paris', slots: [slot] }),
  );
}

export function mockPayment() {
  mock('get', '/order/v1/cart', reply(cartOf(0)));
  mock('get', '/order/v1/orders/o1', reply(order));
  mock('get', '/delivery/v1/orders/o1/delivery', reply({}, 404));
}

export const clientProfile = {
  id: 'user-1',
  email: 'client@example.test',
  firstName: 'Léa',
  lastName: 'Bernard',
};
