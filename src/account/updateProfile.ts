import { readJson } from '../api/http';
import type { Profile } from '../auth/profile';
import { session } from '../auth/session';

const PROFILE_URL = '/auth/api/auth/me';

export type ProfileUpdate = Pick<Profile, 'firstName' | 'lastName'>;

export async function fetchProfile(signal: AbortSignal): Promise<Profile> {
  const response = await session.fetch(PROFILE_URL, { signal });
  return readJson<Profile>(response);
}

export async function updateProfile(update: ProfileUpdate): Promise<Profile> {
  const response = await session.fetch(PROFILE_URL, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(update),
  });

  const profile = await readJson<Profile>(response);
  // Les données du jeton servent aussi à préremplir la livraison.
  await session.renew().catch(() => undefined);
  return profile;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  const response = await session.fetch(`${PROFILE_URL}/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  await readJson<void>(response);
}
