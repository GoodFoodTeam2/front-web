import { screen } from '@testing-library/react';
import { mock, offline, reply, signIn } from '../test/api';
import { cartOf, mockShop, product, restaurant } from '../test/fixtures';
import { renderApp } from '../test/render';

const CART = '/order/v1/cart';
const ITEMS = '/order/v1/cart/items';
const LINE = '/order/v1/cart/items/l1';

async function open(path: string, cart = cartOf(1)) {
  await signIn();
  mockShop(cart);
  return renderApp(path);
}

async function openProduct(cart = cartOf(0)) {
  mock('get', '/catalogue/v1/restaurants/smash/products', reply([]));
  mock('get', '/catalogue/v1/restaurants/smash/products/p1', reply(product));
  return open('/restaurants/smash/plats/p1', cart);
}

const increase = () =>
  screen.findByRole('button', { name: 'Augmenter la quantité' });

describe('panier', () => {
  it('exige les options obligatoires puis ajoute le plat choisi', async () => {
    const added = mock('post', ITEMS, reply(cartOf(1)));
    const { user } = await openProduct();
    const add = await screen.findByRole('button', { name: /Ajouter/ });

    await user.click(add);
    expect(screen.getByRole('alert')).toHaveTextContent('Cuisson');

    await user.click(screen.getByLabelText(/Double/));
    expect(add).toHaveTextContent('12,00');
    await user.click(add);

    expect(
      await screen.findByText('« Burger » ajouté au panier.'),
    ).toBeInTheDocument();
    expect(added.map((call) => call.body)).toEqual([
      { restaurantId: 'r1', productId: 'p1', quantity: 1, choiceIds: ['b'] },
    ]);
  });

  it('bloque l’ajout depuis un autre restaurant', async () => {
    await openProduct(cartOf(1, 'autre'));

    expect(
      await screen.findByRole('button', { name: /Ajouter/ }),
    ).toBeDisabled();
    expect(screen.getByText(/Un seul restaurant à la fois/)).toBeVisible();
  });

  it('met le total à jour quand la quantité change', async () => {
    const patched = mock('patch', LINE, reply(cartOf(2)));
    const { user } = await open('/panier');
    expect(await screen.findByText('11,00 €')).toBeInTheDocument();

    await user.click(await increase());

    expect(await screen.findByText('21,00 €')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Panier, 2 articles' }),
    ).toBeInTheDocument();
    expect(patched[0]!.body).toEqual({ quantity: 2 });
    expect(patched[0]!.headers.get('Authorization')).toMatch(/^Bearer /);
  });

  it.each([
    ['Supprimer Burger', LINE],
    ['Vider le panier', CART],
  ])('vide le panier avec « %s »', async (button, path) => {
    const deleted = mock('delete', path, reply(cartOf(0)));
    const { user } = await open('/panier');

    await user.click(await screen.findByRole('button', { name: button }));

    expect(
      await screen.findByRole('heading', { name: 'Votre panier est vide' }),
    ).toBeInTheDocument();
    expect(deleted).toHaveLength(1);
  });

  it('bloque la commande sous le minimum du restaurant', async () => {
    await signIn();
    mock('get', CART, reply(cartOf(1)));
    mock(
      'get',
      '/catalogue/v1/restaurants/r1',
      reply({ ...restaurant, minimumOrderCents: 3000 }),
    );
    renderApp('/panier');

    expect(await screen.findByText(/Encore 20,00/)).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Continuer vers la commande' }),
    ).not.toBeInTheDocument();
  });

  it('relit le panier après un échec de modification', async () => {
    mock('patch', LINE, reply({}, 500));
    const { user } = await open('/panier');
    const button = await increase();
    const reread = mock('get', CART, reply(cartOf(3)));

    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent('(500)');
    expect(screen.getByRole('status')).toHaveTextContent('3');
    expect(reread).toHaveLength(1);
  });

  it('propose de réessayer quand le panier est inaccessible', async () => {
    await signIn();
    mock('get', CART, offline, reply(cartOf(0)));
    const { user } = renderApp('/panier');

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByRole('heading', { name: 'Votre panier est vide' }),
    ).toBeInTheDocument();
  });
});
