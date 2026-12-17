export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const UNAVAILABLE =
  'Service momentanément indisponible. Réessayez dans un instant.';

export async function toApiError(response: Response): Promise<ApiError> {
  const { status } = response;

  if (status === 429) {
    const delay = response.headers.get('Retry-After');
    const wait = delay ? ` dans ${delay} s` : ' dans un instant';
    return new ApiError(`Trop de tentatives, réessayez${wait}.`, status);
  }
  if (status >= 502 && status <= 504) return new ApiError(UNAVAILABLE, status);

  let message = `La requête a échoué (${status}).`;
  try {
    const body = await response.json();
    const firstError = Object.values(body.errors ?? {}).flat()[0];
    message =
      typeof firstError === 'string'
        ? firstError
        : (body.detail ?? body.title ?? body.message ?? message);
  } catch {
    return new ApiError(message, status);
  }
  return new ApiError(message, status);
}

export function errorMessage(reason: unknown): string {
  return reason instanceof ApiError ? reason.message : UNAVAILABLE;
}
