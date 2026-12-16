import { Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { authApi } from '../api/auth';
import { Alert } from '../components/Alert';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { error, pending, submit } = useSubmit(async () => {
    await authApi.forgotPassword(email.trim());
    setSent(true);
  });

  return (
    <AuthLayout
      title={
        sent ? 'Vérifiez votre boîte mail' : 'Réinitialiser le mot de passe'
      }
      subtitle={
        sent
          ? 'Si un compte correspond à cette adresse, un lien de réinitialisation vient de vous être envoyé.'
          : 'Indiquez l’adresse associée à votre compte. Nous vous enverrons un lien sécurisé.'
      }
    >
      {!sent && (
        <form onSubmit={submit}>
          <Alert message={error} />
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
          <button className="button" disabled={pending}>
            {pending ? 'Un instant…' : 'Envoyer le lien'}
          </button>
        </form>
      )}
      <p className="switch">
        <Link className="link" to="/connexion">
          Retour à la connexion
        </Link>
      </p>
    </AuthLayout>
  );
}
