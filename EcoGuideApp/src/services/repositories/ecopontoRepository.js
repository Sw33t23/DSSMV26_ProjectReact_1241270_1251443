import { supabase } from '../supabase';

// Acesso à tabela `ecopontos` do Supabase (ecopontos registados na BD;
// os externos vêm de services/nearbyEcopontosService.js).
export function listEcopontos() {
  return supabase.from('ecopontos').select('*').order('name', { ascending: true });
}
