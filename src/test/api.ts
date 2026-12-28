import { http, HttpResponse, type JsonBodyType } from 'msw';
import { session } from '../auth/session';
import { server } from './server';
import { tokens } from './tokens';

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

export type Sent = { headers: Headers; body: unknown; url: URL };

export function reply(body: JsonBodyType = null, status = 200) {
  return body === null
    ? new HttpResponse(null, { status: status === 200 ? 204 : status })
    : HttpResponse.json(body, { status });
}

type Snapshot = { body: string | null; init: ResponseInit };

// Le corps d'une réponse ne se lit qu'une fois : on le lit une seule fois puis on rebâtit
// une réponse neuve à chaque requête (cloner la même réponse échouait sous charge)
async function snapshot(response: Response): Promise<Snapshot> {
  const body = await response.text();
  return {
    body: body === '' ? null : body,
    init: {
      status: response.status,
      statusText: response.statusText,
      headers: [...response.headers],
    },
  };
}

// Les réponses sont servies dans l'ordre, la dernière est répétée
export function mock(
  method: Method,
  path: string,
  ...responses: (Response | (() => Response | Promise<Response>))[]
) {
  const sent: Sent[] = [];
  const snapshots = new Map<number, Promise<Snapshot>>();
  server.use(
    http[method](path, async ({ request }) => {
      const text = await request.text();
      sent.push({
        headers: request.headers,
        body: text ? JSON.parse(text) : undefined,
        url: new URL(request.url),
      });
      const index = Math.min(sent.length, responses.length) - 1;
      const next = responses[index]!;
      if (typeof next === 'function') return next();
      if (!snapshots.has(index)) snapshots.set(index, snapshot(next));
      const { body, init } = await snapshots.get(index)!;
      return new Response(body, init);
    }),
  );
  return sent;
}

export const offline = () => HttpResponse.error();

export async function signIn(lifetimeMs?: number) {
  mock('post', '/auth/api/auth/login', reply(tokens(lifetimeMs)));
  await session.login('client@example.test', 'secret');
}
