import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { json, tokens } from '../test/tokens';
import { routes } from './routes';

function open(path: string) {
  render(
    <RouterProvider
      router={createMemoryRouter(routes, { initialEntries: [path] })}
    />,
  );
}

async function logIn() {
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText('Adresse e-mail'),
    'client@example.test',
  );
  await user.type(screen.getByLabelText('Mot de passe'), 'secret');
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
}

describe('parcours compte', () => {
  it('redirige vers la connexion puis revient à la page demandée', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(tokens())));
    open('/profil/informations');

    await logIn();

    expect(await screen.findByDisplayValue('Léa')).toBeInTheDocument();
  });

  it('affiche le message du service en cas d’échec', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(json({ detail: 'Identifiants invalides.' }, 401)),
    );
    open('/connexion');

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Identifiants invalides.',
    );
  });

  it('signale un lien de réinitialisation incomplet', () => {
    open('/reinitialiser-mot-de-passe');

    expect(screen.getByRole('alert')).toHaveTextContent('lien est incomplet');
  });
});
