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
import { updateUserTotalPoints } from '../../services/repositories/userRepository';
import {
  buildRecycleRecordPayload,
  calculateSacksPoints,
  normalizeEcopontoId,
  normalizeSacks,
} from '../../domain/ecoRules';

// Action creators dos registos de reciclagem (CRUD completo).
// Depois de cada escrita, os pontos totais do utilizador são
// atualizados na BD e na store, e o ranking é recarregado.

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

    const newTotalPoints = (Number(currentUser.total_points) || 0) + payload.points_earned;
    await updateUserTotalPoints(currentUser.id, newTotalPoints);

    Dispatcher.dispatch({ type: ActionTypes.RECORD_CREATED, payload: data });
    Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: newTotalPoints });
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

  if (currentUser) {
    const updatedUserPoints = Math.max(0, (Number(currentUser.total_points) || 0) + pointsDiff);
    await updateUserTotalPoints(currentUser.id, updatedUserPoints);

    Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: updatedUserPoints });
    await fetchLeaderboard();
  }

  Dispatcher.dispatch({ type: ActionTypes.RECORD_UPDATED, payload: data });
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

  if (currentUser) {
    const updatedUserPoints = Math.max(
      0,
      (Number(currentUser.total_points) || 0) - (Number(record.points_earned) || 0)
    );
    await updateUserTotalPoints(currentUser.id, updatedUserPoints);

    Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: updatedUserPoints });
    await fetchLeaderboard();
  }

  Dispatcher.dispatch({ type: ActionTypes.RECORD_DELETED, payload: record.id });
  return true;
}
