import { Dispatcher } from '../Dispatcher';
import { ActionTypes } from '../ActionTypes';
import { setLoading, setError } from './appActions';
import { fetchEcopontos } from './ecopontoActions';
import { fetchUserRecords } from './recycleActions';
import { fetchLeaderboard } from './leaderboardActions';
import {
  findUserById,
  findUserByCredentials,
  findUserIdByUsername,
  insertUser,
} from '../../services/repositories/userRepository';
import { saveSessionUserId, readSessionUserId } from '../../services/sessionStorage';
import { isSupabaseConfigured } from '../../services/supabase';

const NOT_CONFIGURED_MESSAGE =
  'Configuração em falta: cria o ficheiro .env (ver .env.example) e reinicia a app.';

// Traduz erros crus do Supabase/rede para mensagens apresentáveis.
function friendlyError(error) {
  const message = error?.message || '';
  if (/duplicate|unique/i.test(message)) {
    return 'Esse nome de utilizador já existe.';
  }
  if (/fetch|network|failed/i.test(message)) {
    return 'Sem ligação ao servidor. Verifica a internet e tenta outra vez.';
  }
  return 'Ocorreu um erro inesperado. Tenta outra vez.';
}

// Action creators de autenticação: restaurar sessão, login, registo e
// logout. Após autenticar, carregam-se os dados iniciais da app
// (ecopontos, registos do utilizador e ranking).

async function loadInitialData(userId) {
  await Promise.all([fetchEcopontos(), fetchUserRecords(userId), fetchLeaderboard()]);
}

function authenticate(user) {
  saveSessionUserId(user.id);
  Dispatcher.dispatch({ type: ActionTypes.AUTH_SUCCESS, payload: user });
  return loadInitialData(user.id);
}

export async function restoreSession() {
  if (!isSupabaseConfigured) {
    setError(NOT_CONFIGURED_MESSAGE);
    return false;
  }
  const savedId = readSessionUserId();
  if (!savedId) {
    return false;
  }

  const numericId = /^\d+$/.test(String(savedId)) ? Number(savedId) : savedId;
  setLoading();

  const { data, error } = await findUserById(numericId);

  if (error) {
    // Falha de rede/servidor: mantém a sessão guardada para a
    // próxima abertura, em vez de fazer logout silencioso.
    setError(friendlyError(error));
    Dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
    return false;
  }
  if (!data) {
    saveSessionUserId(null);
    Dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
    return false;
  }

  await authenticate(data);
  return true;
}

export async function login(username, password) {
  if (!isSupabaseConfigured) {
    setError(NOT_CONFIGURED_MESSAGE);
    return false;
  }
  const cleanUser = (username || '').trim();
  const cleanPass = (password || '').trim();

  if (!cleanUser || !cleanPass) {
    setError('Preenche utilizador e palavra-passe.');
    return false;
  }

  setLoading();

  const { data, error } = await findUserByCredentials(cleanUser, cleanPass);

  if (error) {
    setError(friendlyError(error));
    return false;
  }

  if (!data) {
    setError('Credenciais inválidas.');
    return false;
  }

  await authenticate(data);
  return true;
}

export async function register(username, password) {
  if (!isSupabaseConfigured) {
    setError(NOT_CONFIGURED_MESSAGE);
    return false;
  }
  const cleanUser = (username || '').trim();
  const cleanPass = (password || '').trim();

  if (!cleanUser || !cleanPass) {
    setError('Preenche utilizador e palavra-passe.');
    return false;
  }

  setLoading();

  const { data: existing } = await findUserIdByUsername(cleanUser);

  if (existing) {
    setError('Esse nome de utilizador já existe.');
    return false;
  }

  const { data, error } = await insertUser({ username: cleanUser, password: cleanPass });

  if (error) {
    setError(friendlyError(error));
    return false;
  }

  await authenticate(data);
  return true;
}

export function logout() {
  saveSessionUserId(null);
  Dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
}
