import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Only create Supabase client if both keys are present
// This prevents infinite connection attempts on Safari iOS
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : {
      // Fallback mock client
      auth: { signUp: async () => ({ error: new Error('Supabase not configured') }), signInWithPassword: async () => ({ error: new Error('Supabase not configured') }), signOut: async () => ({}) },
      from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: null, error: new Error('Supabase not configured') }) }) }), insert: async () => ({ error: new Error('Supabase not configured') }) }),
    } as any;
