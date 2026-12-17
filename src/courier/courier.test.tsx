import { screen, within } from '@testing-library/react';
import { violations } from '../test/a11y';
import { mock, reply, signIn } from '../test/api';
import { cartOf } from '../test/fixtures';
import { renderApp } from '../test/render';
import { tokens } from '../test/tokens';
import { clearRestaurantCache } from './useRestaurant';

const DELIVERIES = '/delivery/v1/deliveries';
const scheduledAt = '2026-12-17T18:00:00Z';

const restaurant = {
  id: 'r1',
  slug: 'smash',
  name: 'Smash Oberkampf',
  address: {
    city: 'Paris',
    countryIsoCode: 'FR',
    latitude: 48.86,
    longitude: 2.37,
  },
};

const offer = {
  id: 'd2',
  orderNumber: 'GF-0002',
  restaurantId: 'r1',
  status: 'ready',
  scheduledAt,
  postalCode: '75011',
  city: 'Paris',
  countryIsoCode: 'FR',
  late: false,
  delayMinutes: null as number | null,
};

function delivery(status: string, overrides = {}) {
  return {
    id: 'd1',
    orderNumber: 'GF-0001',
    restaurantId: 'r1',
    status,
    scheduledAt,
    statusHistory: [{ status: 'scheduled', at: '2026-12-17T17:00:00Z' }],
    address: {
      line1: '12 rue Oberkampf',
      line2: null,
      postalCode: '75011',
      city: 'Paris',
      countryIsoCode: 'FR',
      instructions: 'Digicode 1234',
    },
    contact: { firstName: 'Léa', lastName: 'Bernard', phone: '06 12 34 56 78' },
    late: false,
    delayMinutes: null,
    ...overrides,
  };
}

const withStep = (status: string, base = delivery('ready')) => ({
  ...base,
  status,
  statusHistory: [
    ...base.statusHistory,
    { status, at: '2026-12-17T18:05:00Z' },
  ],
});

async function asCourier() {
  await signIn(undefined, 'Courier');
  mock('get', '/catalogue/v1/restaurants/:id', reply(restaurant));
}

function mockHome(mine = [delivery('ready')], available = [offer]) {
  mock('get', `${DELIVERIES}/mine`, reply({ items: mine, total: mine.length }));
  return mock(
    'get',
    `${DELIVERIES}/available`,
    reply({ items: available, total: available.length }),
  );
}

beforeEach(() => clearRestaurantCache());

