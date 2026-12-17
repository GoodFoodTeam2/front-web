import type { Tokens } from '../api/auth';

export function tokens(
  accessLifetimeMs = 900_000,
  name = 'a',
  role = 'Client',
): Tokens {
  const claims = {
    sub: 'user-1',
    email: 'client@example.test',
    given_name: 'Léa',
    family_name: 'Bernard',
    role,
  };
  const payload = btoa(
    String.fromCharCode(...new TextEncoder().encode(JSON.stringify(claims))),
  );
  return {
    accessToken: `header.${payload}.${name}`,
    accessTokenExpiresAtUtc: new Date(
      Date.now() + accessLifetimeMs,
    ).toISOString(),
    refreshToken: `refresh-${name}`,
    refreshTokenExpiresAtUtc: new Date(Date.now() + 86_400_000).toISOString(),
  };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
