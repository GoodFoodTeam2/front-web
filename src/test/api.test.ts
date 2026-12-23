import { describe, expect, it } from 'vitest';
import { mock, reply } from './api';

const get = (path: string) => fetch(`http://localhost:3000${path}`);

describe('mock', () => {
  it('sert la même réponse à des requêtes simultanées', async () => {
    const sent = mock('get', '/demo', reply({ ok: true }));

    const responses = await Promise.all(
      Array.from({ length: 25 }, () => get('/demo')),
    );
    const bodies = await Promise.all(responses.map((r) => r.json()));

    expect(bodies).toEqual(Array(25).fill({ ok: true }));
    expect(sent).toHaveLength(25);
  });

  it('sert les réponses dans l’ordre puis répète la dernière', async () => {
    mock('get', '/demo', reply({ n: 1 }), reply({ n: 2 }, 201));

    const first = await get('/demo');
    const second = await get('/demo');
    const third = await get('/demo');

    expect([first.status, second.status, third.status]).toEqual([
      200, 201, 201,
    ]);
    expect(await third.json()).toEqual({ n: 2 });
  });

  it('conserve un corps vide et le statut 204', async () => {
    mock('get', '/demo', reply());

    const response = await get('/demo');

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
  });
});
