import { supabase } from '../supabase';

// Acesso à tabela `users` do Supabase. Os repositórios são a única
// camada que fala com a base de dados: devolvem { data, error } tal
// como o Supabase, e quem decide o que despachar são os action creators.

export function findUserById(userId) {
  return supabase.from('users').select('*').eq('id', userId).maybeSingle();
}

export function findUserByCredentials(username, password) {
  return supabase
    .from('users')
    .select('*')
    .eq('username', username)
    .eq('password', password)
    .maybeSingle();
}

export function findUserIdByUsername(username) {
  return supabase.from('users').select('id').eq('username', username).maybeSingle();
}

export function insertUser({ username, password }) {
  return supabase
    .from('users')
    .insert([{ username, password, total_points: 0 }])
    .select()
    .single();
}

export function updateUserTotalPoints(userId, totalPoints) {
  return supabase.from('users').update({ total_points: totalPoints }).eq('id', userId);
}

export function listUsersByPoints() {
  return supabase
    .from('users')
    .select('id, username, total_points')
    .order('total_points', { ascending: false });
}
