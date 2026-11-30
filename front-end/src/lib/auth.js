import { supabase } from './supabase.js'

// The only module that calls supabase.auth.*. useAuth loads it with a dynamic import,
// so supabase-js lands in its own chunk and never delays the wordmark's first paint.

export function signInWithGoogle() {
  if (!supabase) return Promise.reject(new Error('Supabase is not configured'))
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    // Come back to whichever origin started the sign-in (localhost, a preview, or production).
    // Supabase only honours it if it's on the project's redirect allow-list.
    options: { redirectTo: window.location.origin },
  })
}

export function signOut() {
  if (!supabase) return Promise.resolve()
  return supabase.auth.signOut()
}

// Calls back with the current session right away (INITIAL_SESSION), then on every change.
// Returns an unsubscribe function.
export function onSessionChange(callback) {
  if (!supabase) {
    callback(null)
    return () => {}
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}
