import { Dispatcher } from '../Dispatcher';
import { ActionTypes } from '../ActionTypes';

// Ações globais partilhadas pelos restantes action creators:
// estado de loading e mensagens de erro.
export function setLoading() {
  Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });
}

export function setError(message) {
  Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: message });
}

export function clearError() {
  Dispatcher.dispatch({ type: ActionTypes.CLEAR_ERROR });
}
