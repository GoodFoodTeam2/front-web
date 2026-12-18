import { authApi, type Tokens } from '../api/auth';
import { ApiError } from '../api/errors';
import { send } from '../api/http';

const STORAGE_KEY = 'goodfood.session.v1';
const EXPIRY_MARGIN_MS = 30_000;

export type SessionState = {
  tokens: Tokens | null;
  expired: boolean;
  passwordChanged?: boolean;
};

const listeners = new Set<() => void>();
let pendingRefresh: Promise<Tokens> | null = null;

function read(): Tokens | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const tokens = stored ? (JSON.parse(stored) as Tokens) : null;
    if (!tokens) return null;
    return Date.parse(tokens.refreshTokenExpiresAtUtc) > Date.now()
      ? tokens
      : null;
  } catch {
    return null;
  }
}

const initialTokens = read();
let state: SessionState = {
  tokens: initialTokens,
  expired: !initialTokens && localStorage.getItem(STORAGE_KEY) !== null,
};

function notify(next: SessionState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function publish(next: SessionState) {
  if (next.tokens) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next.tokens));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  notify(next);
}

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  notify({ tokens: read(), expired: false });
});

function expire(): ApiError {
  if (!state.passwordChanged) publish({ tokens: null, expired: true });
  return new ApiError('Votre session a expiré. Reconnectez-vous.', 401);
}

function refresh(current: Tokens): Promise<Tokens> {
  pendingRefresh ??= authApi
    .refresh(current.refreshToken)
    .then((tokens) => {
      if (state.passwordChanged) throw expire();
      publish({ tokens, expired: false });
      return tokens;
    })
    .catch((reason: unknown) => {
      if (reason instanceof ApiError && reason.status === 401) {
        const latest = read();
        if (latest && latest.refreshToken !== current.refreshToken)
          return latest;
        throw expire();
      }
      throw reason;
    })
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

export const session = {
  get: () => state,

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async login(email: string, password: string) {
    const tokens = await authApi.login(email, password);
    publish({ tokens, expired: false });
  },

  async logout() {
    const current = state.tokens;
    publish({ tokens: null, expired: false });
    if (current) {
      await authApi.logout(current.refreshToken).catch(() => undefined);
    }
  },

  completePasswordChange() {
    publish({ tokens: null, expired: false, passwordChanged: true });
  },

  async renew(): Promise<void> {
    await refresh(await session.ensureFresh());
  },

  async ensureFresh(): Promise<Tokens> {
    const current = read();
    if (!current) throw expire();
    const expiresAt = Date.parse(current.accessTokenExpiresAtUtc);
    return expiresAt > Date.now() + EXPIRY_MARGIN_MS
      ? current
      : refresh(current);
  },

  async fetch(path: string, init: RequestInit = {}): Promise<Response> {
    const withToken = (tokens: Tokens) => {
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${tokens.accessToken}`);
      return send(path, { ...init, headers });
    };

    const tokens = await session.ensureFresh();
    const response = await withToken(tokens);
    if (response.status !== 401) return response;

    const retried = await withToken(await refresh(tokens));
    if (retried.status === 401) throw expire();
    return retried;
  },
};
