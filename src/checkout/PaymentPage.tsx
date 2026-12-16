import { ChevronLeft } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import { errorMessage } from '../api/errors';
import { ordersApi, type PaymentSession } from '../api/orders';
import { formatPrice } from '../catalogue/format';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { useLoad } from '../components/useLoad';
import { stripeKey } from './stripe';

const StripeForm = lazy(() => import('./StripeForm'));

const POLL_MS = 2000;

type Step =
  | { name: 'start' }
  | { name: 'card'; payment: PaymentSession; clientSecret: string }
  // `paymentId` absent au retour d'une redirection du prestataire : on suit le dernier paiement
  | { name: 'waiting'; paymentId?: string; simulatedId?: string };

export function PaymentPage() {
  const { orderId = '' } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const order = useLoad(orderId, () => ordersApi.get(orderId));
  const [step, setStep] = useState<Step>(() =>
    search.has('redirect_status') ? { name: 'waiting' } : { name: 'start' },
  );
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const paid = () =>
    void navigate(`/commandes/${orderId}`, {
      replace: true,
      state: { paid: true },
    });

  useEffect(() => {
    if (step.name !== 'waiting') return;
    let active = true;
    let timer: number;
    const poll = async () => {
      try {
        const payments = await ordersApi.payments(orderId);
        if (!active) return;
        const payment = step.paymentId
          ? payments.find((item) => item.id === step.paymentId)
          : payments.at(-1);
        if (payment?.status === 'accepted') return paid();
        if (payment?.status === 'refused') {
          const reason = payment.failureReason;
          setError(
            `Paiement refusé${reason ? ` : ${reason}` : ''}. Vous pouvez réessayer.`,
          );
          return setStep({ name: 'start' });
        }
        setError(null);
      } catch (reason) {
        if (!active) return;
        setError(errorMessage(reason));
      }
      timer = window.setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // `paid` ne dépend que de `orderId`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, orderId]);

  async function start() {
    setError(null);
    setStarting(true);
    try {
      const payment = await ordersApi.pay(orderId);
      const { clientSecret } = payment;
      if (!clientSecret) return paid();
      if (clientSecret.startsWith('fake_')) {
        setStep({
          name: 'waiting',
          paymentId: payment.id,
          simulatedId: clientSecret.split('_secret_')[0],
        });
      } else if (stripeKey) {
        setStep({ name: 'card', payment, clientSecret });
      } else {
        setError('Le paiement en ligne n’est pas configuré.');
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setStarting(false);
    }
  }

  const data = order.data?.id === orderId ? order.data : null;

  if (data && data.status !== 'created' && step.name === 'start') {
    return <Navigate to={`/commandes/${orderId}`} replace />;
  }

  return (
    <div className="product">
      <Link className="back" to={`/commandes/${orderId}`}>
        <ChevronLeft size={18} /> Voir la commande
      </Link>
      <h1>Paiement</h1>
      <LoadError message={order.error} onRetry={order.retry} />
      {data && (
        <section className="card">
          <p className="muted">
            {data.orderNumber} · {data.restaurantName}
          </p>
          <p className="price">{formatPrice(data.grandTotalCents)}</p>
          <Alert message={error} />
          {step.name === 'start' && (
            <button
              type="button"
              className="button"
              disabled={starting}
              onClick={() => void start()}
            >
              {starting
                ? 'Un instant…'
                : `Payer ${formatPrice(data.grandTotalCents)}`}
            </button>
          )}
          {step.name === 'card' && (
            <Suspense fallback={<p role="status">Chargement…</p>}>
              <StripeForm
                clientSecret={step.clientSecret}
                onSubmitted={() =>
                  setStep({ name: 'waiting', paymentId: step.payment.id })
                }
              />
            </Suspense>
          )}
          {step.name === 'waiting' && (
            <>
              <p role="status">Confirmation du paiement en cours…</p>
              {import.meta.env.DEV && step.simulatedId && (
                <p className="notice small">
                  Paiement simulé : confirmez-le depuis le service Commande avec
                  <code>
                    npm run payment:simulate -- --payment {step.simulatedId}{' '}
                    --url http://localhost:8000/order/v1/payments/webhook
                  </code>
                </p>
              )}
            </>
          )}
          <p className="muted small">
            Paiement sécurisé : vos données de carte ne transitent pas par
            GoodFood.
          </p>
        </section>
      )}
    </div>
  );
}
