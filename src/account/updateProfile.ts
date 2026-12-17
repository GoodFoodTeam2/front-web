import { ApiError } from '../api/errors';
import { readJson } from '../api/http';
import { session } from '../auth/session';

export type ProfileUpdate = {
  firstName: string;
  lastName: string;
  email: string;
};

export async function updateProfile(update: ProfileUpdate): Promise<void> {
  const response = await session.fetch('/auth/api/auth/me', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(update),
  });

  if (response.status === 404 || response.status === 405) {
    throw new ApiError(
      'La modification du profil n’est pas encore disponible.',
      response.status,
    );
  }
  await readJson(response);
  await session.renew();
}
