import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { mock, offline, reply, signIn } from '../test/api';
import {
  cartOf,
  mockCheckout,
  mockPayment,
  order,
  payment,
  paymentSession,
  slot,
} from '../test/fixtures';
import { renderApp } from '../test/render';

const ORDERS = '/order/v1/orders';
const PAYMENTS = '/order/v1/orders/o1/payments';
const SLOTS = '/delivery/v1/restaurants/r1/delivery-slots';
const PAY_PAGE = '/commandes/o1/paiement';

async function open(path: string) {
  await signIn();
  return renderApp(path);
}

async function openCheckout() {
  mockCheckout();
  const view = await open('/commande');
  await screen.findByRole('button', { name: 'Continuer vers le paiement' });
  return view;
}

async function openPayment(path = PAY_PAGE) {
  mockPayment();
  return open(path);
}

async function fill(
  user: UserEvent,
  { phone = '+33 6 12 34 56 78', postalCode = '31000', withSlot = true } = {},
) {
  await user.type(screen.getByLabelText('Adresse'), '1 rue des Lois');
  await user.type(screen.getByLabelText('Code postal'), postalCode);
  await user.type(screen.getByLabelText('Ville'), 'Toulouse');
  await user.type(screen.getByLabelText('Téléphone'), phone);
  if (withSlot) {
    await user.click(await screen.findByLabelText('19:00 – 19:15'));
  }
}

const submit = (user: UserEvent) =>
  user.click(
    screen.getByRole('button', { name: 'Continuer vers le paiement' }),
  );

const pay = async (user: UserEvent) =>
  user.click(await screen.findByRole('button', { name: /Payer/ }));

