// Testes unitários das regras de domínio e do Flux (Dispatcher +
// EcoStore/reducer). Correm em Node, sem emulador nem rede:
//   npm test
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateSacksPoints,
  normalizeSacks,
  buildRecycleRecordPayload,
  normalizeEcopontoId,
  getBadgeProgress,
  getDistanceKm,
  mergeNearbyEcopontos,
  MAX_SACKS_PER_CATEGORY,
} from '../src/domain/ecoRules.js';
import { createDispatcher } from '../src/flux/Dispatcher.js';
import { createEcoStore, ecoReducer, initialState } from '../src/flux/EcoStore.js';
import { ActionTypes } from '../src/flux/ActionTypes.js';

test('pontos por saco: amarelo 15, verde 10, azul 5', () => {
  assert.equal(calculateSacksPoints({ sacksYellow: 1 }), 15);
  assert.equal(calculateSacksPoints({ sacksGreen: 1 }), 10);
  assert.equal(calculateSacksPoints({ sacksBlue: 1 }), 5);
  assert.equal(calculateSacksPoints({ sacksYellow: 2, sacksGreen: 1, sacksBlue: 3 }), 55);
});

test('normalizeSacks: strings, negativos e lixo viram inteiros >= 0', () => {
  assert.deepEqual(normalizeSacks({ sacksYellow: '3', sacksGreen: '-2', sacksBlue: 'abc' }), {
    yellow: 3,
    green: 0,
    blue: 0,
  });
});

test('payload de registo válido', () => {
  assert.deepEqual(
    buildRecycleRecordPayload({
      sacksYellow: 1,
      sacksGreen: 0,
      sacksBlue: 0,
      userId: 7,
      ecopontoId: 3,
    }),
    {
      sacks_yellow: 1,
      sacks_green: 0,
      sacks_blue: 0,
      points_earned: 15,
      user_id: 7,
      ecoponto_id: 3,
    }
  );
});

test('payload rejeita zero sacos, sem sessão e acima do teto', () => {
  assert.throws(() =>
    buildRecycleRecordPayload({ sacksYellow: 0, sacksGreen: 0, sacksBlue: 0, userId: 7 })
  );
  assert.throws(() => buildRecycleRecordPayload({ sacksYellow: 1, userId: null }));
  assert.throws(() =>
    buildRecycleRecordPayload({
      sacksYellow: MAX_SACKS_PER_CATEGORY + 1,
      userId: 7,
    })
  );
});

test('normalizeEcopontoId: BD numérico, externo (Google/OSM) vira null', () => {
  assert.equal(normalizeEcopontoId(4), 4);
  assert.equal(normalizeEcopontoId('4'), 4);
  assert.equal(normalizeEcopontoId('gmaps_abc'), null);
  assert.equal(normalizeEcopontoId('osm_123'), null);
  assert.equal(normalizeEcopontoId(null), null);
});

test('medalhas: fronteiras de nível e progresso', () => {
  assert.equal(getBadgeProgress(0).current.level, 1);
  assert.equal(getBadgeProgress(49).current.level, 1);
  assert.equal(getBadgeProgress(50).current.level, 2);
  assert.equal(getBadgeProgress(75).progressRatio, 0.5);
  assert.equal(getBadgeProgress(499).current.level, 10);
  assert.equal(getBadgeProgress(500).current.level, 11);
  assert.equal(getBadgeProgress(500).next, null);
  assert.equal(getBadgeProgress(10000).progressRatio, 1);
});

test('getDistanceKm: Haversine Porto-Lisboa e distância zero', () => {
  const d = getDistanceKm(41.1579, -8.6291, 38.7223, -9.1393);
  assert.ok(d > 270 && d < 280, `esperado ~274 km, obtido ${d}`);
  assert.equal(getDistanceKm(41, -8, 41, -8), 0);
});

test('mergeNearbyEcopontos: deduplica <30 m, filtra raio, ordena', () => {
  const external = [
    { id: 'g1', external: true, name: 'Ext', latitude: 41.16, longitude: -8.63, distanceKm: 0.2 },
  ];
  const fromDatabase = [
    { id: 1, name: 'Duplicado', latitude: 41.1601, longitude: -8.6301 },
    { id: 2, name: 'Perto', latitude: 41.17, longitude: -8.64 },
    { id: 3, name: 'Longe', latitude: 42.5, longitude: -8.6 },
  ];
  const { combined, databaseWithDistance } = mergeNearbyEcopontos({
    external,
    fromDatabase,
    latitude: 41.1579,
    longitude: -8.6291,
    radiusMeters: 5000,
  });
  assert.deepEqual(
    combined.map((e) => e.name),
    ['Ext', 'Perto']
  );
  assert.equal(databaseWithDistance.length, 3);
});

test('Dispatcher entrega ações e rejeita ação sem type', () => {
  const dispatcher = createDispatcher();
  let received = null;
  dispatcher.register((action) => {
    received = action;
  });
  dispatcher.dispatch({ type: 'X', payload: 1 });
  assert.equal(received.payload, 1);
  assert.throws(() => dispatcher.dispatch({}));
});

test('EcoStore: auth, CRUD de registos, pontos e logout', () => {
  const dispatcher = createDispatcher();
  const store = createEcoStore(dispatcher);
  let notifications = 0;
  store.addChangeListener(() => {
    notifications += 1;
  });

  dispatcher.dispatch({
    type: ActionTypes.AUTH_SUCCESS,
    payload: { id: 7, username: 'goncalo', total_points: 0 },
  });
  dispatcher.dispatch({ type: ActionTypes.RECORD_CREATED, payload: { id: 1, points_earned: 15 } });
  dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: 15 });
  assert.equal(store.getState().currentUser.total_points, 15);
  assert.equal(store.getState().records.length, 1);

  dispatcher.dispatch({ type: ActionTypes.RECORD_UPDATED, payload: { id: 1, points_earned: 30 } });
  assert.equal(store.getState().records[0].points_earned, 30);

  dispatcher.dispatch({ type: ActionTypes.RECORD_DELETED, payload: 1 });
  assert.equal(store.getState().records.length, 0);

  dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
  assert.equal(store.getState().currentUser, null);
  assert.ok(notifications >= 6);
});

test('reducer ignora ação desconhecida sem mudar a referência', () => {
  assert.equal(ecoReducer(initialState, { type: 'DESCONHECIDA' }), initialState);
});
