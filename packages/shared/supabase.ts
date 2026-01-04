import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const createSupabaseClient = (
  supabaseUrl: string = process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseAnonKey: string = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
): SupabaseClient => {
  console.log('Initializing Supabase Client with:', { 
    url: supabaseUrl ? 'Set' : 'Missing', 
    key: supabaseAnonKey ? 'Set' : 'Missing' 
  });
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase environment variables in shared config:', {
      url: !!supabaseUrl,
      key: !!supabaseAnonKey,
    });
    throw new Error('Supabase URL and Anon Key are required.');
  }

  return createClient(supabaseUrl, supabaseAnonKey);
};

// Singleton instance for client-side usage where env vars are expected to be global
export const supabase = typeof window !== 'undefined' 
  ? createSupabaseClient() 
  : createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
