import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const server = setupServer(
  http.post(
    '/auth/api/auth/logout',
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.get('https://nominatim.openstreetmap.org/search', () =>
    HttpResponse.json([]),
  ),
);
