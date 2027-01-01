import { Dispatcher } from './Dispatcher.js';
import { ActionTypes } from './ActionTypes.js';

// EcoStore: guarda o estado global da aplicação e é a única a alterá-lo,
// sempre em resposta a ações recebidas do Dispatcher.
//
// O reducer é uma função pura (estado + ação -> novo estado), o que torna
// cada transição fácil de ler e de testar isoladamente. A store em si é
// criada por uma factory funcional, sem classes.

export const initialState = {
  currentUser: null,
  leaderboard: [],
  ecopontos: [],
  selectedEcoponto: null,
  records: [],
  loading: false,
  error: null,
};

export function ecoReducer(state, action) {
  switch (action.type) {
    case ActionTypes.APP_LOADING:
      return { ...state, loading: true, error: null };

    case ActionTypes.APP_ERROR:
      return { ...state, loading: false, error: action.payload };

    case ActionTypes.CLEAR_ERROR:
      return { ...state, error: null };

    case ActionTypes.AUTH_SUCCESS:
      return { ...state, loading: false, error: null, currentUser: action.payload };

    case ActionTypes.AUTH_LOGOUT:
      return {
        ...state,
        currentUser: null,
        records: [],
        selectedEcoponto: null,
        error: null,
      };

    case ActionTypes.USER_POINTS_UPDATED:
      return {
        ...state,
        currentUser: state.currentUser
          ? { ...state.currentUser, total_points: action.payload }
          : null,
      };

    case ActionTypes.LEADERBOARD_LOADED:
      return { ...state, loading: false, leaderboard: action.payload || [] };

    case ActionTypes.ECOPONTOS_LOADED:
      return { ...state, loading: false, ecopontos: action.payload || [] };

    case ActionTypes.ECOPONTO_SELECTED:
      return { ...state, selectedEcoponto: action.payload };

    case ActionTypes.RECORDS_LOADED:
      return { ...state, loading: false, records: action.payload || [] };

    case ActionTypes.RECORD_CREATED:
      return {
        ...state,
        loading: false,
        error: null,
        records: [action.payload, ...state.records],
      };

    case ActionTypes.RECORD_UPDATED:
      return {
        ...state,
        loading: false,
        error: null,
        records: state.records.map((record) =>
          record.id === action.payload.id ? action.payload : record
        ),
      };

    case ActionTypes.RECORD_DELETED:
      return {
        ...state,
        loading: false,
        error: null,
        records: state.records.filter((record) => record.id !== action.payload),
      };

    default:
      return state;
  }
}

export function createEcoStore(dispatcher) {
  const listeners = new Set();
  let state = initialState;

  function emitChange() {
    for (const listener of listeners) {
      listener();
    }
  }

  function handleAction(action) {
    const nextState = ecoReducer(state, action);
    if (nextState !== state) {
      state = nextState;
      emitChange();
    }
  }

  const dispatchToken = dispatcher.register(handleAction);

  return {
    dispatchToken,
    getState: () => state,
    addChangeListener: (listener) => listeners.add(listener),
    removeChangeListener: (listener) => listeners.delete(listener),
  };
}

// Instância única partilhada por toda a aplicação.
export const EcoStore = createEcoStore(Dispatcher);
