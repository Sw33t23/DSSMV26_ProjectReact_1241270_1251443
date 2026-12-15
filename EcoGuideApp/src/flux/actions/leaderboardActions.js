import { Dispatcher } from '../Dispatcher';
import { ActionTypes } from '../ActionTypes';
import { listUsersByPoints } from '../../services/repositories/userRepository';

// Action creator do ranking global (utilizadores ordenados por pontos).
export async function fetchLeaderboard() {
  const { data, error } = await listUsersByPoints();

  if (!error && data) {
    Dispatcher.dispatch({ type: ActionTypes.LEADERBOARD_LOADED, payload: data });
  }
}
