// Persistência da sessão: guarda apenas o id do utilizador, para a app
// reabrir já autenticada. O localStorage é fornecido pelo
// expo-sqlite/localStorage/install (importado em services/supabase.js).
const SESSION_USER_ID_KEY = 'ecoguide_session_user_id';

export function saveSessionUserId(userId) {
  try {
    if (userId !== null && userId !== undefined) {
      localStorage.setItem(SESSION_USER_ID_KEY, String(userId));
    } else {
      localStorage.removeItem(SESSION_USER_ID_KEY);
    }
  } catch (_) {
    // Ignora caso o storage não esteja disponível
  }
}

export function readSessionUserId() {
  try {
    return localStorage.getItem(SESSION_USER_ID_KEY);
  } catch (_) {
    return null;
  }
}
