const GEOCODING_URL: string =
  import.meta.env.VITE_GEOCODING_URL ??
  'https://nominatim.openstreetmap.org/search';

const TIMEOUT_MS = 3000;

export type Coordinates = { latitude: number; longitude: number };

type Query = {
  line1: string;
  postalCode: string;
  city: string;
  countryIsoCode: string;
};

export async function geocode(
  address: Query,
  timeoutMs = TIMEOUT_MS,
): Promise<Coordinates | null> {
  const params = new URLSearchParams({
    street: address.line1,
    postalcode: address.postalCode,
    city: address.city,
    countrycodes: address.countryIsoCode.toLowerCase(),
    format: 'jsonv2',
    limit: '1',
  });
  try {
    const response = await fetch(`${GEOCODING_URL}?${params}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const [found] = (await response.json()) as { lat: string; lon: string }[];
    const latitude = Number.parseFloat(found?.lat ?? '');
    const longitude = Number.parseFloat(found?.lon ?? '');
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { latitude, longitude }
      : null;
  } catch {
    return null;
  }
}
