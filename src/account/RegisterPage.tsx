import { Lock, Mail, User } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { authApi } from '../api/auth';
import { session } from '../auth/session';
import { Alert } from '../components/Alert';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';
import { checkPassword, PASSWORD_MIN_LENGTH } from './password';

export function RegisterPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmation: '',
  });
  const bind = (name: keyof typeof form) => ({
    required: true,
    value: form[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [name]: event.target.value }),
  });

  const { error, pending, submit } = useSubmit(async () => {
    const invalid = checkPassword(form.password, form.confirmation);
    if (invalid) return invalid;
    const email = form.email.trim();
    await authApi.register({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email,
      password: form.password,
    });
    await session.login(email, form.password);
  });

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Quelques informations et vos bonnes adresses seront à portée de main."
    >
      <Alert message={error} />
      <form onSubmit={submit}>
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
          placeholder="vous@exemple.fr"
          {...bind('email')}
        />
        <Field
          label={`Mot de passe (${PASSWORD_MIN_LENGTH} caractères minimum)`}
          icon={Lock}
          type="password"
          autoComplete="new-password"
          maxLength={128}
          {...bind('password')}
        />
        <Field
          label="Confirmer le mot de passe"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          maxLength={128}
          {...bind('confirmation')}
        />
        <button className="button" disabled={pending}>
          {pending ? 'Un instant…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="switch">
        Vous avez déjà un compte ?{' '}
        <Link className="link" to="/connexion">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
