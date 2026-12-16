import { json, tokens } from '../test/tokens';
import { session } from './session';

async function signIn(lifetimeMs: number) {
  const fetchMock = vi.fn().mockResolvedValueOnce(json(tokens(lifetimeMs)));
  vi.stubGlobal('fetch', fetchMock);
  await session.login('client@example.test', 'secret');
  return fetchMock;
}

describe('session', () => {
  it('renouvelle une seule fois un jeton expiré', async () => {
    const fetchMock = await signIn(0);
    fetchMock.mockResolvedValue(json(tokens(900_000, 'b')));

    await Promise.all([session.ensureFresh(), session.ensureFresh()]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(session.get().tokens?.refreshToken).toBe('refresh-b');
  });

  it('signale une session expirée si le renouvellement est refusé', async () => {
    const fetchMock = await signIn(0);
    fetchMock.mockResolvedValue(json({}, 401));

    await expect(session.ensureFresh()).rejects.toThrow('session a expiré');

    expect(session.get()).toEqual({ tokens: null, expired: true });
  });

  it('garde la session quand le service est indisponible', async () => {
    const fetchMock = await signIn(0);
    fetchMock.mockResolvedValue(json({}, 503));

    await expect(session.ensureFresh()).rejects.toThrow('indisponible');

    expect(session.get().tokens).not.toBeNull();
  });

  it('rejoue une requête après un 401', async () => {
    const fetchMock = await signIn(900_000);
    fetchMock
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json(tokens(900_000, 'b')))
      .mockResolvedValueOnce(json({ ok: true }));

    const response = await session.fetch('/order/v1/orders');

    expect(response.status).toBe(200);
  });
});
