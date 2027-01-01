import { getDistanceKm } from '../domain/ecoRules';

// Pesquisa de ecopontos perto da localização GPS do utilizador, para
// mostrar os mais próximos (ordenados por distância):
// 1) Google Places API (New) — Text Search "ecoponto" com bias para
//    a posição do utilizador. Nota: a Places API legacy
//    (nearbysearch) não está ativada no projeto Google e devolve
//    REQUEST_DENIED; a API New está ativada e é a usada aqui.
// 2) OpenStreetMap (Overpass API) — nós/áreas amenity=recycling.
// As duas fontes são combinadas e deduplicadas (mesmo local a menos
// de 50 m conta uma vez, com prioridade para o Google). Devolve
// sempre uma lista (possivelmente vazia), com a distância a cada
// ecoponto e ordenada do mais próximo para o mais afastado.

const MAX_RESULTS = 20;
const DEDUPE_DISTANCE_KM = 0.05;

async function fetchWithTimeout(url, options, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchGooglePlaces(latitude, longitude, radiusMeters) {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  if (!apiKey) {
    return [];
  }

  try {
    const res = await fetchWithTimeout('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.location,places.formattedAddress',
      },
      body: JSON.stringify({
        textQuery: 'ecoponto',
        languageCode: 'pt',
        maxResultCount: MAX_RESULTS,
        locationBias: {
          circle: {
            center: { latitude, longitude },
            radius: radiusMeters,
          },
        },
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(json?.places)) {
      return [];
    }

    return json.places
      .filter(
        (place) =>
          typeof place.location?.latitude === 'number' &&
          typeof place.location?.longitude === 'number'
      )
      .map((place, index) => ({
        id: `gmaps_${place.id || index}`,
        external: true,
        source: 'Google Maps',
        name: place.displayName?.text || 'Ecoponto',
        latitude: place.location.latitude,
        longitude: place.location.longitude,
        address: place.formattedAddress || '',
      }));
  } catch (_) {
    return [];
  }
}

async function searchOpenStreetMap(latitude, longitude, radiusMeters) {
  try {
    const query =
      `[out:json][timeout:10];(` +
      `node["amenity"="recycling"](around:${radiusMeters},${latitude},${longitude});` +
      `way["amenity"="recycling"](around:${radiusMeters},${latitude},${longitude});` +
      // Sem limite de resultados de propósito: o Overpass não
      // ordena por distância, por isso qualquer limite devolve um
      // subconjunto arbitrário e pode esconder os ecopontos mais
      // próximos (verificado: com limite 20, o mais perto da Granja
      // aparecia a 1,75 km quando há um a 0,49 km). Pedimos todos
      // no raio, ordenamos por distância cá e só depois cortamos
      // para MAX_RESULTS.
      `);out center;`;

    const res = await fetchWithTimeout('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        // O Overpass rejeita (406) o User-Agent padrão do Android
        // (okhttp); identificar a app resolve e é a etiqueta pedida
        // pela política de utilização do serviço.
        'User-Agent': 'EcoGuideApp/1.0 (DSSMV student project)',
      },
      body: `data=${encodeURIComponent(query)}`,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(json?.elements)) {
      return [];
    }

    return json.elements
      .map((el, index) => {
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') {
          return null;
        }
        const recyclingType = el.tags?.recycling_type || el.tags?.amenity || 'Reciclagem';
        return {
          id: `osm_${el.id || index}`,
          external: true,
          source: 'OpenStreetMap',
          name: el.tags?.name || `Ecoponto (${recyclingType})`,
          latitude: lat,
          longitude: lng,
          address: el.tags?.['addr:street'] || '',
        };
      })
      .filter(Boolean);
  } catch (_) {
    return [];
  }
}

export async function searchNearbyEcopontosFromMaps(latitude, longitude, radiusMeters = 5000) {
  const [googleResults, osmResults] = await Promise.all([
    searchGooglePlaces(latitude, longitude, radiusMeters),
    searchOpenStreetMap(latitude, longitude, radiusMeters),
  ]);

  // Google primeiro; o OSM só acrescenta locais que o Google não
  // devolveu (a mais de 50 m de qualquer resultado já na lista).
  const combined = [...googleResults];
  for (const osmEcoponto of osmResults) {
    const duplicate = combined.some(
      (existing) =>
        getDistanceKm(
          existing.latitude,
          existing.longitude,
          osmEcoponto.latitude,
          osmEcoponto.longitude
        ) < DEDUPE_DISTANCE_KM
    );
    if (!duplicate) {
      combined.push(osmEcoponto);
    }
  }

  const sorted = combined
    .map((item) => ({
      ...item,
      distanceKm: getDistanceKm(latitude, longitude, item.latitude, item.longitude),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // O Text Search do Google usa locationBias (não é um limite): pode
  // devolver locais fora do raio. Filtra pelo raio pedido, mas se
  // houver poucos resultados perto, mostra na mesma os mais próximos
  // (a distância aparece na lista, por isso não engana ninguém).
  const withinRadius = sorted.filter((item) => item.distanceKm <= radiusMeters / 1000);
  if (withinRadius.length < 3) {
    return sorted.slice(0, 5);
  }

  // Em zonas densas, os 20 mais próximos seriam quase só contentores
  // sem nome do OpenStreetMap e os ecocentros do Google (com nome e
  // morada) ficavam fora da lista. Reserva até 5 lugares para o
  // Google e preenche o resto com os mais próximos do OSM; a lista
  // final continua ordenada por distância.
  const googleWithin = withinRadius.filter((item) => item.source === 'Google Maps');
  const selected = googleWithin.slice(0, 5);
  for (const item of withinRadius) {
    if (selected.length >= MAX_RESULTS) break;
    if (!selected.includes(item)) selected.push(item);
  }
  return selected.sort((a, b) => a.distanceKm - b.distanceKm);
}
