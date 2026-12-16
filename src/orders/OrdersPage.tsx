import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ordersApi } from '../api/orders';
import { formatPrice } from '../catalogue/format';
import { LoadError } from '../components/LoadError';
import { useLoad } from '../components/useLoad';
import { formatDate, ORDER_STATUS } from './status';

const PAGE_SIZE = 10;
const MAX_LIMIT = 100;

export function OrdersPage() {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const orders = useLoad(String(limit), () => ordersApi.list(limit));
  const items = orders.data?.items ?? [];

  return (
    <div className="product">
      <Link className="back" to="/profil">
        <ChevronLeft size={18} /> Mon profil
      </Link>
      <h1>Mes commandes</h1>
      <p className="muted">Retrouvez vos commandes et leur suivi.</p>
      <LoadError message={orders.error} onRetry={orders.retry} />
      {orders.data && items.length === 0 && (
        <section className="card empty">
          <h2>Aucune commande pour le moment</h2>
          <p className="muted">Vos prochaines commandes apparaîtront ici.</p>
          <Link className="button" to="/restaurants">
            Découvrir les restaurants
          </Link>
        </section>
      )}
      <ul className="lines">
        {items.map((order) => (
          <li key={order.id}>
            <Link className="card line order" to={`/commandes/${order.id}`}>
              <strong>{order.orderNumber}</strong>
              <span className="tag small">{ORDER_STATUS[order.status]}</span>
              <span className="muted small">
                {order.restaurantName} · {formatDate(order.submittedAt)}
              </span>
              <strong>{formatPrice(order.grandTotalCents)}</strong>
            </Link>
          </li>
        ))}
      </ul>
      {orders.loading && (
        <p className="muted" role="status">
          Chargement…
        </p>
      )}
      {orders.data && items.length < orders.data.total && limit < MAX_LIMIT && (
        <button
          type="button"
          className="button button-secondary"
          disabled={orders.loading}
          onClick={() =>
            setLimit((value) => Math.min(value + PAGE_SIZE, MAX_LIMIT))
          }
        >
          Afficher plus
        </button>
      )}
    </div>
  );
}
