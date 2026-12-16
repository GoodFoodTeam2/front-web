import { ChevronLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  catalogueApi,
  type ProductDetail,
  type ProductOption,
} from '../api/catalogue';
import { useCart } from '../cart/useCart';
import { Alert } from '../components/Alert';
import { LoadError } from '../components/LoadError';
import { QuantityStepper } from '../components/QuantityStepper';
import { useLoad } from '../components/useLoad';
import { Artwork } from './Artwork';
import { productEmoji } from './emoji';
import { formatPrice } from './format';

export function ProductPage() {
  const { slug = '', productId = '' } = useParams();
  const restaurant = useLoad(slug, () => catalogueApi.restaurant(slug));
  const product = useLoad(`${slug}/${productId}`, () =>
    catalogueApi.product(slug, productId),
  );
  const error = product.error ?? restaurant.error;

  return (
    <>
      <Link className="back" to={`/restaurants/${slug}`}>
        <ChevronLeft size={18} /> {restaurant.data?.name ?? 'La carte'}
      </Link>
      <LoadError
        message={error}
        onRetry={() => {
          product.retry();
          restaurant.retry();
        }}
      />
      {!error && (product.loading || restaurant.loading) && (
        <p className="muted" role="status">
          Chargement…
        </p>
      )}
      {product.data && restaurant.data && (
        <ProductForm
          key={product.data.id}
          product={product.data}
          restaurantId={restaurant.data.id}
          slug={slug}
        />
      )}
    </>
  );
}

const isExclusive = (option: ProductOption) =>
  option.minSelections === 1 && option.maxSelections === 1;

const countIn = (option: ProductOption, ids: string[]) =>
  option.choices.filter((choice) => ids.includes(choice.id)).length;

type FormProps = {
  product: ProductDetail;
  restaurantId: string;
  slug: string;
};

function ProductForm({ product, restaurantId, slug }: FormProps) {
  const navigate = useNavigate();
  const { cart, error, pending, add, clear } = useCart();
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState<string | null>(null);

  const otherRestaurant =
    cart?.restaurant && cart.restaurant.id !== restaurantId
      ? cart.restaurant
      : null;

  const unitCents = product.options
    .flatMap((option) => option.choices)
    .filter((choice) => selected.includes(choice.id))
    .reduce(
      (total, choice) => total + choice.priceDeltaCents,
      product.priceCents,
    );

  const toggle = (option: ProductOption, choiceId: string) => {
    setMissing(null);
    setSelected((current) => {
      if (isExclusive(option)) {
        const others = current.filter(
          (id) => !option.choices.some((choice) => choice.id === id),
        );
        return [...others, choiceId];
      }
      return current.includes(choiceId)
        ? current.filter((id) => id !== choiceId)
        : [...current, choiceId];
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const incomplete = product.options.find(
      (option) => countIn(option, selected) < option.minSelections,
    );
    if (incomplete) {
      setMissing(
        `Choisissez au moins ${incomplete.minSelections} option${incomplete.minSelections > 1 ? 's' : ''} : ${incomplete.label}.`,
      );
      return;
    }
    const added = await add({
      restaurantId,
      productId: product.id,
      quantity,
      choiceIds: selected,
    });
    if (added) {
      navigate(`/restaurants/${slug}`, { state: { added: product.name } });
    }
  };

  return (
    <form className="product" onSubmit={submit}>
      <Artwork
        imageUrl={product.imageUrl}
        emoji={productEmoji(product.isVegetarian)}
      />
      <p className="kicker">{product.category.name}</p>
      <h1>{product.name}</h1>
      <p className="muted">{product.description}</p>
      <p className="price">{formatPrice(product.priceCents)}</p>
      {product.allergens.length > 0 && (
        <p className="muted small">
          Allergènes : {product.allergens.map((item) => item.name).join(', ')}
        </p>
      )}
      {product.options.map((option) => (
        <fieldset key={option.id} className="card option">
          <legend>{option.label}</legend>
          <p className="muted small">
            {option.description ??
              `${option.minSelections === 0 ? 'Facultatif' : `${option.minSelections} minimum`} · ${option.maxSelections} maximum`}
          </p>
          {option.choices.map((choice) => {
            const checked = selected.includes(choice.id);
            const full =
              !isExclusive(option) &&
              countIn(option, selected) >= option.maxSelections;
            return (
              <label key={choice.id} className="choice">
                <input
                  type={isExclusive(option) ? 'radio' : 'checkbox'}
                  name={option.id}
                  checked={checked}
                  disabled={!choice.isAvailable || (full && !checked)}
                  onChange={() => toggle(option, choice.id)}
                />
                <span>{choice.label}</span>
                <span className="muted small">
                  {!choice.isAvailable
                    ? 'Indisponible'
                    : choice.priceDeltaCents > 0
                      ? `+ ${formatPrice(choice.priceDeltaCents)}`
                      : 'Inclus'}
                </span>
              </label>
            );
          })}
        </fieldset>
      ))}
      <Alert message={missing ?? error} />
      {otherRestaurant && (
        <div className="notice" role="status">
          <p>
            Votre panier contient des articles de « {otherRestaurant.name} ». Un
            seul restaurant à la fois.
          </p>
          <Link className="link" to="/panier">
            Voir le panier
          </Link>
          <button
            type="button"
            className="link link-button"
            disabled={pending}
            onClick={() => void clear()}
          >
            Vider le panier
          </button>
        </div>
      )}
      <div className="product-actions">
        <QuantityStepper
          label="Quantité"
          value={quantity}
          onChange={setQuantity}
        />
        <button
          className="button"
          disabled={
            pending || !cart || !product.isAvailable || !!otherRestaurant
          }
        >
          {product.isAvailable
            ? `Ajouter · ${formatPrice(unitCents * quantity)}`
            : 'Épuisé'}
        </button>
      </div>
    </form>
  );
}
