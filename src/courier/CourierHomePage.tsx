import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  courierApi,
  type AvailableDelivery,
  type CourierDelivery,
} from '../api/courier';
import { errorMessage } from '../api/errors';
import { useSession } from '../auth/useSession';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { useLoad } from '../components/useLoad';
import { COURIER_STATUS, formatTime } from './status';
import { useRefresh } from './useRefresh';
import { useRestaurant } from './useRestaurant';

export function CourierHomePage() {
  const { profile } = useSession();
  const mine = useLoad('mine', courierApi.mine);
  const available = useLoad('available', courierApi.available);
  useRefresh(mine.retry);
  useRefresh(available.retry);

  const current = mine.data?.items ?? [];
  const offers = available.data?.items ?? [];

  return (
    <div className="product">
      <h1>Bonjour {profile?.firstName}</h1>
      <p className="muted">
        Vos courses en cours et les commandes prêtes à partir. La liste se met à
        jour toute seule.
      </p>

      <section className="block" aria-labelledby="mine">
        <h2 id="mine">Mes livraisons</h2>
        <LoadError message={mine.error} onRetry={mine.retry} />
        {mine.data && current.length === 0 && (
          <p className="muted">Aucune livraison en cours.</p>
        )}
        <ul className="lines">
          {current.map((delivery) => (
            <li key={delivery.id}>
              <MyDelivery delivery={delivery} />
            </li>
          ))}
        </ul>
      </section>

      <section className="block" aria-labelledby="available">
        <h2 id="available">Commandes disponibles</h2>
        <LoadError message={available.error} onRetry={available.retry} />
        {available.data && offers.length === 0 && (
          <p className="card empty muted">
            Aucune commande prête pour le moment.
          </p>
        )}
        <ul className="lines">
          {offers.map((offer) => (
            <li key={offer.id}>
              <Offer offer={offer} onTaken={available.retry} />
            </li>
          ))}
        </ul>
      </section>
      {(mine.loading || available.loading) && !mine.data && (
        <p className="muted" role="status">
          Chargement…
        </p>
      )}
    </div>
  );
}

function MyDelivery({ delivery }: { delivery: CourierDelivery }) {
  const restaurant = useRestaurant(delivery.restaurantId);
  return (
    <Link
      className="card line order"
      to={`/livreur/livraisons/${encodeURIComponent(delivery.id)}`}
    >
      <strong>{delivery.orderNumber}</strong>
      <span className="tag small">{COURIER_STATUS[delivery.status]}</span>
      <span className="muted small">
        {restaurant?.name ?? 'Restaurant'} → {delivery.address.city} ·{' '}
        {formatTime(delivery.scheduledAt)}
      </span>
      <ChevronRight size={20} aria-hidden="true" />
    </Link>
  );
}

function Offer({
  offer,
  onTaken,
}: {
  offer: AvailableDelivery;
  onTaken: () => void;
}) {
  const navigate = useNavigate();
  const restaurant = useRestaurant(offer.restaurantId);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claim() {
    setPending(true);
    setError(null);
    try {
      const delivery = await courierApi.claim(offer.id);
      navigate(`/livreur/livraisons/${encodeURIComponent(delivery.id)}`);
    } catch (reason) {
      setError(errorMessage(reason));
      setPending(false);
      onTaken();
    }
  }

  return (
    <article
      className="card offer"
      aria-label={`Commande ${offer.orderNumber}`}
    >
      <div className="line-head">
        <strong>{offer.orderNumber}</strong>
        <span className={offer.late ? 'notice small' : 'tag small'}>
          {offer.late
            ? `En retard de ${offer.delayMinutes} min`
            : formatTime(offer.scheduledAt)}
        </span>
      </div>
      <p className="muted small">
        Retrait : {restaurant?.name ?? 'restaurant'}
        {restaurant && ` (${restaurant.address.city})`}
        <br />
        Livraison : {offer.postalCode} {offer.city}
      </p>
      <Alert message={error} />
      <button
        type="button"
        className="button"
        disabled={pending}
        onClick={() => void claim()}
      >
        {pending ? 'Un instant…' : 'Prendre la course'}
      </button>
    </article>
  );
}
