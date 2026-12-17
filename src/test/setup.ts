import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { session } from '../auth/session';
import { server } from './server';

configure({ asyncUtilTimeout: 5_000 });

const unhandled: string[] = [];

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  server.events.on('request:unhandled', ({ request }) => {
    unhandled.push(`${request.method} ${request.url}`);
  });
});

afterEach(async () => {
  cleanup();
  await session.logout();
  localStorage.clear();
  server.resetHandlers();
  // L'application intercepte les erreurs réseau : sans ce contrôle le test passerait
  expect(unhandled.splice(0), 'requêtes non simulées').toEqual([]);
});

afterAll(() => server.close());

window.scrollTo = () => {};
HTMLCanvasElement.prototype.getContext = () => null;
