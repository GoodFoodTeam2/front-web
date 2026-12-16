import { readJson, send } from './http';

const PREFIX = '/catalogue/v1/restaurants';

export type RestaurantSummary = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: {
    city: string;
    countryIsoCode: string;
    latitude: number | null;
    longitude: number | null;
  };
  coverImageUrl: string | null;
  deliveryFeeCents: number;
  minimumOrderCents: number;
  preparationMinutes: number;
  cuisineTypes: { slug: string; name: string }[];
};

export type RestaurantPage = {
  items: RestaurantSummary[];
  total: number;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  isVegetarian: boolean;
  isAvailable: boolean;
  hasOptions: boolean;
  category: { id: string; name: string };
  allergens: { code: string; name: string }[];
};

export type Choice = {
  id: string;
  label: string;
  priceDeltaCents: number;
  isAvailable: boolean;
};

export type ProductOption = {
  id: string;
  label: string;
  description: string | null;
  minSelections: number;
  maxSelections: number;
  choices: Choice[];
};

export type ProductDetail = Product & { options: ProductOption[] };

async function get<T>(path: string): Promise<T> {
  const response = await send(path, {
    headers: { Accept: 'application/json' },
  });
  return readJson<T>(response);
}

const restaurantPath = (idOrSlug: string) =>
  `${PREFIX}/${encodeURIComponent(idOrSlug)}`;

function query(params: Record<string, string>) {
  const entries = Object.entries(params).filter(([, value]) => value);
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
}

export const catalogueApi = {
  restaurants: (search: string, limit: number) =>
    get<RestaurantPage>(`${PREFIX}${query({ search, limit: String(limit) })}`),
  restaurant: (idOrSlug: string) =>
    get<RestaurantSummary>(restaurantPath(idOrSlug)),
  products: (slug: string, search: string) =>
    get<Product[]>(`${restaurantPath(slug)}/products${query({ search })}`),
  product: (slug: string, productId: string) =>
    get<ProductDetail>(
      `${restaurantPath(slug)}/products/${encodeURIComponent(productId)}`,
    ),
};
