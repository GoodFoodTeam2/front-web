export type Profile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string | null;
};

export function readProfile(accessToken: string): Profile | null {
  try {
    const payload = accessToken.split('.')[1]!;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return {
      id: claims.sub,
      email: claims.email,
      firstName: claims.given_name,
      lastName: claims.family_name,
      role: claims.role ?? null,
    };
  } catch {
    return null;
  }
}
