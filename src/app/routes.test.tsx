import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { session } from '../auth/session';
import { mock, offline, reply, signIn } from '../test/api';
import { cartOf, clientProfile } from '../test/fixtures';
import { renderApp } from '../test/render';
import { tokens } from '../test/tokens';

const LOGIN = '/auth/api/auth/login';
const PASSWORD = 'un-mot-de-passe';

async function logIn(user: UserEvent) {
  await user.type(
    screen.getByLabelText('Adresse e-mail'),
    'client@example.test',
  );
  await user.type(screen.getByLabelText('Mot de passe'), 'secret');
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
}

async function register(user: UserEvent, confirmation = PASSWORD) {
  await user.type(screen.getByLabelText('Prénom'), ' Léa ');
  await user.type(screen.getByLabelText('Nom'), 'Bernard');
  await user.type(
    screen.getByLabelText('Adresse e-mail'),
    'client@example.test',
  );
  await user.type(screen.getByLabelText(/^Mot de passe/), PASSWORD);
  await user.type(
    screen.getByLabelText('Confirmer le mot de passe'),
    confirmation,
  );
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

async function choosePassword(user: UserEvent, confirmation = PASSWORD) {
  await user.type(screen.getByLabelText('Nouveau mot de passe'), PASSWORD);
  await user.type(
    screen.getByLabelText('Confirmer le mot de passe'),
    confirmation,
  );
  await user.click(
    screen.getByRole('button', { name: 'Modifier le mot de passe' }),
  );
}

describe('connexion', () => {
  it('redirige vers la connexion puis revient à la page demandée', async () => {
    const login = mock('post', LOGIN, reply(tokens()));
    mock('get', '/auth/api/auth/me', reply(clientProfile));
    mock('get', '/order/v1/cart', reply(cartOf(0)));
    const { user, router } = renderApp('/profil/informations');

    await logIn(user);

    expect(await screen.findByDisplayValue('Léa')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profil/informations');
    expect(login[0]!.body).toEqual({
      email: 'client@example.test',
      password: 'secret',
    });
  });

  it.each([
    [
      'des identifiants refusés',
      () => reply({ detail: 'Identifiants invalides.' }, 401),
      'Identifiants invalides.',
    ],
    ['une erreur serveur', () => reply({}, 500), 'La requête a échoué (500).'],
    ['une coupure réseau', offline, 'Connexion au serveur impossible'],
  ])('explique %s et permet de réessayer', async (_, response, message) => {
    mock('post', LOGIN, response);
    const { user } = renderApp('/connexion');

    await logIn(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeEnabled();
  });

  it('signale une session expirée', async () => {
    await signIn(0);
    mock('post', '/auth/api/auth/refresh', reply({}, 401));
    mock('get', '/order/v1/cart', reply(cartOf(0)));

    renderApp('/profil');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Votre session a expiré',
    );
  });
});

describe('inscription', () => {
  it('crée le compte puis connecte le client', async () => {
    const created = mock('post', '/auth/api/auth/register', reply());
    mock('post', LOGIN, reply(tokens()));
    mock('get', '/order/v1/cart', reply(cartOf(0)));
    mock('get', '/catalogue/v1/restaurants', reply({ items: [], total: 0 }));
    mock('get', '/catalogue/v1/cuisine-types', reply([]));
    const { user, router } = renderApp('/inscription');

    await register(user);

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/restaurants'),
    );
    expect(created[0]!.body).toEqual({
      firstName: 'Léa',
      lastName: 'Bernard',
      email: 'client@example.test',
      password: PASSWORD,
    });
  });

  it('n’envoie rien si la confirmation diffère', async () => {
    const { user } = renderApp('/inscription');

    await register(user, 'un-autre-mot-de-passe');

    expect(screen.getByRole('alert')).toHaveTextContent('correspondent pas');
  });

  it('affiche le refus d’une adresse déjà utilisée', async () => {
    mock(
      'post',
      '/auth/api/auth/register',
      reply({ detail: 'Cette adresse est déjà utilisée.' }, 409),
    );
    const { user } = renderApp('/inscription');

    await register(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('déjà utilisée');
    expect(session.get().tokens).toBeNull();
  });
});

describe('mot de passe oublié', () => {
  it('demande l’envoi du lien', async () => {
    const forgot = mock('post', '/auth/api/auth/forgot-password', reply());
    const { user } = renderApp('/mot-de-passe-oublie');

    await user.type(
      screen.getByLabelText('Adresse e-mail'),
      'client@example.test',
    );
    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(
      await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' }),
    ).toBeInTheDocument();
    expect(forgot[0]!.body).toEqual({ email: 'client@example.test' });
  });

  it('signale un lien de réinitialisation incomplet', () => {
    renderApp('/reinitialiser-mot-de-passe');

    expect(screen.getByRole('alert')).toHaveTextContent('lien est incomplet');
  });

  const link = '/reinitialiser-mot-de-passe?email=client@example.test&token=t1';

  it('enregistre le nouveau mot de passe avec le jeton du lien', async () => {
    const reset = mock('post', '/auth/api/auth/reset-password', reply());
    const { user } = renderApp(link);

    await choosePassword(user);

    expect(
      await screen.findByRole('heading', { name: 'Mot de passe modifié' }),
    ).toBeInTheDocument();
    expect(reset[0]!.body).toEqual({
      email: 'client@example.test',
      token: 't1',
      newPassword: PASSWORD,
    });
  });

  it('n’envoie rien si la confirmation diffère', async () => {
    const { user } = renderApp(link);

    await choosePassword(user, 'un-autre-mot-de-passe');

    expect(screen.getByRole('alert')).toHaveTextContent('correspondent pas');
  });
});
