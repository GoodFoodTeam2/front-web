import { mock, offline, reply } from '../test/api';
import { errorMessage, toApiError } from './errors';
import { postJson } from './http';

const UNAVAILABLE =
  'Service momentanément indisponible. Réessayez dans un instant.';

async function messageFor(body: string, status: number, headers?: HeadersInit) {
  const error = await toApiError(new Response(body, { status, headers }));
  expect(error.status).toBe(status);
  return error.message;
}

describe('erreurs de l’API', () => {
  it.each([
    [{ 'Retry-After': '30' }, 'Trop de tentatives, réessayez dans 30 s.'],
    [{}, 'Trop de tentatives, réessayez dans un instant.'],
  ])('annonce le délai après un 429 %o', async (headers, expected) => {
    expect(await messageFor('', 429, headers)).toBe(expected);
  });

  it.each([502, 503, 504])('masque le détail d’un %i', async (status) => {
    expect(await messageFor('<html>', status)).toBe(UNAVAILABLE);
  });

  it.each([
    [{ errors: { Email: ['Adresse invalide.'] } }, 'Adresse invalide.'],
    [{ detail: 'Détail.' }, 'Détail.'],
    [{ title: 'Titre.' }, 'Titre.'],
    [{ message: 'Message.' }, 'Message.'],
    [{}, 'La requête a échoué (400).'],
  ])('lit le message de %o', async (body, expected) => {
    expect(await messageFor(JSON.stringify(body), 400)).toBe(expected);
  });

  it('reste lisible quand la réponse n’est pas du JSON', async () => {
    expect(await messageFor('<html>', 500)).toBe('La requête a échoué (500).');
  });

  it('ne montre pas une erreur technique inattendue', () => {
    expect(errorMessage(new TypeError('boom'))).toBe(UNAVAILABLE);
  });

  it('explique une coupure réseau', async () => {
    mock('post', '/auth/api/auth/login', offline);

    await expect(postJson('/auth/api/auth/login', {})).rejects.toMatchObject({
      status: 0,
      message: 'Connexion au serveur impossible. Vérifiez votre réseau.',
    });
  });

  it('accepte une réponse sans contenu', async () => {
    mock('post', '/auth/api/auth/register', reply());

    await expect(
      postJson('/auth/api/auth/register', {}),
    ).resolves.toBeUndefined();
  });
});
