import { mock, offline, reply, signIn } from '../test/api';
import { tokens } from '../test/tokens';
import { session } from './session';

const REFRESH = '/auth/api/auth/refresh';
const ORDERS = '/order/v1/orders';

const renewed = () => reply(tokens(900_000, 'b'));

describe('session', () => {
  it('renouvelle une seule fois un jeton expiré', async () => {
    await signIn(0);
    const refresh = mock('post', REFRESH, renewed());

    await Promise.all([session.ensureFresh(), session.ensureFresh()]);

    expect(refresh).toHaveLength(1);
    expect(refresh[0]!.body).toEqual({ refreshToken: 'refresh-a' });
    expect(session.get().tokens?.refreshToken).toBe('refresh-b');
  });

  it('signale une session expirée si le renouvellement est refusé', async () => {
    await signIn(0);
    mock('post', REFRESH, reply({}, 401));

    await expect(session.ensureFresh()).rejects.toThrow('session a expiré');

    expect(session.get()).toEqual({ tokens: null, expired: true });
    expect(localStorage.length).toBe(0);
  });

  it('adopte la session renouvelée par un autre onglet', async () => {
    await signIn(0);
    mock('post', REFRESH, () => {
      localStorage.setItem(
        'goodfood.session.v1',
        JSON.stringify(tokens(900_000, 'autre')),
      );
      return reply({}, 401);
    });

    await expect(session.ensureFresh()).resolves.toMatchObject({
      refreshToken: 'refresh-autre',
    });
  });

  it('garde la session quand le service est indisponible', async () => {
    await signIn(0);
    mock('post', REFRESH, reply({}, 503));

    await expect(session.ensureFresh()).rejects.toThrow('indisponible');

    expect(session.get().tokens).not.toBeNull();
  });

  it('garde la session quand le réseau est coupé', async () => {
    await signIn(0);
    mock('post', REFRESH, offline);

    await expect(session.ensureFresh()).rejects.toThrow('réseau');

    expect(session.get().tokens).not.toBeNull();
  });

  it('joint le jeton et rejoue la requête après un 401', async () => {
    await signIn();
    mock('post', REFRESH, renewed());
    const orders = mock('get', ORDERS, reply({}, 401), reply({ ok: true }));

    const response = await session.fetch(ORDERS);

    expect(response.status).toBe(200);
    expect(orders.map((call) => call.headers.get('Authorization'))).toEqual([
      expect.stringMatching(/^Bearer .*\.a$/),
      expect.stringMatching(/^Bearer .*\.b$/),
    ]);
  });

  it('expire la session si la requête rejouée reste refusée', async () => {
    await signIn();
    mock('post', REFRESH, renewed());
    mock('get', ORDERS, reply({}, 401));

    await expect(session.fetch(ORDERS)).rejects.toThrow('session a expiré');

    expect(session.get().tokens).toBeNull();
  });

  it('refuse d’appeler l’API sans session', async () => {
    await expect(session.fetch(ORDERS)).rejects.toThrow('session a expiré');
  });

  it('déconnecte même si le service ne répond pas', async () => {
    await signIn();
    const logout = mock('post', '/auth/api/auth/logout', offline);

    await session.logout();

    expect(logout).toHaveLength(1);
    expect(session.get()).toEqual({ tokens: null, expired: false });
  });

  it('suit les changements venus d’un autre onglet', async () => {
    await signIn();
    localStorage.clear();

    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(session.get().tokens).toBeNull();
  });
});