describe('commande', () => {
  it('crée la commande avec le créneau choisi puis passe au paiement', async () => {
    const created = mock('post', ORDERS, reply(order, 201));
    mock('get', '/order/v1/orders/o1', reply(order));
    const { user, router } = await openCheckout();

    await submit(user);
    expect(screen.getByRole('alert')).toHaveTextContent('Complétez');
    await fill(user);
    await submit(user);

    expect(
      await screen.findByRole('button', { name: /Payer 11,00/ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(PAY_PAGE);
    expect(created).toHaveLength(1);
    expect(created[0]!.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(created[0]!.body).toEqual({
      customer: {
        firstName: 'Léa',
        lastName: 'Bernard',
        email: 'client@example.test',
        phone: '+33612345678',
      },
      shippingAddress: {
        line1: '1 rue des Lois',
        postalCode: '31000',
        city: 'Toulouse',
        countryIsoCode: 'FR',
      },
      requestedDeliveryAt: slot.startsAt,
    });
  });

  it('joint les coordonnées de l’adresse à la commande', async () => {
    mock(
      'get',
      'https://nominatim.openstreetmap.org/search',
      reply([{ lat: '43.6045', lon: '1.444' }]),
    );
    const created = mock('post', ORDERS, reply(order, 201));
    mock('get', '/order/v1/orders/o1', reply(order));
    const { user } = await openCheckout();

    await fill(user);
    await submit(user);

    await vi.waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]!.body).toMatchObject({
      shippingAddress: { latitude: 43.6045, longitude: 1.444 },
    });
  });

  it('localise l’adresse à la demande et réutilise le résultat', async () => {
    const geocoded = mock(
      'get',
      'https://nominatim.openstreetmap.org/search',
      reply([{ lat: '43.6', lon: '1.44' }]),
    );
    const created = mock('post', ORDERS, reply(order, 201));
    mock('get', '/order/v1/orders/o1', reply(order));
    const { user } = await openCheckout();
    const locate = screen.getByRole('button', { name: /Localiser/ });

    expect(locate).toBeDisabled();
    await fill(user);
    await user.click(locate);
    expect(
      await screen.findByText('Destination localisée.'),
    ).toBeInTheDocument();
    await submit(user);

    await vi.waitFor(() => expect(created).toHaveLength(1));
    expect(geocoded).toHaveLength(1);
  });

  it('prévient que l’adresse est introuvable sans bloquer', async () => {
    const { user } = await openCheckout();

    await fill(user);
    await user.click(screen.getByRole('button', { name: /Localiser/ }));

    expect(await screen.findByText(/Adresse introuvable/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Adresse'), ' bis');
    expect(screen.queryByText(/Adresse introuvable/)).not.toBeInTheDocument();
  });

  it.each([
    ['un téléphone invalide', { phone: '0612' }, 'format international'],
    ['un code postal invalide', { postalCode: '1' }, 'code postal valide'],
    ['un créneau manquant', { withSlot: false }, 'Choisissez un créneau'],
  ])('n’envoie rien avec %s', async (_, values, message) => {
    const { user } = await openCheckout();

    await fill(user, values);
    await submit(user);

    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it.each([
    ['une erreur serveur', () => reply({}, 500), '(500)'],
    ['une coupure réseau', offline, 'Connexion au serveur impossible'],
  ])('reste sur la commande après %s', async (_, response, message) => {
    mock('post', ORDERS, response);
    const { user, router } = await openCheckout();

    await fill(user);
    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(router.state.location.pathname).toBe('/commande');
    expect(screen.getByLabelText('Adresse')).toHaveValue('1 rue des Lois');
  });

  it('demande les créneaux du jour et permet de réessayer', async () => {
    mockCheckout();
    const slots = mock(
      'get',
      SLOTS,
      reply({}, 503),
      reply({ timezone: 'Europe/Paris', slots: [] }),
    );
    const { user } = await open('/commande');

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByText('Aucun créneau disponible ce jour-là.'),
    ).toBeInTheDocument();
    expect(slots[0]!.url.searchParams.get('date')).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it('renvoie au panier quand il est vide', async () => {
    mock('get', '/order/v1/cart', reply(cartOf(0)));

    const { router } = await open('/commande');

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/panier'),
    );
  });
});

describe('paiement', () => {
  it('confirme la commande une fois le paiement accepté', async () => {
    const started = mock('post', PAYMENTS, reply(paymentSession()));
    mock('get', PAYMENTS, reply([payment('accepted')]));
    const { user, router } = await openPayment();

    await pay(user);

    expect(
      await screen.findByText(
        'Paiement accepté, votre commande est confirmée.',
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/commandes/o1');
    expect(started).toHaveLength(1);
  });

  it('attend la confirmation en interrogeant le service', async () => {
    mock('post', PAYMENTS, reply(paymentSession()));
    const polled = mock(
      'get',
      PAYMENTS,
      reply([payment('pending')]),
      reply([payment('accepted')]),
    );
    const { user, router } = await openPayment();

    await pay(user);

    expect(screen.getByRole('status')).toHaveTextContent('en cours');
    await vi.waitFor(
      () => expect(router.state.location.pathname).toBe('/commandes/o1'),
      { timeout: 8000 },
    );
    expect(polled.length).toBeGreaterThanOrEqual(2);
  }, 10_000);

  it('explique le refus du paiement et permet de réessayer', async () => {
    mock('post', PAYMENTS, reply(paymentSession()));
    mock('get', PAYMENTS, reply([payment('refused', 'Carte refusée')]));
    const { user } = await openPayment();

    await pay(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Paiement refusé : Carte refusée',
    );
    expect(screen.getByRole('button', { name: /Payer/ })).toBeEnabled();
  });

  it('ne lance qu’un paiement malgré un double clic', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const started = mock('post', PAYMENTS, async () => {
      await held;
      return reply({}, 500);
    });
    const { user } = await openPayment();
    const button = await screen.findByRole('button', { name: /Payer/ });

    await user.dblClick(button);

    expect(button).toBeDisabled();
    release();
    expect(await screen.findByRole('alert')).toHaveTextContent('(500)');
    expect(started).toHaveLength(1);
  });

  it('permet de réessayer après une coupure réseau', async () => {
    mock('post', PAYMENTS, offline);
    const { user } = await openPayment();

    await pay(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('réseau');
    expect(screen.getByRole('button', { name: /Payer/ })).toBeEnabled();
  });

  it('reprend le suivi au retour du prestataire', async () => {
    mock('get', PAYMENTS, reply([payment('accepted')]));

    const { router } = await openPayment(
      `${PAY_PAGE}?redirect_status=succeeded`,
    );

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/commandes/o1'),
    );
  });

  it('ne fait pas repayer une commande déjà réglée', async () => {
    mockPayment();
    mock('get', '/order/v1/orders/o1', reply({ ...order, status: 'paid' }));

    const { router } = await open(PAY_PAGE);

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/commandes/o1'),
    );
  });
});

describe('suivi et historique', () => {
  it('montre le livreur sur la carte pendant la livraison', async () => {
    mockPayment();
    mock(
      'get',
      '/delivery/v1/orders/o1/delivery',
      reply({
        id: 'd1',
        status: 'in_delivery',
        scheduledAt: slot.startsAt,
        statusHistory: [],
        late: false,
      }),
    );
    mock(
      'get',
      '/delivery/v1/deliveries/d1/tracking',
      reply({
        trackingOpen: true,
        courierPosition: {
          latitude: 43.6,
          longitude: 1.44,
          recordedAt: new Date().toISOString(),
        },
        address: { ...order.shippingAddress, latitude: 43.61, longitude: 1.45 },
      }),
    );
    mock('get', '/catalogue/v1/restaurants/:id', reply({}, 404));

    await open('/commandes/o1');

    expect(await screen.findByTitle('Livreur')).toBeInTheDocument();
    expect(screen.getByText('Position du livreur à jour.')).toBeInTheDocument();
    expect(screen.getByTitle('Adresse de livraison')).toBeInTheDocument();
  });

  it('liste les commandes et ouvre leur détail', async () => {
    mockPayment();
    mock('get', ORDERS, reply({ items: [order], total: 1 }));
    const { user } = await open('/commandes');

    await user.click(await screen.findByRole('link', { name: /GF-0001/ }));

    expect(
      await screen.findByRole('heading', { name: 'En attente de paiement' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 rue des Lois', { exact: false })).toBeVisible();
  });
});
