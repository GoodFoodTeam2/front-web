import { screen } from '@testing-library/react';
import { violations } from '../test/a11y';
import { mock, reply, signIn } from '../test/api';
import { mockCheckout, mockPayment, mockShop, order } from '../test/fixtures';
import { renderApp } from '../test/render';

describe('accessibilité', () => {
  it.each([
    ['/connexion', 'Se connecter'],
    ['/inscription', 'Créer mon compte'],
    ['/mot-de-passe-oublie', 'Envoyer le lien'],
  ])('ne relève aucune violation sur %s', async (path, button) => {
    renderApp(path);
    await screen.findByRole('button', { name: button });

    expect(await violations()).toEqual([]);
  });

  it('ne relève aucune violation sur le panier', async () => {
    await signIn();
    mockShop();
    renderApp('/panier');
    await screen.findByRole('link', { name: 'Continuer vers la commande' });

    expect(await violations()).toEqual([]);
  });

  it('ne relève aucune violation sur la commande, erreur comprise', async () => {
    await signIn();
    mockCheckout();
    const { user } = renderApp('/commande');
    await screen.findByLabelText('19:00 – 19:15');
    await user.click(
      screen.getByRole('button', { name: 'Continuer vers le paiement' }),
    );

    expect(await violations()).toEqual([]);
  });

  it('ne relève aucune violation sur le paiement', async () => {
    await signIn();
    mockPayment();
    mock('get', '/order/v1/orders/o1', reply(order));
    renderApp('/commandes/o1/paiement');
    await screen.findByRole('button', { name: /Payer/ });

    expect(await violations()).toEqual([]);
  });
});
