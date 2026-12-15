import { Dispatcher } from '../Dispatcher';
import { ActionTypes } from '../ActionTypes';
import { EcoStore } from '../EcoStore';
import { setLoading, setError } from './appActions';
import { listEcopontos } from '../../services/repositories/ecopontoRepository';
import { searchNearbyEcopontosFromMaps } from '../../services/nearbyEcopontosService';
import { mergeNearbyEcopontos } from '../../domain/ecoRules';

// Action creators dos ecopontos: lista da BD, pesquisa por proximidade
// (GPS + APIs externas) e seleção do ecoponto onde reciclar.

export async function fetchEcopontos() {
  const { data, error } = await listEcopontos();

  if (error) {
    setError(error.message);
    return;
  }

  Dispatcher.dispatch({ type: ActionTypes.ECOPONTOS_LOADED, payload: data || [] });
}

export async function fetchNearbyEcopontos(latitude, longitude, radiusMeters = 5000) {
  setLoading();

  const externalNearby = await searchNearbyEcopontosFromMaps(
    latitude,
    longitude,
    radiusMeters
  );

  const { combined, databaseWithDistance } = mergeNearbyEcopontos({
    external: externalNearby,
    fromDatabase: EcoStore.getState().ecopontos || [],
    latitude,
    longitude,
    radiusMeters,
  });

  Dispatcher.dispatch({
    type: ActionTypes.ECOPONTOS_LOADED,
    payload: combined.length > 0 ? combined : databaseWithDistance,
  });

  return combined;
}

export function selectEcoponto(ecoponto) {
  Dispatcher.dispatch({ type: ActionTypes.ECOPONTO_SELECTED, payload: ecoponto });
}
