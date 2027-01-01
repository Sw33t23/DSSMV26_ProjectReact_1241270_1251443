import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { fetchNearbyEcopontos, selectEcoponto } from '../flux/actions/ecopontoActions';
import { getCurrentCoordinates } from '../services/locationService';
import { getDistanceKm } from '../domain/ecoRules';

export function EcopontosScreen({ ecopontos, selectedEcoponto, onSelectDone }) {
  const [userLocation, setUserLocation] = useState(null);
  const [region, setRegion] = useState(null);
  const [locating, setLocating] = useState(true);

  // Obtém a posição GPS e os ecopontos à volta; quem chama decide o
  // que fazer com o resultado (montagem inicial ou botão do mais próximo).
  const fetchAroundUser = async () => {
    const { granted, coordinates } = await getCurrentCoordinates();
    if (!granted) {
      return { granted: false, coordinates: null, found: [] };
    }
    const found = await fetchNearbyEcopontos(
      coordinates.latitude,
      coordinates.longitude,
      5000
    );
    return { granted: true, coordinates, found };
  };

  const showOnMap = (coordinates) => {
    setUserLocation(coordinates);
    setRegion({
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      latitudeDelta: 0.03,
      longitudeDelta: 0.03,
    });
  };

  const warnPermissionDenied = () =>
    Alert.alert('Permissão GPS', 'Ativa a localização para obter a tua posição real.');

  useEffect(() => {
    let cancelled = false;
    fetchAroundUser()
      .then(({ granted, coordinates }) => {
        if (cancelled) return;
        if (!granted) {
          warnPermissionDenied();
          return;
        }
        showOnMap(coordinates);
      })
      .finally(() => {
        if (!cancelled) {
          setLocating(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // Só na montagem do ecrã.
  }, []);

  const handleFindNearest = async () => {
    setLocating(true);
    try {
      const { granted, coordinates, found } = await fetchAroundUser();
      if (!granted) {
        warnPermissionDenied();
        return;
      }
      showOnMap(coordinates);

      if (!found || found.length === 0) {
        Alert.alert(
          'Sem ecopontos encontrados',
          'Não foram devolvidos ecopontos nas proximidades da tua localização GPS atual.'
        );
        return;
      }
      const nearest = found[0];
      setRegion({
        latitude: Number(nearest.latitude),
        longitude: Number(nearest.longitude),
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      });
      selectEcoponto(nearest);
      Alert.alert(
        'Ecoponto Mais Próximo',
        `${nearest.name} (${nearest.distanceKm.toFixed(2)} km da tua posição).`
      );
    } finally {
      setLocating(false);
    }
  };

  return (
    <View>
      <Text style={styles.sectionTitle}>📍 Ecopontos Perto de Ti (GPS)</Text>

      {locating && <ActivityIndicator style={{ marginVertical: 8 }} />}

      {userLocation ? (
        <Text style={styles.coordsText}>
          Posição GPS atual: {userLocation.latitude.toFixed(5)}, {userLocation.longitude.toFixed(5)}
        </Text>
      ) : (
        !locating && (
          <Text style={styles.coordsText}>A aguardar localização GPS do dispositivo...</Text>
        )
      )}

      {region && (
        <View style={styles.mapWrapper}>
          <MapView
            style={styles.map}
            region={region}
            showsUserLocation
            showsMyLocationButton
          >
            {ecopontos.map((ep, idx) => {
              const lat = Number(ep.latitude);
              const lon = Number(ep.longitude);
              if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

              const isSelected = selectedEcoponto?.id === ep.id;
              return (
                <Marker
                  key={String(ep.id ?? idx)}
                  coordinate={{ latitude: lat, longitude: lon }}
                  title={ep.name}
                  description={ep.address || (isSelected ? 'Selecionado' : 'Toca para selecionar')}
                  pinColor={isSelected ? '#15803d' : '#ef4444'}
                  onCalloutPress={() => {
                    selectEcoponto(ep);
                    onSelectDone();
                  }}
                />
              );
            })}
          </MapView>
        </View>
      )}

      <TouchableOpacity style={styles.primaryBtn} onPress={handleFindNearest}>
        <Text style={styles.primaryBtnText}>ECOPONTO MAIS PRÓXIMO (GPS)</Text>
      </TouchableOpacity>

      {!locating && ecopontos.length === 0 && (
        <Text style={styles.coordsText}>
          Sem ecopontos para mostrar. Verifica a ligação e a permissão de localização.
        </Text>
      )}

      {ecopontos.map((ep, idx) => {
        const selected = selectedEcoponto?.id === ep.id;
        const dist =
          typeof ep.distanceKm === 'number'
            ? ep.distanceKm
            : userLocation &&
              Number.isFinite(Number(ep.latitude)) &&
              Number.isFinite(Number(ep.longitude))
            ? getDistanceKm(
                userLocation.latitude,
                userLocation.longitude,
                Number(ep.latitude),
                Number(ep.longitude)
              )
            : null;

        return (
          <TouchableOpacity
            key={String(ep.id ?? idx)}
            style={[styles.listItem, selected && styles.listItemSelected]}
            onPress={() => {
              selectEcoponto(ep);
              onSelectDone();
            }}
          >
            <Text style={styles.itemTitle}>
              {ep.name}
              {typeof dist === 'number' ? ` • ${dist.toFixed(2)} km` : ''}
            </Text>
            {ep.address ? <Text style={styles.addressText}>{ep.address}</Text> : null}
            <Text style={styles.itemSub}>
              Lat: {Number(ep.latitude).toFixed(4)} | Lon: {Number(ep.longitude).toFixed(4)}
              {' • '}
              {ep.source || 'Base de dados'}
            </Text>
            <Text style={styles.selectHint}>
              {selected ? '✅ Selecionado' : 'Tocar para registar reciclagem aqui'}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 19, fontWeight: '800', color: '#14532d', marginBottom: 6 },
  coordsText: { fontSize: 12, color: '#6b7c70', marginBottom: 10 },
  mapWrapper: {
    height: 250,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#dcebe0',
  },
  map: { flex: 1 },
  primaryBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14, letterSpacing: 0.4 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  listItemSelected: { borderColor: '#16a34a', backgroundColor: '#f0fdf4' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#14231a' },
  addressText: { fontSize: 12, color: '#4b5563', marginTop: 2 },
  itemSub: { fontSize: 12, color: '#16a34a', fontWeight: '600', marginTop: 3 },
  selectHint: { fontSize: 12, color: '#6b7c70', marginTop: 4 },
});
