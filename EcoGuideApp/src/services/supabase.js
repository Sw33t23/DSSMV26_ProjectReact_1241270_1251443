// Cliente Supabase único da aplicação. As queries vivem nos
// repositórios (src/services/repositories/), não nas screens.
import 'react-native-url-polyfill/auto';
import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Sem .env, createClient('', '') lançava "supabaseUrl is required" e
// a app crashava antes de mostrar qualquer ecrã. Com valores
// placeholder a app arranca e os action creators de autenticação
// mostram o erro de configuração (ver isSupabaseConfigured).
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
