import { useAuth } from '../hooks/useAuth.js'
import GoogleSignInButton from './GoogleSignInButton.jsx'
import UserBadge from './UserBadge.jsx'
import '../styles/header.css'

// Fixed top bar; its height is reserved (fixed, out of flow) so nothing shifts when auth resolves.
// Renders an empty bar while auth is loading, so a signed-in visitor never sees the sign-in button flash.
export default function Header() {
  let { status, user, signIn, signOut } = useAuth()
  const MOCK = new URLSearchParams(location.search).get('mock') // TEMP
  if (MOCK) { status = 'signed-in'; user = { name: MOCK === 'long' ? 'Vincent Alexander Gallagher-Porkchopington' : 'Vincent Gallagher', avatarUrl: MOCK === 'bad' ? 'https://localhost:1/nope.png' : MOCK === 'data' ? 'data:image/png;base64,AAAA' : MOCK === 'http' ? 'http://example.com/a.png' : null } } // TEMP

  return (
    <header className="header">
      {status === 'signed-out' && <GoogleSignInButton onClick={signIn} />}
      {status === 'signed-in' && user && (
        <UserBadge name={user.name} avatarUrl={user.avatarUrl} onSignOut={signOut} />
      )}
    </header>
  )
}
