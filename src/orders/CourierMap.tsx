import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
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

type Props = { deliveryId: string; restaurantId: string };

export default function CourierMap({ deliveryId, restaurantId }: Props) {
  const { tracking, error } = useCourierTracking(deliveryId);
  const restaurant = useLoad(restaurantId, () =>
    catalogueApi.restaurant(restaurantId),
  );
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const courier = useRef<L.Marker | null>(null);

  const position = tracking?.courierPosition ?? null;
  const origin = restaurant.data?.address;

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

  useEffect(() => {
    if (!map.current || origin?.latitude == null || origin.longitude == null) {
      return;
    }
    const marker = L.marker([origin.latitude, origin.longitude], {
      icon: icon('🍽️'),
      title: 'Restaurant',
    }).addTo(map.current);
    if (!courier.current) map.current.setView(marker.getLatLng(), ZOOM);
    return () => void marker.remove();
  }, [origin?.latitude, origin?.longitude]);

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
      map.current.setView(at, ZOOM);
    }
  }, [position]);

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
