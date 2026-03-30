import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

// MOCK_MODE: true when Supabase is not yet configured
export const MOCK_MODE = !supabaseUrl || !supabaseAnonKey || supabaseUrl === 'your_supabase_project_url'

// Use placeholder values so the client can be imported without throwing.
// All actual calls are gated by MOCK_MODE checks in each file.
export const supabase = createClient(
  MOCK_MODE ? 'https://placeholder.supabase.co' : supabaseUrl,
  MOCK_MODE ? 'placeholder-anon-key' : supabaseAnonKey,
)
