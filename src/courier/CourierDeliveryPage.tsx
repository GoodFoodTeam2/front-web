import { ChevronLeft, MapPin, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { courierApi, type CourierDelivery } from '../api/courier';
import { errorMessage } from '../api/errors';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { useLoad } from '../components/useLoad';
import { formatDateTime } from '../orders/status';
import { CAN_RELEASE, COURIER_STATUS, directions, isFinished } from './status';
import { sharingMessage, usePositionSharing } from './usePositionSharing';
import { useRefresh } from './useRefresh';
import { useRestaurant } from './useRestaurant';

const MAX_REASON = 500;

export function CourierDeliveryPage() {
  const { deliveryId = '' } = useParams();
  const loaded = useLoad(deliveryId, () => courierApi.get(deliveryId));
  // Réponse d'une action : affichée sans attendre le prochain rafraîchissement
  const [updated, setUpdated] = useState<CourierDelivery | null>(null);
  const delivery = newest(
    updated?.id === deliveryId ? updated : null,
    loaded.data,
  );

  // Commande en préparation : on attend qu'elle soit prête
  useRefresh(
    loaded.retry,
    delivery !== null && ['scheduled', 'preparing'].includes(delivery.status),
  );

  return (
    <div className="product">
      <Link className="back" to="/livreur">
        <ChevronLeft size={18} /> Mes livraisons
      </Link>
      <LoadError message={loaded.error} onRetry={loaded.retry} />
      {!delivery ? (
        !loaded.error && (
          <p className="muted" role="status">
            Chargement…
          </p>
        )
      ) : (
        <Details delivery={delivery} onUpdated={setUpdated} />
      )}
    </div>
  );
}

// La plus récente des deux versions : l'historique des statuts ne fait que s'allonger
function newest(a: CourierDelivery | null, b: CourierDelivery | null) {
  if (!a || !b) return a ?? b;
  return a.statusHistory.length > b.statusHistory.length ? a : b;
}

function Details({
  delivery,
  onUpdated,
}: {
  delivery: CourierDelivery;
  onUpdated: (delivery: CourierDelivery) => void;
}) {
  const restaurant = useRestaurant(delivery.restaurantId);
  const { address, contact } = delivery;
  const destination = [
    address.line1,
    address.line2,
    `${address.postalCode} ${address.city}`,
  ]
    .filter(Boolean)
    .join(', ');
  const origin = restaurant?.address;

  return (
    <>
      <p className="kicker">{delivery.orderNumber}</p>
      <h1 aria-live="polite">{COURIER_STATUS[delivery.status]}</h1>
      {!isFinished(delivery.status) && (
        <p className={delivery.late ? 'notice' : 'tag'}>
          {delivery.late
            ? `En retard de ${delivery.delayMinutes} min · prévue`
            : 'Prévue'}{' '}
          {formatDateTime(delivery.scheduledAt)}
        </p>
      )}

      <Actions delivery={delivery} onUpdated={onUpdated} />

      <section className="card block" aria-labelledby="pickup">
        <h2 id="pickup">Retrait</h2>
        <p>
          <strong>{restaurant?.name ?? 'Restaurant'}</strong>
          {origin && (
            <>
              <br />
              {origin.city}
            </>
          )}
        </p>
        {origin?.latitude != null && origin.longitude != null && (
          <a
            className="link"
            href={directions(`${origin.latitude},${origin.longitude}`)}
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={16} aria-hidden="true" /> Itinéraire vers le
            restaurant
          </a>
        )}
      </section>

      <section className="card block" aria-labelledby="dropoff">
        <h2 id="dropoff">Livraison</h2>
        <p>
          <strong>
            {contact.firstName} {contact.lastName}
          </strong>
          <br />
          {[address.line1, address.line2].filter(Boolean).join(', ')}
          <br />
          {address.postalCode} {address.city}
        </p>
        {address.instructions && (
          <p className="notice">{address.instructions}</p>
        )}
        <p className="contact-links">
          <a className="link" href={`tel:${contact.phone.replace(/\s/g, '')}`}>
            <Phone size={16} aria-hidden="true" /> Appeler le client
          </a>
          <a
            className="link"
            href={directions(destination)}
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={16} aria-hidden="true" /> Itinéraire vers le client
          </a>
        </p>
      </section>

      <section className="card block" aria-labelledby="history">
        <h2 id="history">Étapes</h2>
        <ol className="timeline">
          {delivery.statusHistory.map((entry) => (
            <li key={`${entry.status}:${entry.at}`}>
              <strong>{COURIER_STATUS[entry.status]}</strong>
              <span className="muted small">
                {formatDateTime(entry.at)}
                {entry.reason && ` · ${entry.reason}`}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function Actions({
  delivery,
  onUpdated,
}: {
  delivery: CourierDelivery;
  onUpdated: (delivery: CourierDelivery) => void;
}) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failing, setFailing] = useState(false);
  const [reason, setReason] = useState('');
  const sharing = usePositionSharing(
    delivery.id,
    delivery.status === 'in_delivery',
  );

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  const change = (
    status: 'in_delivery' | 'delivered' | 'failed',
    why?: string,
  ) =>
    run(async () => {
      onUpdated(await courierApi.changeStatus(delivery.id, status, why));
      setFailing(false);
    });

  const release = () =>
    run(async () => {
      await courierApi.release(delivery.id);
      navigate('/livreur', { replace: true });
    });

  function fail(event: FormEvent) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Indiquez pourquoi la commande n’a pas pu être remise.');
      return;
    }
    void change('failed', trimmed);
  }

  const { status } = delivery;
  return (
    <section className="block" aria-label="Actions">
      <Alert message={error} />
      {(status === 'scheduled' || status === 'preparing') && (
        <p className="notice">
          Le restaurant prépare la commande. Vous pourrez partir dès qu’elle
          sera prête.
        </p>
      )}
      {status === 'ready' && (
        <button
          type="button"
          className="button"
          disabled={pending}
          onClick={() => void change('in_delivery')}
        >
          J’ai récupéré la commande, je pars
        </button>
      )}
      {status === 'in_delivery' && (
        <>
          <p className="muted small" role="status">
            {sharingMessage(sharing)}
          </p>
          {!failing ? (
            <>
              <button
                type="button"
                className="button"
                disabled={pending}
                onClick={() => void change('delivered')}
              >
                Commande remise au client
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={pending}
                onClick={() => setFailing(true)}
              >
                Livraison impossible
              </button>
            </>
          ) : (
            <form className="card block field" onSubmit={fail}>
              <label htmlFor="reason">Que s’est-il passé ?</label>
              <textarea
                id="reason"
                className="textarea"
                rows={3}
                maxLength={MAX_REASON}
                placeholder="Client absent, adresse introuvable…"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <button className="button" disabled={pending}>
                Confirmer l’échec de livraison
              </button>
              <button
                type="button"
                className="link link-button"
                onClick={() => setFailing(false)}
              >
                Annuler
              </button>
            </form>
          )}
        </>
      )}
      {CAN_RELEASE.includes(status) && (
        <button
          type="button"
          className="link link-button danger"
          disabled={pending}
          onClick={() => void release()}
        >
          Me désister de cette livraison
        </button>
      )}
      {isFinished(status) && (
        <Link className="button" to="/livreur">
          Retour à mes livraisons
        </Link>
      )}
    </section>
  );
}
