import { supabase } from '../supabase';

// Acesso à tabela `recycle_records` do Supabase: o CRUD dos registos
// de reciclagem. O select inclui o nome do ecoponto associado.
const RECORD_SELECT = '*, ecopontos(name)';

export function listRecordsByUser(userId) {
  return supabase
    .from('recycle_records')
    .select(RECORD_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
}

export function insertRecord(payload) {
  return supabase.from('recycle_records').insert([payload]).select(RECORD_SELECT).single();
}

export function updateRecord(recordId, fields) {
  return supabase
    .from('recycle_records')
    .update(fields)
    .eq('id', recordId)
    .select(RECORD_SELECT)
    .single();
}

export function deleteRecord(recordId) {
  return supabase.from('recycle_records').delete().eq('id', recordId);
}
