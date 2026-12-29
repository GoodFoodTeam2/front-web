import { ChevronLeft } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { loadPreferences } from '../account/preferences';
import { catalogueApi, type RestaurantSummary } from '../api/catalogue';
import { deliveryApi, ordersApi } from '../api/orders';
import { useSession } from '../auth/useSession';
import { useCart } from '../cart/useCart';
import { formatPrice } from '../catalogue/format';
import { Alert } from '../components/Alert';
import { Field } from '../components/Field';
import { LoadError } from '../components/LoadError';
import { useLoad } from '../components/useLoad';
import { useSubmit } from '../components/useSubmit';
import { geocode, type Coordinates } from './geocode';

const COUNTRIES = [
  ['FR', 'France'],
  ['BE', 'Belgique'],
  ['LU', 'Luxembourg'],
] as const;

const DAYS = 7;

function dateKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function nextDays() {
  return Array.from({ length: DAYS }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return date;
  });
}

export function CheckoutPage() {
  const { cart, error, reload } = useCart();
  const restaurantId = cart?.restaurant?.id ?? '';
  const restaurant = useLoad(restaurantId, () =>
    restaurantId
      ? catalogueApi.restaurant(restaurantId)
      : Promise.resolve(null),
  );
  const [submitted, setSubmitted] = useState(false);

  if (cart && cart.items.length === 0 && !submitted) {
    return <Navigate to="/panier" replace />;
  }

  return (
    <>
      <Link className="back" to="/panier">
        <ChevronLeft size={18} /> Retour au panier
      </Link>
      <h1>Votre commande</h1>
      <LoadError message={error} onRetry={() => void reload()} />
      <LoadError message={restaurant.error} onRetry={restaurant.retry} />
      {cart && restaurant.data ? (
        <CheckoutForm
          restaurant={restaurant.data}
          itemsTotalCents={cart.itemsTotalCents}
          onCreated={() => setSubmitted(true)}
        />
      ) : (
        !error &&
        !restaurant.error && (
          <p className="muted" role="status">
            Chargement…
          </p>
        )
      )}
    </>
  );
}

type FormProps = {
  restaurant: RestaurantSummary;
  itemsTotalCents: number;
  onCreated: () => void;
};

