import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { session } from '../auth/session';
import { json, tokens } from '../test/tokens';
import { PersonalInfoPage } from './PersonalInfoPage';

async function submitNewName(...responses: Response[]) {
  const fetchMock = vi.fn().mockResolvedValueOnce(json(tokens()));
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response));
  vi.stubGlobal('fetch', fetchMock);
  await session.login('client@example.test', 'secret');

  render(
    <MemoryRouter>
      <PersonalInfoPage />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('Prénom'));
  await user.type(screen.getByLabelText('Prénom'), 'Camille');
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  return fetchMock;
}

describe('modification du profil', () => {
  it('envoie les informations puis renouvelle la session', async () => {
    const fetchMock = await submitNewName(
      new Response(null, { status: 204 }),
      json(tokens(900_000, 'b')),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('mis à jour');
    const [path, init] = fetchMock.mock.calls[1]!;
    expect(path).toBe('/auth/api/auth/me');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toMatchObject({ firstName: 'Camille' });
    expect(session.get().tokens?.refreshToken).toBe('refresh-b');
  });

  it('prévient tant que l’API ne propose pas la route', async () => {
    await submitNewName(new Response(null, { status: 404 }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'pas encore disponible',
    );
  });
});
