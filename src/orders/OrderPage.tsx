import { ChevronLeft } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { formatPrice } from '../catalogue/format';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { DELIVERY_STATUS, formatDateTime, ORDER_STATUS } from './status';
import { useOrderTracking } from './useOrderTracking';

const CourierMap = lazy(() => import('./CourierMap'));

export function OrderPage() {
  const { orderId = '' } = useParams();
  const location = useLocation();
  const { order, delivery, error, retry } = useOrderTracking(orderId);
  const paid = Boolean((location.state as { paid?: boolean } | null)?.paid);

  return (
    <div className="product">
      <Link className="back" to="/commandes">
        <ChevronLeft size={18} /> Mes commandes
      </Link>
      <Alert
        tone="success"
        message={
          paid ? 'Paiement accepté, votre commande est confirmée.' : null
        }
      />
      <LoadError message={error} onRetry={retry} />
      {!order ? (
        !error && (
          <p className="muted" role="status">
            Chargement…
          </p>
        )
      ) : (
        <>
          <p className="kicker">{order.orderNumber}</p>
          <h1>
            {order.status === 'completed' &&
            delivery &&
            delivery.status !== 'delivered'
              ? 'Préparation terminée'
              : ORDER_STATUS[order.status]}
          </h1>
          <p className="muted">{order.restaurantName}</p>
          {order.status === 'created' && (
            <Link className="button" to={`/commandes/${order.id}/paiement`}>
              Payer la commande
            </Link>
          )}
          {delivery ? (
            <section className="card block" aria-labelledby="tracking">
              <h2 id="tracking">Suivi de livraison</h2>
              <div aria-live="polite">
                <p className="price">
                  {DELIVERY_STATUS[delivery.status].label}
                </p>
                <p className="muted">
                  {DELIVERY_STATUS[delivery.status].detail}
                </p>
              </div>
              {!['delivered', 'failed', 'cancelled'].includes(
                delivery.status,
              ) && (
                <p className={delivery.late ? 'notice' : 'tag'}>
                  {delivery.late ? 'En retard · prévue' : 'Livraison estimée'} ·{' '}
                  {formatDateTime(delivery.scheduledAt)}
                </p>
              )}
              {delivery.status === 'in_delivery' && (
                <Suspense fallback={<p role="status">Chargement…</p>}>
                  <CourierMap
                    deliveryId={delivery.id}
                    restaurantId={order.restaurantId}
                  />
                </Suspense>
              )}
              <ol className="timeline">
                {delivery.statusHistory.map((entry) => (
                  <li key={`${entry.status}:${entry.at}`}>
                    <strong>{DELIVERY_STATUS[entry.status].label}</strong>
                    <span className="muted small">
                      {formatDateTime(entry.at)}
                      {entry.reason && ` · ${entry.reason}`}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            order.status !== 'cancelled' &&
            !error && (
              <p className="notice">
                Le suivi de livraison apparaîtra dès que le service aura reçu la
                commande.
              </p>
            )
          )}
          <section className="card block summary">
            <h2>Articles</h2>
            <ul>
              {order.items.map((item, index) => (
                <li className="item" key={`${item.productId}:${index}`}>
                  <div>
                    {item.quantity} × {item.name}
                    {item.choices.length > 0 && (
                      <p className="muted small">
                        {item.choices.map((choice) => choice.label).join(' · ')}
                      </p>
                    )}
                  </div>
                  <strong>{formatPrice(item.lineTotalCents)}</strong>
                </li>
              ))}
            </ul>
            <dl>
              <dt>Articles</dt>
              <dd>{formatPrice(order.itemsTotalCents)}</dd>
              <dt>Livraison</dt>
              <dd>{formatPrice(order.shippingTotalCents)}</dd>
              {order.discountTotalCents > 0 && (
                <>
                  <dt>Réduction</dt>
                  <dd>−{formatPrice(order.discountTotalCents)}</dd>
                </>
              )}
              <dt className="total">Total</dt>
              <dd className="total">{formatPrice(order.grandTotalCents)}</dd>
            </dl>
          </section>
          <section className="card block">
            <h2>Adresse de livraison</h2>
            <p>
              {[order.shippingAddress.line1, order.shippingAddress.line2]
                .filter(Boolean)
                .join(', ')}
              <br />
              {order.shippingAddress.postalCode} {order.shippingAddress.city}
            </p>
            {order.shippingAddress.instructions && (
              <p className="muted small">
                {order.shippingAddress.instructions}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
