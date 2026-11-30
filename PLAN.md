# Plan

Shared task board for all agent sessions. The `project-manager` agent owns this file; other agents update only the **Status** of their own task when they finish.

Status values: `todo` · `in progress` · `blocked` · `review` · `done`

## Now
| # | Task | Owner | Status | Done when | Depends on |
|---|---|---|---|---|---|
| 0 | Cleanup in dashboards: remove `...git-feature-google-login...` and `...git-feature-security-headers...` from dev Supabase → Auth → Redirect URLs; confirm Google Auth Platform → Audience = "In production"; delete local branch `feature/security-headers` | user | todo | Dev allow-list = localhost entries only; Audience = In production; `git branch` shows only `main` | — |

## Next
Optional, in rough priority order. None is blocking.
- **Tighten `img-src`** (senior-engineer → security → qa): `img-src 'self' https://*.googleusercontent.com` in `front-end/vercel.json` instead of `https:`. Security low finding; keep `https:` only if another sign-in provider is planned.
- **Extra headers** (senior-engineer): `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` and `X-Frame-Options: DENY`. Security nit; `frame-ancestors 'none'` already covers framing. Can ride along with the `img-src` change.
- **Sign out touch target** (front-end-engineer): 44px on touch devices. QA nit; it already passes WCAG AA.
- Remember for later: any realtime feature must add `wss://<project>.supabase.co` to `connect-src`; each branch that needs sign-in on its preview needs its own exact dev redirect entry (README → Supabase).
- Accepted, no action: `profiles.created_at` differs from `auth.users.created_at` by ~9 ms on new accounts; leftover `sb-*-code-verifier` keys (cleared on sign out); `vercel.live` toolbar CSP errors on previews (team members only); dev-only `minimatch` advisory via eslint.

## Done
- Minimal wordmark landing page
- Supabase + Vercel environments (main/dev), `/api/health`, visit logging
- Vercel CLI, read-only Supabase MCP, README, project agents
- **Google sign-in** (2026-11-30), live on production. Supabase Auth with Google only (Email off), PKCE, exact-match redirect allow-lists, a `profiles` table filled by triggers with cleaned metadata, and a header that shows the Google button or avatar + "Welcome, {name}." Merged in vegallag-compsci/vinnyporkchop.com#1 (`a84c94e`). The full task reports are in git history (`01e8357`).
- **Security headers** (2026-11-30), live on production. Strict CSP (no `unsafe-inline`/`unsafe-eval`; connections only to self + the two Supabase projects), `nosniff`, `Referrer-Policy`, plus Vercel's HSTS, on every route including `/api/*`. `vercel dev` now serves a production build under the same policy. Merged in vegallag-compsci/vinnyporkchop.com#2 (`f1e6048`). Security passed it (lows queued in Next), QA passed the preview, and devops and project-manager both re-checked production. The full task reports are in git history (`200d436`).
