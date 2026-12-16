import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';

afterEach(async () => {
  cleanup();
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
  );
  const { session } = await import('../auth/session');
  await session.logout();
  localStorage.clear();
  vi.unstubAllGlobals();
});

window.scrollTo = () => {};
