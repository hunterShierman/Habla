import { createClient } from '@supabase/supabase-js'
import { GUEST_MODE } from '@/lib/guest'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

// MOCK_MODE: true when Supabase is not yet configured
export const MOCK_MODE = GUEST_MODE || !supabaseUrl || !supabasePublishableKey || supabaseUrl === 'your_supabase_project_url'

// Use placeholder values so the client can be imported without throwing.
// All actual calls are gated by MOCK_MODE checks in each file.
export const supabase = createClient(
  MOCK_MODE ? 'https://placeholder.supabase.co' : supabaseUrl,
  MOCK_MODE ? 'placeholder-publishable-key' : supabasePublishableKey,
)
