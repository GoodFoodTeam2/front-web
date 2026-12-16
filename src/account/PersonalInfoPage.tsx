import { ChevronLeft, Mail, User } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { useSession } from '../auth/useSession';
import { Alert } from '../components/Alert';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';
import { updateProfile, type ProfileUpdate } from './updateProfile';

export function PersonalInfoPage() {
  const { profile } = useSession();
  const [form, setForm] = useState<ProfileUpdate>({
    firstName: profile?.firstName ?? '',
    lastName: profile?.lastName ?? '',
    email: profile?.email ?? '',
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
      email: form.email.trim(),
    };
    if (!update.firstName || !update.lastName) {
      return 'Le prénom et le nom sont obligatoires.';
    }
    await updateProfile(update);
    setForm(update);
    setSaved(true);
  });

  return (
    <>
      <Link className="back" to="/profil">
        <ChevronLeft size={18} /> Retour
      </Link>
      <h1>Informations personnelles</h1>
      <form className="card" onSubmit={submit}>
        <Alert message={error} />
        <Alert tone="success" message={saved ? 'Profil mis à jour.' : null} />
        <Field
          label="Prénom"
          icon={User}
          autoComplete="given-name"
          maxLength={100}
          {...bind('firstName')}
        />
        <Field
          label="Nom"
          icon={User}
          autoComplete="family-name"
          maxLength={100}
          {...bind('lastName')}
        />
        <Field
          label="Adresse e-mail"
          icon={Mail}
          type="email"
          autoComplete="email"
          maxLength={256}
          {...bind('email')}
        />
        <button className="button" disabled={pending}>
          {pending ? 'Un instant…' : 'Enregistrer'}
        </button>
      </form>
    </>
  );
}
