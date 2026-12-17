import { screen } from '@testing-library/react';
import { session } from '../auth/session';
import { mock, offline, reply, signIn } from '../test/api';
import { cartOf } from '../test/fixtures';
import { renderApp } from '../test/render';
import { tokens } from '../test/tokens';
import { loadPreferences } from './preferences';

async function open(path: string) {
  await signIn();
  mock('get', '/order/v1/cart', reply(cartOf(0)));
  return renderApp(path);
}

async function submitNewName(response: Response) {
  const update = mock('patch', '/auth/api/auth/me', response);
  const { user } = await open('/profil/informations');
  await user.clear(screen.getByLabelText('Prénom'));
  await user.type(screen.getByLabelText('Prénom'), 'Camille');
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  return update;
}

describe('profil', () => {
  it('envoie les informations puis renouvelle la session', async () => {
    mock('post', '/auth/api/auth/refresh', reply(tokens(900_000, 'b')));

    const update = await submitNewName(reply());

    expect(await screen.findByRole('alert')).toHaveTextContent('mis à jour');
    expect(update[0]!.body).toMatchObject({ firstName: 'Camille' });
    expect(update[0]!.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(session.get().tokens?.refreshToken).toBe('refresh-b');
  });

  it('prévient tant que l’API ne propose pas la route', async () => {
    await submitNewName(reply({}, 404));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'pas encore disponible',
    );
  });

  it('affiche une panne du service', async () => {
    await submitNewName(reply({}, 503));

    expect(await screen.findByRole('alert')).toHaveTextContent('indisponible');
  });

  it('déconnecte le client', async () => {
    const { user, router } = await open('/profil');

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(router.state.location.pathname).toBe('/connexion');
    expect(session.get().tokens).toBeNull();
  });

  it('conserve les préférences dans le navigateur', async () => {
    mock(
      'get',
      '/catalogue/v1/cuisine-types',
      reply({ items: [{ id: 'c1', slug: 'burgers', name: 'Burgers' }] }),
    );
    const { user } = await open('/profil/preferences');
    const cuisine = await screen.findByLabelText('Burgers');

    await user.click(cuisine);
    await user.click(cuisine);
    await user.click(cuisine);
    await user.type(
      screen.getByLabelText('Adresse de livraison habituelle'),
      '1 rue des Lois',
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(screen.getByRole('alert')).toHaveTextContent('enregistrées');
    expect(loadPreferences('user-1')).toEqual({
      address: '1 rue des Lois',
      cuisines: ['burgers'],
    });
  });

  it('signale des cuisines impossibles à charger', async () => {
    mock('get', '/catalogue/v1/cuisine-types', offline);

    await open('/profil/preferences');

    expect(await screen.findByRole('alert')).toHaveTextContent('réseau');
  });
});
