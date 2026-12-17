import { ChevronLeft, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { catalogueApi } from '../api/catalogue';
import { formatPrice } from '../catalogue/format';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { QuantityStepper } from '../components/QuantityStepper';
import { useLoad } from '../components/useLoad';
import { useCart } from './useCart';

export function CartPage() {
  const { cart, error, pending, reload, setQuantity, remove, clear } =
    useCart();
  const restaurantId = cart?.restaurant?.id ?? '';
  const restaurant = useLoad(restaurantId, () =>
    restaurantId
      ? catalogueApi.restaurant(restaurantId)
      : Promise.resolve(null),
  );
  const details = restaurant.data?.id === restaurantId ? restaurant.data : null;

  const back = (
    <Link
      className="back"
      to={details ? `/restaurants/${details.slug}` : '/restaurants'}
    >
      <ChevronLeft size={18} /> Continuer mes achats
    </Link>
  );

  if (!cart) {
    return (
      <>
        {back}
        <h1>Mon panier</h1>
        <LoadError message={error} onRetry={() => void reload()} />
        {!error && (
          <p className="muted" role="status">
            Chargement…
          </p>
        )}
      </>
    );
  }

  const missingCents = details
    ? details.minimumOrderCents - cart.itemsTotalCents
    : 0;

  return (
    <>
      {back}
      <h1>Mon panier</h1>
      <p className="muted">
        {cart.itemsCount} article{cart.itemsCount > 1 ? 's' : ''}
        {cart.restaurant && ` · ${cart.restaurant.name}`}
      </p>
      <Alert message={error} />
      {cart.items.length === 0 ? (
        <section className="card empty">
          <h2>Votre panier est vide</h2>
          <p className="muted">Une bonne adresse vous attend.</p>
          <Link className="button" to="/restaurants">
            Découvrir les restaurants
          </Link>
        </section>
      ) : (
        <div className="cart">
          <div>
            <ul className="lines">
              {cart.items.map((item) => (
                <li key={item.id} className="card line">
                  <div>
                    <strong>{item.name}</strong>
                    {item.choices.length > 0 && (
                      <p className="muted small">
                        {item.choices.map((choice) => choice.label).join(' · ')}
                      </p>
                    )}
                    <p className="muted small">
                      {formatPrice(item.unitPriceCents)} l’unité
                    </p>
                  </div>
                  <strong>{formatPrice(item.lineTotalCents)}</strong>
                  <QuantityStepper
                    label={`Quantité de ${item.name}`}
                    value={item.quantity}
                    disabled={pending}
                    onChange={(value) => void setQuantity(item.id, value)}
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Supprimer ${item.name}`}
                    disabled={pending}
                    onClick={() => void remove(item.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="link link-button"
              disabled={pending}
              onClick={() => void clear()}
            >
              Vider le panier
            </button>
          </div>
          <aside className="card summary" aria-label="Récapitulatif">
            <dl aria-live="polite">
              <dt>Articles</dt>
              <dd>{formatPrice(cart.itemsTotalCents)}</dd>
              <dt>Livraison</dt>
              <dd>{details ? formatPrice(details.deliveryFeeCents) : '…'}</dd>
              <dt className="total">Total estimé</dt>
              <dd className="total">
                {details
                  ? formatPrice(cart.itemsTotalCents + details.deliveryFeeCents)
                  : '…'}
              </dd>
            </dl>
            <LoadError message={restaurant.error} onRetry={restaurant.retry} />
            {missingCents > 0 && (
              <p className="notice">
                Encore {formatPrice(missingCents)} pour atteindre le minimum de
                commande.
              </p>
            )}
            {details && missingCents <= 0 && (
              <Link className="button" to="/commande">
                Continuer vers la commande
              </Link>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
