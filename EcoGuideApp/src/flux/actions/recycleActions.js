import { Dispatcher } from '../Dispatcher';
import { ActionTypes } from '../ActionTypes';
import { EcoStore } from '../EcoStore';
import { setLoading, setError } from './appActions';
import { fetchLeaderboard } from './leaderboardActions';
import {
  listRecordsByUser,
  insertRecord,
  updateRecord,
  deleteRecord,
} from '../../services/repositories/recycleRecordRepository';
import { findUserById } from '../../services/repositories/userRepository';
import {
  buildRecycleRecordPayload,
  calculateSacksPoints,
  MAX_SACKS_PER_CATEGORY,
  normalizeEcopontoId,
  normalizeSacks,
} from '../../domain/ecoRules';

// Action creators dos registos de reciclagem (CRUD completo).
// Os pontos totais são mantidos pela base de dados (trigger
// tr_update_points_after_recycle em INSERT/UPDATE/DELETE); a app
// apenas relê o utilizador depois de cada escrita para atualizar
// a store e recarrega o ranking.

// Relê o total de pontos já atualizado pelo trigger. Se a leitura
// falhar, usa o valor calculado localmente como fallback de UI.
async function refreshUserPoints(currentUser, fallbackPoints) {
  const { data, error } = await findUserById(currentUser.id);
  const totalPoints = !error && data ? data.total_points : fallbackPoints;
  Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: totalPoints });
}

export async function fetchUserRecords(userId) {
  if (!userId) return;
  setLoading();

  const { data, error } = await listRecordsByUser(userId);

  if (error) {
    setError(error.message);
    return;
  }

  Dispatcher.dispatch({ type: ActionTypes.RECORDS_LOADED, payload: data || [] });
}

export async function createRecycleRecord({ sacksYellow, sacksGreen, sacksBlue, ecopontoId }) {
  const currentUser = EcoStore.getState().currentUser;
  setLoading();

  try {
    const payload = buildRecycleRecordPayload({
      sacksYellow,
      sacksGreen,
      sacksBlue,
      userId: currentUser?.id,
      ecopontoId: normalizeEcopontoId(ecopontoId),
    });

    const { data, error } = await insertRecord(payload);

    if (error) {
      setError(error.message);
      return false;
    }

    Dispatcher.dispatch({ type: ActionTypes.RECORD_CREATED, payload: data });
    await refreshUserPoints(
      currentUser,
      (Number(currentUser.total_points) || 0) + payload.points_earned
    );
    await fetchLeaderboard();
    return true;
  } catch (err) {
    setError(err.message);
    return false;
  }
}

export async function updateRecycleRecord(record, { sacksYellow, sacksGreen, sacksBlue }) {
  const currentUser = EcoStore.getState().currentUser;
  setLoading();

  const sacks = normalizeSacks({ sacksYellow, sacksGreen, sacksBlue });

  if (sacks.yellow + sacks.green + sacks.blue <= 0) {
    setError('O registo tem de ter pelo menos 1 saco.');
    return false;
  }
  if (
    sacks.yellow > MAX_SACKS_PER_CATEGORY ||
    sacks.green > MAX_SACKS_PER_CATEGORY ||
    sacks.blue > MAX_SACKS_PER_CATEGORY
  ) {
    setError(`Máximo de ${MAX_SACKS_PER_CATEGORY} sacos por categoria.`);
    return false;
  }

  const newPoints = calculateSacksPoints({ sacksYellow, sacksGreen, sacksBlue });
  const pointsDiff = newPoints - (Number(record.points_earned) || 0);

  const { data, error } = await updateRecord(record.id, {
    sacks_yellow: sacks.yellow,
    sacks_green: sacks.green,
    sacks_blue: sacks.blue,
    points_earned: newPoints,
  });

  if (error) {
    setError(error.message);
    return false;
  }

  Dispatcher.dispatch({ type: ActionTypes.RECORD_UPDATED, payload: data });
  if (currentUser) {
    await refreshUserPoints(
      currentUser,
      Math.max(0, (Number(currentUser.total_points) || 0) + pointsDiff)
    );
    await fetchLeaderboard();
  }
  return true;
}

export async function deleteRecycleRecord(record) {
  const currentUser = EcoStore.getState().currentUser;
  setLoading();

  const { error } = await deleteRecord(record.id);

  if (error) {
    setError(error.message);
    return false;
  }

  Dispatcher.dispatch({ type: ActionTypes.RECORD_DELETED, payload: record.id });
  if (currentUser) {
    await refreshUserPoints(
      currentUser,
      Math.max(0, (Number(currentUser.total_points) || 0) - (Number(record.points_earned) || 0))
    );
    await fetchLeaderboard();
  }
  return true;
}
