import { http, HttpResponse, type JsonBodyType } from 'msw';
import { session } from '../auth/session';
import { server } from './server';
import { tokens } from './tokens';

type Method = 'get' | 'post' | 'patch' | 'delete';

export type Sent = { headers: Headers; body: unknown; url: URL };

export function reply(body: JsonBodyType = null, status = 200) {
  return body === null
    ? new HttpResponse(null, { status: status === 200 ? 204 : status })
    : HttpResponse.json(body, { status });
}

// Les réponses sont servies dans l'ordre, la dernière est répétée
export function mock(
  method: Method,
  path: string,
  ...responses: (Response | (() => Response | Promise<Response>))[]
) {
  const sent: Sent[] = [];
  server.use(
    http[method](path, async ({ request }) => {
      const text = await request.text();
      sent.push({
        headers: request.headers,
        body: text ? JSON.parse(text) : undefined,
        url: new URL(request.url),
      });
      const next = responses[Math.min(sent.length, responses.length) - 1]!;
      return typeof next === 'function' ? next() : next.clone();
    }),
  );
  return sent;
}

export const offline = () => HttpResponse.error();

export async function signIn(lifetimeMs?: number, role?: string) {
  mock('post', '/auth/api/auth/login', reply(tokens(lifetimeMs, 'a', role)));
  await session.login('client@example.test', 'secret');
}
