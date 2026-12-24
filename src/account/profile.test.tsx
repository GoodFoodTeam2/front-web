import { screen } from '@testing-library/react';
import { session } from '../auth/session';
import { mock, offline, reply, signIn } from '../test/api';
import { cartOf, clientProfile } from '../test/fixtures';
import { renderApp } from '../test/render';
import { tokens } from '../test/tokens';
import { loadPreferences } from './preferences';

async function open(path: string) {
  await signIn();
  mock('get', '/auth/api/auth/me', reply(clientProfile));
  mock('get', '/order/v1/cart', reply(cartOf(0)));
  return renderApp(path);
}

async function submitNewName(response: Response) {
  const update = mock('patch', '/auth/api/auth/me', response);
  const { user } = await open('/profil/informations');
  const email = await screen.findByLabelText('Adresse e-mail');
  expect(email).toHaveValue(clientProfile.email);
  expect(email).toHaveProperty('readOnly', true);
  await user.clear(screen.getByLabelText('Prénom'));
  await user.type(screen.getByLabelText('Prénom'), 'Camille');
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  return update;
}

describe('profil', () => {
  it('envoie les informations puis renouvelle la session', async () => {
    mock('post', '/auth/api/auth/refresh', reply(tokens(900_000, 'b')));

    const update = await submitNewName(
      reply({ ...clientProfile, firstName: 'Camille' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('mis à jour');
    expect(update[0]!.body).toEqual({
      firstName: 'Camille',
      lastName: 'Bernard',
    });
    expect(update[0]!.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(session.get().tokens?.refreshToken).toBe('refresh-b');
  });

  it('affiche le refus des données du profil', async () => {
    await submitNewName(
      reply({ errors: { FirstName: ['Prénom invalide.'] } }, 400),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Prénom invalide.',
    );
  });

  it('affiche le profil fourni par le serveur', async () => {
    await open('/profil');

    expect(await screen.findByText('Léa Bernard')).toBeInTheDocument();
    expect(screen.getByText('client@example.test')).toBeInTheDocument();
  });

  it('explique le refus de l’ancien mot de passe puis invite à se reconnecter', async () => {
    const change = mock(
      'put',
      '/auth/api/auth/me/password',
      reply(
        {
          errors: { currentPassword: ['L’ancien mot de passe est incorrect.'] },
        },
        400,
      ),
      reply(),
    );
    const { user, router } = await open('/profil/informations');
    const current = await screen.findByLabelText('Ancien mot de passe');
    const button = screen.getByRole('button', {
      name: 'Modifier le mot de passe',
    });

    await user.type(current, 'Ancien mot de passe incorrect');
    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'Mot de passe de test',
    );
    await user.type(
      screen.getByLabelText('Confirmer le nouveau mot de passe'),
      'Mot de passe de test',
    );
    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'L’ancien mot de passe est incorrect.',
    );
    expect(session.get().tokens).not.toBeNull();

    await user.clear(current);
    await user.type(current, 'Ancien mot de passe correct');
    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mot de passe modifié. Reconnectez-vous.',
    );
    expect(router.state.location.pathname).toBe('/connexion');
    expect(session.get().tokens).toBeNull();
    expect(change[1]!.body).toEqual({
      currentPassword: 'Ancien mot de passe correct',
      newPassword: 'Mot de passe de test',
    });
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
