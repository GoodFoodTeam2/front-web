export type Preferences = { address: string; cuisines: string[] };

const key = (userId: string) => `goodfood.preferences.${userId}`;

export function loadPreferences(userId: string): Preferences {
  const empty: Preferences = { address: '', cuisines: [] };
  try {
    const stored = localStorage.getItem(key(userId));
    return stored ? { ...empty, ...JSON.parse(stored) } : empty;
  } catch {
    return empty;
  }
}

export function savePreferences(userId: string, preferences: Preferences) {
  localStorage.setItem(key(userId), JSON.stringify(preferences));
}
