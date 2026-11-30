# Plan

Shared task board for all agent sessions. The `project-manager` agent owns this file; other agents update only the **Status** of their own task when they finish.

Status values: `todo` · `in progress` · `blocked` · `review` · `done`

## Now — Security headers (follow-up to Google sign-in, security finding 4)
Branch: `feature/security-headers` (user creates it before task 1).

| # | Task | Owner | Status | Done when | Depends on |
|---|---|---|---|---|---|
| 0 | Google sign-in cleanup: remove the dev redirect entry for the merged branch; confirm the Google consent screen shows "In production" | user | todo | Dev allow-list = localhost entries only; Audience = In production | — |
| 1 | Add `front-end/vercel.json` with CSP + security headers | senior-engineer | todo | Headers served by `vercel dev`; sign-in, avatar, `/api/*` still work; lint + build pass | — |
| 2 | Security review of the headers | security | todo | No high/medium findings open | 1 |
| 3 | Test on the branch preview | qa | todo | Sign in/out, avatar, visit ping, no CSP violations in console | 2 |
| 4 | User commits, pushes, checks preview, merges; devops checks production headers | user → devops | todo | Production responses carry the headers; sign-in still works | 3 |

### Briefs

**Task 1**
```
Agent: senior-engineer
Task: Add security headers / CSP to vinnyporkchop.com via front-end/vercel.json on branch feature/security-headers.
Context: Security finding 4 from the Google sign-in review: the session lives in localStorage, so any future XSS = account takeover. Add Content-Security-Policy (default-src 'self'; script-src 'self'; connect-src 'self' + both Supabase project URLs — previews use dev nlmiirsmeqkeiihhnyks, production uses main mwruzjjupolqdpcdyoef; img-src 'self' https: (Google avatars on lh3.googleusercontent.com); style-src as tight as the Vite build allows; frame-ancestors 'none'; base-uri 'self'; form-action 'self'), plus X-Content-Type-Options: nosniff and Referrer-Policy: strict-origin-when-cross-origin. Sign-in is a top-level redirect to Supabase/Google, so it isn't a connect-src. Check whether the built index.html or any code has inline scripts/styles that a strict CSP would break. Vercel preview toolbar (vercel.live) may need allowing on previews only, or note it as accepted noise.
Done when: `vercel dev` serves the headers; sign-in, sign-out, avatar, and POST /api/visit work with zero CSP violations in the console; lint + build pass.
Report back: the final header values and why each source is allowed, what wasn't verified, commit message. Update task 1 Status in PLAN.md.
```

**Task 2**
```
Agent: security
Task: Review front-end/vercel.json security headers on branch feature/security-headers.
Context: PLAN.md task 1 report. Check the CSP is as tight as the app allows (no 'unsafe-inline'/'unsafe-eval' in script-src, no wildcard connect-src beyond the two Supabase projects), frame-ancestors, nosniff, referrer policy, and that headers apply to every route including /api/*.
Done when: findings reported by severity with file:line; say whether QA can proceed.
Report back: findings. Update task 2 Status in PLAN.md.
```

**Task 3**
```
Agent: qa
Task: Test the security-headers branch on its Vercel preview URL.
Context: PLAN.md tasks 1–2. Add the preview's exact URL to the dev Supabase redirect allow-list first (ask the user to do it), then: response headers present on / and /api/health; sign in/out works; avatar loads; /api/visit succeeds; zero CSP violations in the console; desktop + 375px look unchanged.
Done when: every case passes or fails with steps to reproduce.
Report back: pass/fail per case. Update task 3 Status in PLAN.md.
```

## Next
- **Optional polish (front-end-engineer):** raise the Sign out button's touch target to 44px on touch devices (QA nit; it already passes WCAG AA).
- Accepted, no action: `profiles.created_at` differs from `auth.users.created_at` by ~9 ms on new accounts; leftover `sb-*-code-verifier` keys (cleared on sign out).

## Done
- Minimal wordmark landing page
- Supabase + Vercel environments (main/dev), `/api/health`, visit logging
- Vercel CLI, read-only Supabase MCP, README, project agents
- **Google sign-in** (2026-11-30), live on production. Supabase Auth with Google only (Email off), PKCE, exact-match redirect allow-lists, a `profiles` table filled by triggers with cleaned metadata, and a header that shows the Google button or avatar + "Welcome, {name}." Merged in vegallag-compsci/vinnyporkchop.com#1 (`a84c94e`). The full task reports are in git history (`01e8357`).
