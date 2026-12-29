import { http, HttpResponse } from 'msw';
import { mock, offline, reply } from '../test/api';
import { server } from '../test/server';
import { geocode } from './geocode';

const URL = 'https://nominatim.openstreetmap.org/search';
const address = {
  line1: '1 rue des Lois',
  postalCode: '31000',
  city: 'Toulouse',
  countryIsoCode: 'FR',
};

describe('geocode', () => {
  it('interroge le géocodeur avec l’adresse découpée', async () => {
    const sent = mock('get', URL, reply([{ lat: '43.6', lon: '1.44' }]));

    await expect(geocode(address)).resolves.toEqual({
      latitude: 43.6,
      longitude: 1.44,
    });
    expect(Object.fromEntries(sent[0]!.url.searchParams)).toEqual({
      street: '1 rue des Lois',
      postalcode: '31000',
      city: 'Toulouse',
      countrycodes: 'fr',
      format: 'jsonv2',
      limit: '1',
    });
  });

  it.each([
    ['une adresse inconnue', () => reply([])],
    ['des coordonnées hors limites', () => reply([{ lat: '91', lon: '0' }])],
    ['des coordonnées illisibles', () => reply([{ lat: 'x', lon: '0' }])],
    ['une erreur du service', () => reply({}, 503)],
    ['une réponse inattendue', () => reply({ error: 'x' })],
    ['une coupure réseau', offline],
  ])('rend null après %s', async (_, response) => {
    mock('get', URL, response);

    await expect(geocode(address)).resolves.toBeNull();
  });

  it('abandonne quand le géocodeur ne répond pas', async () => {
    server.use(
      http.get(URL, async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json([{ lat: '1', lon: '2' }]);
      }),
    );

    await expect(geocode(address, 20)).resolves.toBeNull();
  });
});
