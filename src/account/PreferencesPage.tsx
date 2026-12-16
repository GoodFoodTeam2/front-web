import { ChevronLeft, MapPin } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { errorMessage } from '../api/errors';
import { readJson, send } from '../api/http';
import { useSession } from '../auth/useSession';
import { Alert } from '../components/Alert';
import { Field } from '../components/Field';
import {
  loadPreferences,
  savePreferences,
  type Preferences,
} from './preferences';

type CuisineType = { id: string; slug: string; name: string };

export function PreferencesPage() {
  const { profile } = useSession();
  const userId = profile?.id ?? '';
  const [preferences, setPreferences] = useState(() => loadPreferences(userId));
  const [cuisineTypes, setCuisineTypes] = useState<CuisineType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    send('/catalogue/v1/cuisine-types')
      .then((response) =>
        readJson<CuisineType[] | { items: CuisineType[] }>(response),
      )
      .then((body) => setCuisineTypes(Array.isArray(body) ? body : body.items))
      .catch((reason: unknown) => setError(errorMessage(reason)));
  }, []);

  function update(next: Preferences) {
    setPreferences(next);
    setSaved(false);
  }

  function toggle(slug: string) {
    const { cuisines } = preferences;
    update({
      ...preferences,
      cuisines: cuisines.includes(slug)
        ? cuisines.filter((item) => item !== slug)
        : [...cuisines, slug],
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    savePreferences(userId, preferences);
    setSaved(true);
  }

  return (
    <>
      <Link className="back" to="/profil">
        <ChevronLeft size={18} /> Retour
      </Link>
      <h1>Mes préférences</h1>
      <form className="card" onSubmit={submit}>
        <Alert message={error} />
        <Alert
          tone="success"
          message={saved ? 'Préférences enregistrées.' : null}
        />
        <Field
          label="Adresse de livraison habituelle"
          icon={MapPin}
          autoComplete="street-address"
          value={preferences.address}
          onChange={(event) =>
            update({ ...preferences, address: event.target.value })
          }
        />
        <fieldset className="chips">
          <legend>Cuisines préférées</legend>
          {cuisineTypes.map((cuisine) => (
            <label key={cuisine.slug} className="chip">
              <input
                type="checkbox"
                checked={preferences.cuisines.includes(cuisine.slug)}
                onChange={() => toggle(cuisine.slug)}
              />
              <span>{cuisine.name}</span>
            </label>
          ))}
        </fieldset>
        <button className="button">Enregistrer</button>
      </form>
      <p className="muted">
        Ces préférences sont conservées sur ce navigateur.
      </p>
    </>
  );
}
