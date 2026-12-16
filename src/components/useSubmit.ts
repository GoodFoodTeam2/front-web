import { useState, type FormEvent } from 'react';
import { errorMessage } from '../api/errors';

export function useSubmit(action: () => Promise<string | void>) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const validationError = await action();
      if (validationError) setError(validationError);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }

  return { error, pending, submit };
}
