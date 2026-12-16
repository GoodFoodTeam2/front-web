import { useState } from 'react';
import { Link } from 'react-router';
import { catalogueApi, type RestaurantSummary } from '../api/catalogue';
import { LoadError } from '../components/LoadError';
import { SearchField } from '../components/SearchField';
import { useLoad } from '../components/useLoad';
import { useSearch } from '../components/useSearch';
import { Artwork } from './Artwork';
import { restaurantEmoji } from './emoji';
import { formatDelay, formatPrice } from './format';

const PAGE_SIZE = 12;

export function RestaurantsPage() {
  const search = useSearch();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { data, error, loading, retry } = useLoad(
    `${limit}:${search.term}`,
    () => catalogueApi.restaurants(search.term, limit),
  );

  return (
    <>
      <section className="hero">
        <p className="kicker">Bonjour, on mange quoi ?</p>
        <h1>Le bon repas, au bon endroit.</h1>
        <p className="muted">Des adresses locales, sélectionnées pour vous.</p>
        <SearchField
          label="Restaurant ou plat"
          value={search.value}
          onChange={search.setValue}
        />
      </section>
      <h2>À découvrir</h2>
      <p className="muted" role="status">
        {loading
          ? 'Chargement…'
          : data && `${data.total} adresse${data.total > 1 ? 's' : ''}`}
      </p>
      <LoadError message={error} onRetry={retry} />
      <ul className="grid">
        {data?.items.map((restaurant) => (
          <li key={restaurant.id}>
            <RestaurantCard restaurant={restaurant} />
          </li>
        ))}
      </ul>
      {data?.total === 0 && (
        <p className="empty muted">
          Aucune adresse ne correspond à votre recherche.
        </p>
      )}
      {data && data.items.length < data.total && (
        <button
          type="button"
          className="button button-secondary"
          disabled={loading}
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          Afficher plus
        </button>
      )}
    </>
  );
}

function RestaurantCard({ restaurant }: { restaurant: RestaurantSummary }) {
  return (
    <Link className="restaurant-card" to={`/restaurants/${restaurant.slug}`}>
      <Artwork
        imageUrl={restaurant.coverImageUrl}
        emoji={restaurantEmoji(restaurant.cuisineTypes)}
      />
      <span className="card-body">
        <strong>{restaurant.name}</strong>
        <span className="muted clamp">{restaurant.description}</span>
        <span className="muted small">
          {[
            ...restaurant.cuisineTypes.map((cuisine) => cuisine.name),
            restaurant.address.city,
          ].join(' · ')}
        </span>
        <span className="card-footer">
          <span>{formatPrice(restaurant.deliveryFeeCents)} livraison</span>
          <span>{formatDelay(restaurant.preparationMinutes)}</span>
        </span>
      </span>
    </Link>
  );
}
