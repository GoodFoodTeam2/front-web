import { ApiError, toApiError } from './errors';

export async function send(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  try {
    return await fetch(path, init);
  } catch {
    throw new ApiError(
      'Connexion au serveur impossible. Vérifiez votre réseau.',
      0,
    );
  }
}

export async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw await toApiError(response);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function postJson<T = void>(
  path: string,
  body: unknown,
): Promise<T> {
  const response = await send(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  return readJson<T>(response);
}
