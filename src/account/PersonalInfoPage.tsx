import { ChevronLeft, Mail, User } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import type { Profile } from '../auth/profile';
import { Alert } from '../components/Alert';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';
import { ChangePasswordForm } from './ChangePasswordForm';
import { updateProfile, type ProfileUpdate } from './updateProfile';
import { useClientProfile } from './useClientProfile';

export function PersonalInfoPage() {
  const { profile, error, retry } = useClientProfile();

  return (
    <>
      <Link className="back" to="/profil">
        <ChevronLeft size={18} /> Retour
      </Link>
      <h1>Informations personnelles</h1>
      {profile && (
        <>
          <PersonalInfoForm profile={profile} />
          <h2>Changer le mot de passe</h2>
          <ChangePasswordForm />
        </>
      )}
      {error && (
        <>
          <Alert message={error} />
          <button type="button" className="button" onClick={retry}>
            Réessayer
          </button>
        </>
      )}
      {!profile && !error && <p role="status">Chargement du profil…</p>}
    </>
  );
}

function PersonalInfoForm({ profile }: { profile: Profile }) {
  const [form, setForm] = useState<ProfileUpdate>({
    firstName: profile.firstName,
    lastName: profile.lastName,
  });
  const [saved, setSaved] = useState(false);

  const bind = (name: keyof ProfileUpdate) => ({
    required: true,
    value: form[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      setForm({ ...form, [name]: event.target.value });
      setSaved(false);
    },
  });

  const { error, pending, submit } = useSubmit(async () => {
    setSaved(false);
    const update = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
    };
    if (!update.firstName || !update.lastName) {
      return 'Le prénom et le nom sont obligatoires.';
    }
    const { firstName, lastName } = await updateProfile(update);
    setForm({ firstName, lastName });
    setSaved(true);
  });

  return (
    <form className="card" onSubmit={submit}>
      <Alert message={error} />
      <Alert tone="success" message={saved ? 'Profil mis à jour.' : null} />
      <Field
        label="Prénom"
        icon={User}
        autoComplete="given-name"
        maxLength={100}
        disabled={pending}
        {...bind('firstName')}
      />
      <Field
        label="Nom"
        icon={User}
        autoComplete="family-name"
        maxLength={100}
        disabled={pending}
        {...bind('lastName')}
      />
      <Field
        label="Adresse e-mail"
        icon={Mail}
        type="email"
        value={profile.email}
        readOnly
      />
      <button type="submit" className="button" disabled={pending}>
        {pending ? 'Un instant…' : 'Enregistrer'}
      </button>
    </form>
  );
}
