import { screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { mock, reply, signIn } from '../test/api';
import { mockPayment, payment, paymentSession } from '../test/fixtures';
import { renderApp } from '../test/render';

const stripe = vi.hoisted(() => ({
  key: 'pk_test_simulee',
  confirmPayment: vi.fn(),
}));

vi.mock('./stripe', () => ({
  get stripeKey() {
    return stripe.key;
  },
}));
vi.mock('@stripe/stripe-js', () => ({ loadStripe: vi.fn() }));
vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: PropsWithChildren) => children,
  PaymentElement: () => null,
  useElements: () => ({}),
  useStripe: () => ({ confirmPayment: stripe.confirmPayment }),
}));

const PAYMENTS = '/order/v1/orders/o1/payments';

async function startPayment() {
  await signIn();
  mockPayment();
  mock('post', PAYMENTS, reply(paymentSession('pi_1_secret_x')));
  const view = renderApp('/commandes/o1/paiement');
  await view.user.click(await screen.findByRole('button', { name: /Payer/ }));
  return view;
}

const validate = () =>
  screen.findByRole('button', { name: 'Valider le paiement' });

describe('paiement par carte', () => {
  beforeEach(() => {
    stripe.key = 'pk_test_simulee';
    stripe.confirmPayment.mockReset();
  });

  it('affiche le refus renvoyé par le prestataire', async () => {
    stripe.confirmPayment.mockResolvedValue({
      error: { message: 'Fonds insuffisants.' },
    });
    const { user } = await startPayment();

    await user.click(await validate());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Fonds insuffisants.',
    );
    expect(await validate()).toBeEnabled();
  });

  it('attend la confirmation du service après la saisie', async () => {
    stripe.confirmPayment.mockResolvedValue({});
    mock('get', PAYMENTS, reply([payment('accepted')]));
    const { user, router } = await startPayment();

    await user.click(await validate());

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe('/commandes/o1'),
    );
  });

  it('prévient quand le paiement en ligne n’est pas configuré', async () => {
    stripe.key = '';

    await startPayment();

    expect(await screen.findByRole('alert')).toHaveTextContent('pas configuré');
  });
});