function CheckoutForm({ restaurant, itemsTotalCents, onCreated }: FormProps) {
  const { profile } = useSession();
  const { reload } = useCart();
  const navigate = useNavigate();
  const [days] = useState(nextDays);
  const [date, setDate] = useState(() => dateKey(days[0]!));
  const [startsAt, setStartsAt] = useState('');
  const [form, setForm] = useState(() => ({
    firstName: profile?.firstName ?? '',
    lastName: profile?.lastName ?? '',
    email: profile?.email ?? '',
    phone: '',
    line1: profile ? loadPreferences(profile.id).address : '',
    line2: '',
    postalCode: '',
    city: '',
    countryIsoCode: restaurant.address.countryIsoCode,
    instructions: '',
  }));
  const slots = useLoad(`${restaurant.id}/${date}`, () =>
    deliveryApi.slots(restaurant.id, date),
  );
  const available = slots.loading ? [] : (slots.data?.slots ?? []);
  const selected = available.find((slot) => slot.startsAt === startsAt);
  const totalCents = itemsTotalCents + restaurant.deliveryFeeCents;

  const address = {
    line1: form.line1.trim(),
    postalCode: form.postalCode.trim(),
    city: form.city.trim(),
    countryIsoCode: form.countryIsoCode,
  };
  const addressKey = JSON.stringify(address);
  const [located, setLocated] = useState<{
    key: string;
    coordinates: Coordinates | null;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const currentLocation = located?.key === addressKey ? located : null;
  const canLocate = Boolean(
    address.line1 &&
    address.city &&
    /^[0-9A-Z -]{3,10}$/i.test(address.postalCode),
  );

  const locate = async () => {
    setLocating(true);
    const coordinates = await geocode(address);
    setLocated({ key: addressKey, coordinates });
    setLocating(false);
  };

  const bind = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [name]: event.target.value }),
  });

  const time = (value: string) =>
    new Date(value).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: slots.data?.timezone,
    });

  const { error, pending, submit } = useSubmit(async () => {
    const value = (name: keyof typeof form) => form[name].trim();
    const phone = value('phone').replace(/[\s.-]/g, '');
    const required = [
      'firstName',
      'lastName',
      'email',
      'line1',
      'city',
    ] as const;
    if (required.some((name) => !value(name))) {
      return 'Complétez vos coordonnées et votre adresse de livraison.';
    }
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      return 'Saisissez un téléphone au format international, par exemple +33612345678.';
    }
    if (!/^[0-9A-Z -]{3,10}$/i.test(value('postalCode'))) {
      return 'Saisissez un code postal valide.';
    }
    if (!selected) return 'Choisissez un créneau de livraison.';

    const coordinates =
      currentLocation?.coordinates ?? (await geocode(address));

    try {
      const order = await ordersApi.create({
        customer: {
          firstName: value('firstName'),
          lastName: value('lastName'),
          email: value('email'),
          phone,
        },
        shippingAddress: {
          ...address,
          ...coordinates,
          line2: value('line2') || undefined,
          instructions: value('instructions') || undefined,
        },
        requestedDeliveryAt: selected.startsAt,
      });
      onCreated();
      await navigate(`/commandes/${order.id}/paiement`, { replace: true });
    } finally {
      // La commande vide le panier ; en cas d'échec, il a pu changer
      void reload();
    }
  });

  return (
    <form className="cart" onSubmit={submit} noValidate>
      <div className="stack">
        <fieldset className="card">
          <legend>Vos coordonnées</legend>
          <div className="pair">
            <Field
              label="Prénom"
              autoComplete="given-name"
              maxLength={100}
              {...bind('firstName')}
            />
            <Field
              label="Nom"
              autoComplete="family-name"
              maxLength={100}
              {...bind('lastName')}
            />
          </div>
          <Field
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            maxLength={254}
            {...bind('email')}
          />
          <Field
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            placeholder="+33612345678"
            {...bind('phone')}
          />
        </fieldset>
        <fieldset className="card">
          <legend>Adresse de livraison</legend>
          <Field
            label="Adresse"
            autoComplete="address-line1"
            maxLength={200}
            placeholder="Numéro et rue"
            {...bind('line1')}
          />
          <Field
            label="Complément (facultatif)"
            autoComplete="address-line2"
            maxLength={200}
            {...bind('line2')}
          />
          <div className="pair">
            <Field
              label="Code postal"
              autoComplete="postal-code"
              maxLength={10}
              {...bind('postalCode')}
            />
            <Field
              label="Ville"
              autoComplete="address-level2"
              maxLength={100}
              {...bind('city')}
            />
          </div>
          <fieldset className="chips">
            <legend>Pays</legend>
            {COUNTRIES.map(([code, label]) => (
              <label className="chip" key={code}>
                <input
                  type="radio"
                  name="country"
                  checked={form.countryIsoCode === code}
                  onChange={() => setForm({ ...form, countryIsoCode: code })}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <Field
            label="Instructions pour le livreur (facultatif)"
            maxLength={500}
            placeholder="Digicode, étage…"
            {...bind('instructions')}
          />
          <button
            type="button"
            className="button button-secondary"
            disabled={!canLocate || locating || pending}
            onClick={() => void locate()}
          >
            {locating
              ? 'Localisation de l’adresse…'
              : 'Localiser l’adresse de livraison'}
          </button>
          <p className="muted small" role="status">
            {currentLocation &&
              (currentLocation.coordinates
                ? 'Destination localisée.'
                : 'Adresse introuvable. Vous pouvez quand même commander.')}
          </p>
        </fieldset>
        <fieldset className="card">
          <legend>Créneau de livraison</legend>
          <fieldset className="chips">
            <legend>Jour</legend>
            {days.map((day) => (
              <label className="chip" key={dateKey(day)}>
                <input
                  type="radio"
                  name="date"
                  checked={date === dateKey(day)}
                  onChange={() => setDate(dateKey(day))}
                />
                <span>
                  {day.toLocaleDateString('fr-FR', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </label>
            ))}
          </fieldset>
          <LoadError message={slots.error} onRetry={slots.retry} />
          {slots.loading ? (
            <p className="muted" role="status">
              Recherche des créneaux…
            </p>
          ) : (
            !slots.error &&
            (available.length === 0 ? (
              <p className="muted">Aucun créneau disponible ce jour-là.</p>
            ) : (
              <fieldset className="chips slots">
                <legend>Heure</legend>
                {available.map((slot) => (
                  <label className="chip" key={slot.startsAt}>
                    <input
                      type="radio"
                      name="slot"
                      checked={startsAt === slot.startsAt}
                      onChange={() => setStartsAt(slot.startsAt)}
                    />
                    <span>
                      {time(slot.startsAt)} – {time(slot.endsAt)}
                    </span>
                  </label>
                ))}
              </fieldset>
            ))
          )}
        </fieldset>
      </div>
      <aside className="card summary" aria-label="Récapitulatif">
        <p className="kicker">{restaurant.name}</p>
        <dl>
          <dt>Articles</dt>
          <dd>{formatPrice(itemsTotalCents)}</dd>
          <dt>Livraison</dt>
          <dd>{formatPrice(restaurant.deliveryFeeCents)}</dd>
          <dt className="total">Total estimé</dt>
          <dd className="total">{formatPrice(totalCents)}</dd>
        </dl>
        <Alert message={error} />
        <button className="button" disabled={pending}>
          {pending ? 'Un instant…' : 'Continuer vers le paiement'}
        </button>
      </aside>
    </form>
  );
}
