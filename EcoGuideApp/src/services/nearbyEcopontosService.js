import { getDistanceKm } from '../domain/ecoRules';

// Pesquisa de ecopontos externos perto de uma posição GPS:
// 1) Google Places API (se houver chave configurada);
// 2) fallback OpenStreetMap (Overpass API).
// Devolve sempre uma lista (possivelmente vazia), já com a distância
// a cada ecoponto e ordenada do mais próximo para o mais afastado.
export async function searchNearbyEcopontosFromMaps(latitude, longitude, radiusMeters = 5000) {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  const results = [];

  if (apiKey) {
    try {
      const url =
        `https://maps.googleapis.com/maps/api/place/nearbysearch/json` +
        `?location=${latitude},${longitude}` +
        `&radius=${radiusMeters}` +
        `&keyword=${encodeURIComponent('ecoponto')}` +
        `&key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(url);
      const json = await res.json();

      if (json.status === 'OK' && Array.isArray(json.results)) {
        json.results.forEach((place, index) => {
          const lat = place.geometry?.location?.lat;
          const lng = place.geometry?.location?.lng;
          if (typeof lat === 'number' && typeof lng === 'number') {
            results.push({
              id: `gmaps_${place.place_id || index}`,
              external: true,
              name: place.name || 'Ecoponto',
              latitude: lat,
              longitude: lng,
              address: place.vicinity || '',
            });
          }
        });
      }
    } catch (_) {
      // Continua para o fallback
    }
  }

  if (results.length === 0) {
    try {
      const query =
        `[out:json][timeout:10];(` +
        `node["amenity"="recycling"](around:${radiusMeters},${latitude},${longitude});` +
        `way["amenity"="recycling"](around:${radiusMeters},${latitude},${longitude});` +
        `);out center 25;`;

      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      const json = await res.json();

      if (Array.isArray(json.elements)) {
        json.elements.forEach((el, index) => {
          const lat = el.lat ?? el.center?.lat;
          const lng = el.lon ?? el.center?.lon;
          if (typeof lat === 'number' && typeof lng === 'number') {
            const recyclingType = el.tags?.recycling_type || el.tags?.amenity || 'Reciclagem';
            results.push({
              id: `osm_${el.id || index}`,
              external: true,
              name: el.tags?.name || `Ecoponto (${recyclingType})`,
              latitude: lat,
              longitude: lng,
              address: el.tags?.['addr:street'] || '',
            });
          }
        });
      }
    } catch (_) {
      // Sem resultados externos disponíveis
    }
  }

  return results
    .map((item) => ({
      ...item,
      distanceKm: getDistanceKm(latitude, longitude, item.latitude, item.longitude),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
