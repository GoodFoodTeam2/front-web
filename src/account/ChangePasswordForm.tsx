import { useState } from 'react';
import { session } from '../auth/session';
import { Alert } from '../components/Alert';
import { Field } from '../components/Field';
import { useSubmit } from '../components/useSubmit';
import { checkPassword } from './password';
import { changePassword } from './updateProfile';

export function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const { error, pending, submit } = useSubmit(async () => {
    const validationError = checkPassword(password, confirmation);
    if (validationError) return validationError;

    await changePassword(current, password);
    session.completePasswordChange();
  });

  return (
    <form className="card" onSubmit={submit}>
      <Alert message={error} />
      <Field
        label="Ancien mot de passe"
        type="password"
        autoComplete="current-password"
        required
        maxLength={128}
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
      />
      <Field
        label="Nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        required
        maxLength={128}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <Field
        label="Confirmer le nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        required
        maxLength={128}
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
      <button type="submit" className="button" disabled={pending}>
        {pending ? 'Un instant…' : 'Modifier le mot de passe'}
      </button>
    </form>
  );
}
