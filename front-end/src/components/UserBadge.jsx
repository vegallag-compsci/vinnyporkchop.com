import { useState } from 'react'
import '../styles/user-badge.css'

// Security (PLAN.md task 3, fix 3): avatarUrl comes from user-editable metadata.
// Only an https:// URL may become an <img src>; anything else gets the initial-letter fallback.
const safeAvatar = (url) => (typeof url === 'string' && url.startsWith('https://') ? url : null)

export default function UserBadge({ name, avatarUrl, onSignOut }) {
  const src = safeAvatar(avatarUrl)
  // Remember which URL failed, so a new URL gets a fresh try without an effect.
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = src && src !== failedSrc
  const initial = ([...(name || '').trim()][0] || '?').toUpperCase()

  return (
    <div className="user-badge">
      {showImage ? (
        <img
          className="user-badge__avatar"
          src={src}
          alt=""
          width="32"
          height="32"
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="user-badge__avatar user-badge__initial" aria-hidden="true">
          {initial}
        </span>
      )}
      <p className="user-badge__welcome">Welcome, {name}.</p>
      <button type="button" className="user-badge__signout" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  )
}
