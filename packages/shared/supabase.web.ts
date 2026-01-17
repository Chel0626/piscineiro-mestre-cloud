import { createClient, SupabaseClient } from '@supabase/supabase-js';

const NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const createSupabaseClient = (
  supabaseUrl: string = NEXT_PUBLIC_SUPABASE_URL!,
  supabaseAnonKey: string = NEXT_PUBLIC_SUPABASE_ANON_KEY!
): SupabaseClient => {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase URL and Anon Key are required.');
  }
  return createClient(supabaseUrl, supabaseAnonKey);
};

export const supabase = createSupabaseClient();

// Trata falhas de refresh de token para evitar erros repetidos no console
try {
  // onAuthStateChange retorna um objeto com subscription em v2
  // Eventos importantes: 'SIGNED_OUT', 'TOKEN_REFRESHED', 'TOKEN_REFRESH_FAILED'
  supabase.auth.onAuthStateChange((event, _session) => {
    if (String(event) === 'TOKEN_REFRESH_FAILED') {
      // Força sign out para limpar tokens inválidos
      console.warn('Supabase: token refresh falhou — realizando signOut automatizado.');
      supabase.auth.signOut().catch(() => {});
      try {
        // Tenta limpar localStorage usado pelo auth (nome pode variar entre versões)
        localStorage.removeItem('supabase.auth.token');
        localStorage.removeItem('@supabase/auth.token');
      } catch (e) {
        // noop
      }
    }
  });
} catch (e) {
  // ambiente sem localStorage / listeners (ex.: SSR) — apenas ignore
}
