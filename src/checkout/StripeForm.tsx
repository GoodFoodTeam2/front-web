import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Alert } from '../components/Alert';
import { useSubmit } from '../components/useSubmit';
import { stripeKey } from './stripe';

let stripe: Promise<Stripe | null> | null = null;

type Props = { clientSecret: string; onSubmitted: () => void };

export default function StripeForm({ clientSecret, onSubmitted }: Props) {
  stripe ??= loadStripe(stripeKey);

  return (
    <Elements stripe={stripe} options={{ clientSecret, locale: 'fr' }}>
      <CardForm onSubmitted={onSubmitted} />
    </Elements>
  );
}

function CardForm({ onSubmitted }: { onSubmitted: () => void }) {
  const stripeClient = useStripe();
  const elements = useElements();
  const { error, pending, submit } = useSubmit(async () => {
    if (!stripeClient || !elements) return;
    const result = await stripeClient.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    });
    if (result.error) return result.error.message ?? 'Le paiement a échoué.';
    onSubmitted();
  });

  return (
    <form onSubmit={submit}>
      <PaymentElement />
      <Alert message={error} />
      <button className="button" disabled={!stripeClient || pending}>
        {pending ? 'Un instant…' : 'Valider le paiement'}
      </button>
    </form>
  );
}
