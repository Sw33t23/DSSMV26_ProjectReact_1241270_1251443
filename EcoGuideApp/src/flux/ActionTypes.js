// Tipos de ação do Flux.
//
// Fluxo da aplicação:
//   View (screens/App) -> Action Creators (src/flux/actions)
//     -> Dispatcher -> EcoStore -> View
//
// As views nunca alteram o estado diretamente: chamam action creators,
// que despacham ações com um destes tipos. Só a EcoStore muda o estado.
export const ActionTypes = Object.freeze({
  // Estado global da aplicação
  APP_LOADING: 'APP_LOADING',
  APP_ERROR: 'APP_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',

  // Autenticação e pontos do utilizador
  AUTH_SUCCESS: 'AUTH_SUCCESS',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  USER_POINTS_UPDATED: 'USER_POINTS_UPDATED',

  // Ranking
  LEADERBOARD_LOADED: 'LEADERBOARD_LOADED',

  // Ecopontos
  ECOPONTOS_LOADED: 'ECOPONTOS_LOADED',
  ECOPONTO_SELECTED: 'ECOPONTO_SELECTED',

  // Registos de reciclagem (CRUD)
  RECORDS_LOADED: 'RECORDS_LOADED',
  RECORD_CREATED: 'RECORD_CREATED',
  RECORD_UPDATED: 'RECORD_UPDATED',
  RECORD_DELETED: 'RECORD_DELETED',
});
