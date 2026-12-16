import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { catalogueApi, type Product } from '../api/catalogue';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { SearchField } from '../components/SearchField';
import { useLoad } from '../components/useLoad';
import { useSearch } from '../components/useSearch';
import { Artwork } from './Artwork';
import { productEmoji } from './emoji';
import { formatDelay, formatPrice } from './format';

const ALL = 'Tout';

export function RestaurantPage() {
  const { slug = '' } = useParams();
  const added = (useLocation().state as { added?: string } | null)?.added;
  const search = useSearch();
  const [selected, setSelected] = useState(ALL);
  const restaurant = useLoad(slug, () => catalogueApi.restaurant(slug));
  const menu = useLoad(`${slug}:${search.term}`, () =>
    catalogueApi.products(slug, search.term),
  );

  const products = menu.data ?? [];
  const categories = [...new Set(products.map((item) => item.category.name))];
  const category = categories.includes(selected) ? selected : ALL;
  const sections = categories.filter(
    (name) => category === ALL || name === category,
  );

  return (
    <>
      <Link className="back" to="/restaurants">
        <ChevronLeft size={18} /> Adresses
      </Link>
      <Alert
        tone="success"
        message={added ? `« ${added} » ajouté au panier.` : null}
      />
      <LoadError message={restaurant.error} onRetry={restaurant.retry} />
      {restaurant.data && (
        <section className="hero">
          <p className="kicker">
            {[
              restaurant.data.address.city,
              ...restaurant.data.cuisineTypes.map((cuisine) => cuisine.name),
            ].join(' · ')}
          </p>
          <h1>{restaurant.data.name}</h1>
          <p className="muted">{restaurant.data.description}</p>
          <ul className="facts">
            <li>{formatPrice(restaurant.data.deliveryFeeCents)} livraison</li>
            <li>{formatDelay(restaurant.data.preparationMinutes)}</li>
            <li>Min. {formatPrice(restaurant.data.minimumOrderCents)}</li>
          </ul>
        </section>
      )}
      <h2>À la carte</h2>
      <SearchField
        label="Rechercher un plat"
        value={search.value}
        onChange={search.setValue}
      />
      {categories.length > 0 && (
        <div className="filters" role="group" aria-label="Catégories">
          {[ALL, ...categories].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setSelected(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <LoadError message={menu.error} onRetry={menu.retry} />
      {menu.loading && (
        <p className="muted" role="status">
          Chargement de la carte…
        </p>
      )}
      {!menu.loading && menu.data?.length === 0 && (
        <p className="empty muted">
          {search.term
            ? 'Aucun plat ne correspond à votre recherche.'
            : 'Ce restaurant ne propose pas encore de carte.'}
        </p>
      )}
      {sections.map((name) => (
        <section key={name}>
          <h3>{name}</h3>
          <ul className="grid">
            {products
              .filter((item) => item.category.name === name)
              .map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} slug={slug} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function ProductCard({ product, slug }: { product: Product; slug: string }) {
  const content = (
    <>
      <Artwork
        imageUrl={product.imageUrl}
        emoji={productEmoji(product.isVegetarian)}
      />
      <span className="card-body">
        <strong>{product.name}</strong>
        <span className="muted clamp">{product.description}</span>
        <span className="card-footer">
          <span>{formatPrice(product.priceCents)}</span>
          <span className="tag">
            {!product.isAvailable
              ? 'Épuisé'
              : product.hasOptions
                ? 'Personnaliser'
                : 'Ajouter'}
          </span>
        </span>
      </span>
    </>
  );

  return product.isAvailable ? (
    <Link
      className="product-card"
      to={`/restaurants/${slug}/plats/${product.id}`}
    >
      {content}
    </Link>
  ) : (
    <div className="product-card unavailable">{content}</div>
  );
}
