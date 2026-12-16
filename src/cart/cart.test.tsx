import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../app/routes';
import { session } from '../auth/session';
import { json, tokens } from '../test/tokens';

const restaurant = {
  id: 'r1',
  slug: 'smash',
  name: 'Smash',
  deliveryFeeCents: 100,
  minimumOrderCents: 3000,
};

const product = {
  id: 'p1',
  name: 'Burger',
  priceCents: 1000,
  isAvailable: true,
  isVegetarian: false,
  category: { id: 'c1', name: 'Burgers' },
  allergens: [],
  options: [
    {
      id: 'o1',
      label: 'Cuisson',
      description: null,
      minSelections: 1,
      maxSelections: 1,
      choices: [
        { id: 'a', label: 'À point', priceDeltaCents: 0, isAvailable: true },
        { id: 'b', label: 'Double', priceDeltaCents: 200, isAvailable: true },
      ],
    },
  ],
};

function cartOf(quantity: number, restaurantId = 'r1') {
  return {
    restaurant: { id: restaurantId, name: 'Smash' },
    items: quantity
      ? [
          {
            id: 'l1',
            productId: 'p1',
            name: 'Burger',
            choices: [],
            unitPriceCents: 1000,
            quantity,
            lineTotalCents: 1000 * quantity,
          },
        ]
      : [],
    itemsCount: quantity,
    itemsTotalCents: 1000 * quantity,
  };
}

const emptyCart = {
  restaurant: null,
  items: [],
  itemsCount: 0,
  itemsTotalCents: 0,
};

async function open(path: string, cart: object) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/auth/api/auth/login') return json(tokens());
    if (url === '/order/v1/cart') return json(cart);
    if (url === '/order/v1/cart/items') return json(cartOf(1));
    if (url === '/order/v1/cart/items/l1' && init?.method === 'PATCH')
      return json(cartOf(2));
    if (url === '/catalogue/v1/restaurants/smash/products/p1')
      return json(product);
    if (url.endsWith('/products')) return json([]);
    return json(restaurant);
  });
  vi.stubGlobal('fetch', fetchMock);
  await session.login('client@example.test', 'secret');

  render(
    <RouterProvider
      router={createMemoryRouter(routes, { initialEntries: [path] })}
    />,
  );
  return fetchMock;
}

describe('panier', () => {
  it('exige les options obligatoires puis ajoute le plat choisi', async () => {
    const fetchMock = await open('/restaurants/smash/plats/p1', emptyCart);
    const user = userEvent.setup();
    const add = await screen.findByRole('button', { name: /Ajouter/ });

    await user.click(add);
    expect(screen.getByRole('alert')).toHaveTextContent('Cuisson');

    await user.click(screen.getByLabelText(/Double/));
    expect(add).toHaveTextContent('12,00');
    await user.click(add);

    expect(
      await screen.findByText('« Burger » ajouté au panier.'),
    ).toBeInTheDocument();
    const call = fetchMock.mock.calls.find(
      ([url]) => url === '/order/v1/cart/items',
    )!;
    expect(JSON.parse(call[1]!.body as string)).toEqual({
      restaurantId: 'r1',
      productId: 'p1',
      quantity: 1,
      choiceIds: ['b'],
    });
  });

  it('met le total à jour quand la quantité change', async () => {
    await open('/panier', cartOf(1));
    const user = userEvent.setup();
    expect(await screen.findByText('11,00 €')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Augmenter la quantité' }),
    );

    expect(await screen.findByText('21,00 €')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Panier, 2 articles' }),
    ).toBeInTheDocument();
  });

  it('bloque l’ajout depuis un autre restaurant', async () => {
    await open('/restaurants/smash/plats/p1', cartOf(1, 'autre'));

    expect(
      await screen.findByRole('button', { name: /Ajouter/ }),
    ).toBeDisabled();
    expect(screen.getByText(/Un seul restaurant à la fois/)).toBeVisible();
  });
});
