import { postJson } from './http';

const PREFIX = '/auth/api/auth';

export type Tokens = {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
};

export type Registration = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export const authApi = {
  login: (email: string, password: string) =>
    postJson<Tokens>(`${PREFIX}/login`, { email, password }),
  register: (input: Registration) => postJson(`${PREFIX}/register`, input),
  refresh: (refreshToken: string) =>
    postJson<Tokens>(`${PREFIX}/refresh`, { refreshToken }),
  logout: (refreshToken: string) =>
    postJson(`${PREFIX}/logout`, { refreshToken }),
  forgotPassword: (email: string) =>
    postJson(`${PREFIX}/forgot-password`, { email }),
  resetPassword: (email: string, token: string, newPassword: string) =>
    postJson(`${PREFIX}/reset-password`, { email, token, newPassword }),
};
