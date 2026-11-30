import { createClient } from '@supabase/supabase-js'

// Browser-side Supabase client. Uses only the public URL + publishable key,
// so every table it touches must have Row Level Security policies.
// Only lib/auth.js imports this, and only through a dynamic import, so it stays out of the main chunk.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = url && key ? createClient(url, key) : null
