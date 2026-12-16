import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../app/routes';
import { session } from '../auth/session';
import { json, tokens } from '../test/tokens';

const restaurant = {
  id: 'r1',
  slug: 'smash',
  name: 'Smash',
  address: { city: 'Toulouse', countryIsoCode: 'FR' },
  deliveryFeeCents: 100,
  minimumOrderCents: 500,
};

const cart = {
  restaurant: { id: 'r1', name: 'Smash' },
  items: [
    {
      id: 'l1',
      productId: 'p1',
      name: 'Burger',
      choices: [],
      unitPriceCents: 1000,
      quantity: 1,
      lineTotalCents: 1000,
    },
  ],
  itemsCount: 1,
  itemsTotalCents: 1000,
};

const order = {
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

const slot = {
  startsAt: '2026-12-16T19:00:00+01:00',
  endsAt: '2026-12-16T19:15:00+01:00',
};

async function open(
  path: string,
  paymentStatus = 'accepted',
  delivery?: object,
) {
  const payment = {
    id: 'pay1',
    status: paymentStatus,
    failureReason: paymentStatus === 'refused' ? 'Carte refusée' : null,
  };
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const post = init?.method === 'POST';
    if (url === '/auth/api/auth/login') return json(tokens());
    if (url === '/order/v1/cart') return json(cart);
    if (url.includes('/delivery-slots'))
      return json({ timezone: 'Europe/Paris', slots: [slot] });
    if (url === '/delivery/v1/orders/o1/delivery')
      return delivery ? json(delivery) : json({}, 404);
    if (url === '/delivery/v1/deliveries/d1/tracking')
      return json({
        trackingOpen: true,
        courierPosition: {
          latitude: 43.6,
          longitude: 1.44,
          recordedAt: new Date().toISOString(),
        },
      });
    if (url === '/order/v1/orders' && post) return json(order, 201);
    if (url.startsWith('/order/v1/orders?'))
      return json({ items: [order], total: 1 });
    if (url === '/order/v1/orders/o1') return json(order);
    if (url === '/order/v1/orders/o1/payments')
      return json(
        post ? { ...payment, clientSecret: 'fake_pi_1_secret_x' } : [payment],
      );
    return json(restaurant);
  });
  vi.stubGlobal('fetch', fetchMock);
  await session.login('client@example.test', 'secret');

  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return { fetchMock, router };
}

describe('commande', () => {
  it('crée la commande avec le créneau choisi puis passe au paiement', async () => {
    const { fetchMock, router } = await open('/commande');
    const user = userEvent.setup();
    const submit = await screen.findByRole('button', {
      name: 'Continuer vers le paiement',
    });

    await user.click(submit);
    expect(screen.getByRole('alert')).toHaveTextContent('Complétez');

    await user.type(screen.getByLabelText('Adresse'), '1 rue des Lois');
    await user.type(screen.getByLabelText('Code postal'), '31000');
    await user.type(screen.getByLabelText('Ville'), 'Toulouse');
    await user.type(screen.getByLabelText('Téléphone'), '+33 6 12 34 56 78');
    await user.click(await screen.findByLabelText('19:00 – 19:15'));
    await user.click(submit);

    expect(
      await screen.findByRole('button', { name: /Payer 11,00/ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/commandes/o1/paiement');
    const call = fetchMock.mock.calls.find(
      ([url, init]) => url === '/order/v1/orders' && init?.method === 'POST',
    )!;
    expect(JSON.parse(call[1]!.body as string)).toMatchObject({
      customer: { phone: '+33612345678' },
      shippingAddress: { countryIsoCode: 'FR' },
      requestedDeliveryAt: slot.startsAt,
    });
  });

  it('confirme la commande une fois le paiement accepté', async () => {
    const { router } = await open('/commandes/o1/paiement');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /Payer/ }));

    expect(
      await screen.findByText(
        'Paiement accepté, votre commande est confirmée.',
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/commandes/o1');
  });

  it('explique le refus du paiement et permet de réessayer', async () => {
    await open('/commandes/o1/paiement', 'refused');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /Payer/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Paiement refusé : Carte refusée',
    );
    expect(screen.getByRole('button', { name: /Payer/ })).toBeEnabled();
  });

  it('montre le livreur sur la carte pendant la livraison', async () => {
    await open('/commandes/o1', 'accepted', {
      id: 'd1',
      status: 'in_delivery',
      scheduledAt: slot.startsAt,
      statusHistory: [],
      late: false,
    });

    expect(await screen.findByTitle('Livreur')).toBeInTheDocument();
    expect(screen.getByText('Position du livreur à jour.')).toBeInTheDocument();
  });

  it('liste les commandes et ouvre leur détail', async () => {
    await open('/commandes');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: /GF-0001/ }));

    expect(
      await screen.findByRole('heading', { name: 'En attente de paiement' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 rue des Lois', { exact: false })).toBeVisible();
  });
});