describe('accès à l’espace livreur', () => {
  it('amène le livreur sur son espace après la connexion', async () => {
    mock(
      'post',
      '/auth/api/auth/login',
      reply(tokens(undefined, 'a', 'Courier')),
    );
    mock('get', '/catalogue/v1/restaurants/:id', reply(restaurant));
    mockHome();
    const { user, router } = renderApp('/connexion');

    await user.type(
      screen.getByLabelText('Adresse e-mail'),
      'livreur@example.test',
    );
    await user.type(screen.getByLabelText('Mot de passe'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(
      await screen.findByRole('heading', { name: 'Bonjour Léa' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/livreur');
  });

  it('renvoie le livreur vers son espace depuis les pages client', async () => {
    await asCourier();
    mockHome();
    const { router } = renderApp('/panier');

    expect(
      await screen.findByRole('heading', { name: 'Mes livraisons' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/livreur');
  });

  it('refuse l’espace livreur aux clients', async () => {
    await signIn();
    mock('get', '/order/v1/cart', reply(cartOf(0)));
    mock('get', '/catalogue/v1/restaurants', reply({ items: [], total: 0 }));
    const { router } = renderApp('/livreur');

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/restaurants'),
    );
  });
});

describe('courses du livreur', () => {
  it('montre ses livraisons et les commandes disponibles', async () => {
    await asCourier();
    mockHome();
    renderApp('/livreur');

    const mine = await screen.findByRole('link', { name: /GF-0001/ });
    expect(mine).toHaveTextContent('Prête à récupérer');
    expect(
      await within(mine).findByText(/Smash Oberkampf → Paris/),
    ).toBeVisible();
    const card = screen.getByRole('article', { name: 'Commande GF-0002' });
    expect(within(card).getByText(/75011 Paris/)).toBeVisible();
  });

  it('indique l’absence de commandes', async () => {
    await asCourier();
    mockHome([], []);
    renderApp('/livreur');

    expect(await screen.findByText('Aucune livraison en cours.')).toBeVisible();
    expect(
      screen.getByText('Aucune commande prête pour le moment.'),
    ).toBeVisible();
  });

  it('signale une commande en retard', async () => {
    await asCourier();
    mockHome([], [{ ...offer, late: true, delayMinutes: 7 }]);
    renderApp('/livreur');

    expect(await screen.findByText('En retard de 7 min')).toBeVisible();
  });

  it('prend une course et ouvre son détail', async () => {
    await asCourier();
    mockHome([]);
    const claim = mock(
      'post',
      `${DELIVERIES}/d2/claim`,
      reply(delivery('ready', { id: 'd2' })),
    );
    mock('get', `${DELIVERIES}/d2`, reply(delivery('ready', { id: 'd2' })));
    const { user, router } = renderApp('/livreur');

    await user.click(
      await screen.findByRole('button', { name: 'Prendre la course' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Prête à récupérer' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/livreur/livraisons/d2');
    expect(claim).toHaveLength(1);
  });

  it('explique qu’un autre livreur a été plus rapide et rafraîchit la liste', async () => {
    await asCourier();
    const available = mockHome([]);
    mock(
      'post',
      `${DELIVERIES}/d2/claim`,
      reply({ message: 'Livraison déjà réservée par un autre livreur' }, 409),
    );
    const { user } = renderApp('/livreur');

    await user.click(
      await screen.findByRole('button', { name: 'Prendre la course' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('déjà réservée');
    await vi.waitFor(() => expect(available.length).toBeGreaterThan(1));
  });
});

describe('détail d’une livraison', () => {
  async function open(current: ReturnType<typeof delivery>) {
    await asCourier();
    mock('get', `${DELIVERIES}/d1`, reply(current));
    return renderApp('/livreur/livraisons/d1');
  }

  it('donne l’adresse, les consignes et le contact du client', async () => {
    await open(delivery('ready'));

    expect(await screen.findByText('Digicode 1234')).toBeVisible();
    expect(screen.getByText(/12 rue Oberkampf/)).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Appeler le client' }),
    ).toHaveAttribute('href', 'tel:0612345678');
    expect(
      screen.getByRole('link', { name: 'Itinéraire vers le client' }),
    ).toHaveAttribute('href', expect.stringContaining('12%20rue%20Oberkampf'));
    expect(
      await screen.findByRole('link', {
        name: 'Itinéraire vers le restaurant',
      }),
    ).toHaveAttribute('href', expect.stringContaining('48.86%2C2.37'));
  });

  it('fait attendre le livreur pendant la préparation', async () => {
    await open(delivery('preparing'));

    expect(
      await screen.findByText(/Le restaurant prépare la commande/),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /je pars/ }),
    ).not.toBeInTheDocument();
  });

  it('enregistre le départ du livreur', async () => {
    const { user } = await open(delivery('ready'));
    const sent = mock(
      'post',
      `${DELIVERIES}/d1/status`,
      reply(withStep('in_delivery')),
    );

    await user.click(await screen.findByRole('button', { name: /je pars/ }));

    expect(
      await screen.findByRole('heading', { name: 'En livraison' }),
    ).toBeVisible();
    expect(sent[0]!.body).toEqual({ status: 'in_delivery' });
    expect(
      screen.queryByRole('button', { name: /désister/ }),
    ).not.toBeInTheDocument();
  });

  it('enregistre la remise au client', async () => {
    const { user } = await open(withStep('in_delivery'));
    const sent = mock(
      'post',
      `${DELIVERIES}/d1/status`,
      reply(withStep('delivered', withStep('in_delivery'))),
    );

    await user.click(
      await screen.findByRole('button', { name: 'Commande remise au client' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Livrée' }),
    ).toBeVisible();
    expect(sent[0]!.body).toEqual({ status: 'delivered' });
    expect(
      screen.getByRole('link', { name: 'Retour à mes livraisons' }),
    ).toBeVisible();
  });

  it('demande la raison d’un échec de livraison', async () => {
    const { user } = await open(withStep('in_delivery'));
    const sent = mock(
      'post',
      `${DELIVERIES}/d1/status`,
      reply(withStep('failed', withStep('in_delivery'))),
    );

    await user.click(
      await screen.findByRole('button', { name: 'Livraison impossible' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Confirmer l’échec de livraison' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Indiquez pourquoi');
    expect(sent).toHaveLength(0);

    await user.type(
      screen.getByLabelText('Que s’est-il passé ?'),
      ' Client absent ',
    );
    await user.click(
      screen.getByRole('button', { name: 'Confirmer l’échec de livraison' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Livraison impossible' }),
    ).toBeVisible();
    expect(sent[0]!.body).toEqual({
      status: 'failed',
      reason: 'Client absent',
    });
  });

  it('permet de se désister avant le départ', async () => {
    const { user, router } = await open(delivery('ready'));
    const released = mock('delete', `${DELIVERIES}/d1/claim`, reply());
    mockHome([]);

    await user.click(await screen.findByRole('button', { name: /désister/ }));

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/livreur'),
    );
    expect(released).toHaveLength(1);
  });

  it('affiche l’erreur d’une action refusée', async () => {
    const { user } = await open(delivery('ready'));
    mock(
      'post',
      `${DELIVERIES}/d1/status`,
      reply({ message: 'Transition impossible : ready → in_delivery' }, 409),
    );

    await user.click(await screen.findByRole('button', { name: /je pars/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Transition impossible',
    );
  });

  it('indique une livraison introuvable', async () => {
    await asCourier();
    mock(
      'get',
      `${DELIVERIES}/d1`,
      reply({ message: 'Livraison introuvable' }, 404),
    );
    renderApp('/livreur/livraisons/d1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Livraison introuvable',
    );
  });
});

describe('partage de position', () => {
  const geolocation = { watchPosition: vi.fn(), clearWatch: vi.fn() };

  beforeEach(() => {
    Object.defineProperty(window, 'isSecureContext', {
      value: true,
      configurable: true,
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: geolocation,
      configurable: true,
    });
    geolocation.watchPosition.mockReset().mockReturnValue(7);
    geolocation.clearWatch.mockReset();
  });

  afterEach(() => {
    Object.defineProperty(window, 'isSecureContext', {
      value: false,
      configurable: true,
    });
  });

  async function inDelivery() {
    await asCourier();
    mock('get', `${DELIVERIES}/d1`, reply(withStep('in_delivery')));
    const view = renderApp('/livreur/livraisons/d1');
    await screen.findByRole('heading', { name: 'En livraison' });
    await vi.waitFor(() =>
      expect(geolocation.watchPosition).toHaveBeenCalled(),
    );
    const [onPosition, onError] = geolocation.watchPosition.mock.calls[0]!;
    return { ...view, onPosition, onError };
  }

  it('envoie la position du téléphone pendant la livraison', async () => {
    const sent = mock('post', `${DELIVERIES}/d1/position`, reply());
    const { onPosition, unmount } = await inDelivery();
    const timestamp = Date.parse('2026-12-17T18:06:00Z');

    onPosition({ coords: { latitude: 48.865, longitude: 2.38 }, timestamp });
    onPosition({ coords: { latitude: 48.866, longitude: 2.381 }, timestamp });

    expect(
      await screen.findByText('Position partagée avec le client.'),
    ).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.body).toEqual({
      latitude: 48.865,
      longitude: 2.38,
      recordedAt: '2026-12-17T18:06:00.000Z',
    });
    unmount();
    expect(geolocation.clearWatch).toHaveBeenCalledWith(7);
  });

  it('signale une position refusée par le serveur', async () => {
    mock(
      'post',
      `${DELIVERIES}/d1/position`,
      reply({ message: 'Position refusée : trop ancienne' }, 422),
    );
    const { onPosition } = await inDelivery();

    onPosition({
      coords: { latitude: 48.865, longitude: 2.38 },
      timestamp: Date.now(),
    });

    expect(
      await screen.findByText('Position refusée : trop ancienne'),
    ).toBeVisible();
  });

  it.each([
    [1, 'Partage de position refusé'],
    [2, 'Position introuvable pour le moment.'],
  ])('explique une erreur de localisation (code %i)', async (code, message) => {
    const { onError } = await inDelivery();

    onError({ code, PERMISSION_DENIED: 1 });

    expect(await screen.findByText(new RegExp(message))).toBeVisible();
  });

  it('prévient quand la page n’est pas sécurisée', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      value: false,
      configurable: true,
    });
    await asCourier();
    mock('get', `${DELIVERIES}/d1`, reply(withStep('in_delivery')));
    renderApp('/livreur/livraisons/d1');

    expect(
      await screen.findByText(/connexion sécurisée requise/),
    ).toBeVisible();
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
  });
});

describe('accessibilité de l’espace livreur', () => {
  it('ne relève aucune violation sur la liste des courses', async () => {
    await asCourier();
    mockHome();
    renderApp('/livreur');
    await screen.findByRole('button', { name: 'Prendre la course' });

    expect(await violations()).toEqual([]);
  });

  it('ne relève aucune violation sur une livraison en cours', async () => {
    await asCourier();
    mock('get', `${DELIVERIES}/d1`, reply(withStep('in_delivery')));
    const { user } = renderApp('/livreur/livraisons/d1');
    await user.click(
      await screen.findByRole('button', { name: 'Livraison impossible' }),
    );

    expect(await violations()).toEqual([]);
  });
});
