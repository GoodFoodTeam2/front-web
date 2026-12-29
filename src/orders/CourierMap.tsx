import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, type RefObject } from 'react';
import { catalogueApi } from '../api/catalogue';
import { useLoad } from '../components/useLoad';
import { useCourierTracking } from './useCourierTracking';

const TILES: string =
  import.meta.env.VITE_MAP_TILE_URL ??
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const ZOOM = 15;
const STALE_MINUTES = 2;

const icon = (emoji: string) =>
  L.divIcon({
    className: 'map-marker',
    html: emoji,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });

function usePlace(
  map: RefObject<L.Map | null>,
  places: RefObject<Set<L.Marker>>,
  emoji: string,
  title: string,
  latitude?: number | null,
  longitude?: number | null,
) {
  useEffect(() => {
    if (!map.current || latitude == null || longitude == null) return;
    const shown = places.current;
    const marker = L.marker([latitude, longitude], {
      icon: icon(emoji),
      title,
    }).addTo(map.current);
    shown.add(marker);
    return () => {
      shown.delete(marker);
      marker.remove();
    };
  }, [map, places, emoji, title, latitude, longitude]);
}

type Props = { deliveryId: string; restaurantId: string };

export default function CourierMap({ deliveryId, restaurantId }: Props) {
  const { tracking, error } = useCourierTracking(deliveryId);
  const restaurant = useLoad(restaurantId, () =>
    catalogueApi.restaurant(restaurantId),
  );
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const courier = useRef<L.Marker | null>(null);
  const places = useRef(new Set<L.Marker>());

  const position = tracking?.courierPosition ?? null;
  const origin = restaurant.data?.address;
  const destination = tracking?.address;
  const hasCourier = position !== null;

  useEffect(() => {
    const created = L.map(container.current!, { scrollWheelZoom: false });
    L.tileLayer(TILES, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    map.current = created;
    return () => {
      created.remove();
      map.current = null;
      courier.current = null;
    };
  }, []);

  usePlace(
    map,
    places,
    '🍽️',
    'Restaurant',
    origin?.latitude,
    origin?.longitude,
  );
  usePlace(
    map,
    places,
    '🏠',
    'Adresse de livraison',
    destination?.latitude,
    destination?.longitude,
  );

  useEffect(() => {
    if (!map.current) return;
    if (!position) {
      courier.current?.remove();
      courier.current = null;
      return;
    }
    const at = L.latLng(position.latitude, position.longitude);
    if (courier.current) {
      courier.current.setLatLng(at);
      // Le zoom choisi par le client est conservé
      if (!map.current.getBounds().contains(at)) map.current.panTo(at);
    } else {
      courier.current = L.marker(at, {
        icon: icon('🛵'),
        title: 'Livreur',
        zIndexOffset: 1000,
      }).addTo(map.current);
    }
  }, [position]);

  useEffect(() => {
    const markers = [...places.current];
    if (courier.current) markers.push(courier.current);
    if (!map.current || markers.length === 0) return;
    map.current.fitBounds(
      L.latLngBounds(markers.map((marker) => marker.getLatLng())),
      { padding: [40, 40], maxZoom: ZOOM },
    );
  }, [
    hasCourier,
    origin?.latitude,
    origin?.longitude,
    destination?.latitude,
    destination?.longitude,
  ]);

  const age = position
    ? Math.floor((Date.now() - Date.parse(position.recordedAt)) / 60_000)
    : 0;

  return (
    <>
      <div
        ref={container}
        className="map"
        role="region"
        aria-label="Carte de suivi du livreur"
      />
      <p className="muted small" role="status">
        {error ??
          (!position
            ? 'En attente de la position du livreur…'
            : age >= STALE_MINUTES
              ? `Dernière position reçue il y a ${age} min.`
              : 'Position du livreur à jour.')}
      </p>
    </>
  );
}
