import * as Location from 'expo-location';

// Acesso ao GPS do dispositivo, isolado da UI: a screen só recebe
// coordenadas (ou a indicação de permissão negada) e trata da parte
// visual (alertas, região do mapa).
export async function getCurrentCoordinates() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { granted: false, coordinates: null };
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      granted: true,
      coordinates: {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      },
    };
  } catch (_) {
    // GPS desligado, timeout, etc.: a screen mostra o aviso em vez
    // de a promise rejeitar sem tratamento.
    return { granted: false, coordinates: null, error: true };
  }
}
