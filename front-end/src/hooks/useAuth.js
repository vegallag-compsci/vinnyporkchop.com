import { createContext, createElement, useContext, useEffect, useMemo, useState } from 'react'

const loadAuth = () => import('../lib/auth.js')

const AuthContext = createContext(null)

function toUser(session) {
  const u = session?.user
  if (!u) return null
  const meta = u.user_metadata ?? {}
  return {
    name: meta.full_name || meta.name || u.email?.split('@')[0] || 'there',
    avatarUrl: meta.avatar_url || meta.picture || null,
  }
}

// One session subscription for the whole app. Wrap the app in this once (main.jsx).
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null })

  useEffect(() => {
    let unsubscribe = () => {}
    let cancelled = false

    loadAuth()
      .then(({ onSessionChange }) => {
        if (cancelled) return
        unsubscribe = onSessionChange((session) => {
          const user = toUser(session)
          setState({ status: user ? 'signed-in' : 'signed-out', user })
        })
      })
      .catch(() => {
        // If the auth chunk fails to load, show the signed-out state rather than nothing forever.
        if (!cancelled) setState({ status: 'signed-out', user: null })
      })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      signIn: () => loadAuth().then((m) => m.signInWithGoogle()),
      signOut: () => loadAuth().then((m) => m.signOut()),
    }),
    [state],
  )

  return createElement(AuthContext, { value }, children)
}

// → { status: 'loading' | 'signed-in' | 'signed-out', user: { name, avatarUrl } | null, signIn(), signOut() }
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
