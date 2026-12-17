import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { authApi } from '../api/auth';
import { session } from '../auth/session';
import { Alert } from '../components/Alert';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';
import { checkPassword, PASSWORD_MIN_LENGTH } from './password';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const email = params.get('email');
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [done, setDone] = useState(false);

  const { error, pending, submit } = useSubmit(async () => {
    if (!email || !token) return;
    const invalid = checkPassword(password, confirmation);
    if (invalid) return invalid;
    await authApi.resetPassword(email, token, password);
    await session.logout();
    setDone(true);
  });

  const incomplete = !email || !token;

  return (
    <AuthLayout
      title={done ? 'Mot de passe modifié' : 'Choisir un nouveau mot de passe'}
      subtitle={
        done
          ? 'Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.'
          : `Choisissez au moins ${PASSWORD_MIN_LENGTH} caractères pour sécuriser votre compte.`
      }
    >
      {incomplete && (
        <>
          <Alert message="Le lien est incomplet. Demandez un nouveau lien de réinitialisation." />
          <p className="switch">
            <Link className="link" to="/mot-de-passe-oublie">
              Demander un nouveau lien
            </Link>
          </p>
        </>
      )}
      {!incomplete && !done && (
        <form onSubmit={submit}>
          <Alert message={error} />
          <Field
            label="Nouveau mot de passe"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Field
            label="Confirmer le mot de passe"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            maxLength={128}
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
          <button className="button" disabled={pending}>
            {pending ? 'Un instant…' : 'Modifier le mot de passe'}
          </button>
        </form>
      )}
      <p className="switch">
        <Link className="link" to="/connexion">
          Aller à la connexion
        </Link>
      </p>
    </AuthLayout>
  );
}
