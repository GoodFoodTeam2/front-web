import { useEffect, useState } from 'react';
import { errorMessage } from '../api/errors';
import type { Profile } from '../auth/profile';
import { fetchProfile } from './updateProfile';

export function useClientProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchProfile(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setProfile(value);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      });

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  return { profile, error, retry };
}
