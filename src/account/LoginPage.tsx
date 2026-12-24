import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { session } from '../auth/session';
import { useSession } from '../auth/useSession';
import { Alert } from '../components/Alert';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';

export function LoginPage() {
  const { expired, passwordChanged } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, pending, submit } = useSubmit(() =>
    session.login(email.trim(), password),
  );

  return (
    <AuthLayout
      title="Heureux de vous revoir"
      subtitle="Connectez-vous pour retrouver vos restaurants et vos commandes."
    >
      <Alert
        tone="success"
        message={
          passwordChanged ? 'Mot de passe modifié. Reconnectez-vous.' : null
        }
      />
      <Alert
        message={
          error ??
          (expired ? 'Votre session a expiré. Reconnectez-vous.' : null)
        }
      />
      <form onSubmit={submit}>
        <Field
          label="Adresse e-mail"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.fr"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Mot de passe"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link className="link align-end" to="/mot-de-passe-oublie">
          Mot de passe oublié ?
        </Link>
        <button className="button" disabled={pending}>
          {pending ? 'Un instant…' : 'Se connecter'}
        </button>
      </form>
      <p className="switch">
        Nouveau chez GoodFood ?{' '}
        <Link className="link" to="/inscription">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
