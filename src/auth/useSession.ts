import { useMemo, useSyncExternalStore } from 'react';
import { readProfile } from './profile';
import { session } from './session';

export function useSession() {
  const { tokens, expired } = useSyncExternalStore(
    session.subscribe,
    session.get,
  );
  const profile = useMemo(
    () => (tokens ? readProfile(tokens.accessToken) : null),
    [tokens],
  );
  return { isAuthenticated: tokens !== null, expired, profile };
}
