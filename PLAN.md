# Plan

Shared task board for all agent sessions. The `project-manager` agent owns this file; other agents update only the **Status** of their own task when they finish.

Status values: `todo` · `in progress` · `blocked` · `review` · `done`

## Now — Security headers (follow-up to Google sign-in, security finding 4)
Branch: `feature/security-headers` (user creates it before task 1).

| # | Task | Owner | Status | Done when | Depends on |
|---|---|---|---|---|---|
| 0 | Google sign-in cleanup: remove the dev redirect entry for the merged branch; confirm the Google consent screen shows "In production" | user | todo | Dev allow-list = localhost entries only; Audience = In production | — |
| 1 | Add `front-end/vercel.json` with CSP + security headers | senior-engineer | review | Headers served by `vercel dev`; sign-in, avatar, `/api/*` still work; lint + build pass | — |
| 2 | Security review of the headers | security | done | No high/medium findings open | 1 |
| 3 | Test on the branch preview | qa | done | Sign in/out, avatar, visit ping, no CSP violations in console | 2 |
| 4 | User commits, pushes, checks preview, merges; devops checks production headers | user → devops | done | Production responses carry the headers; sign-in still works | 3 |

### Briefs

**Task 1**
```
Agent: senior-engineer
Task: Add security headers / CSP to vinnyporkchop.com via front-end/vercel.json on branch feature/security-headers.
Context: Security finding 4 from the Google sign-in review: the session lives in localStorage, so any future XSS = account takeover. Add Content-Security-Policy (default-src 'self'; script-src 'self'; connect-src 'self' + both Supabase project URLs — previews use dev nlmiirsmeqkeiihhnyks, production uses main mwruzjjupolqdpcdyoef; img-src 'self' https: (Google avatars on lh3.googleusercontent.com); style-src as tight as the Vite build allows; frame-ancestors 'none'; base-uri 'self'; form-action 'self'), plus X-Content-Type-Options: nosniff and Referrer-Policy: strict-origin-when-cross-origin. Sign-in is a top-level redirect to Supabase/Google, so it isn't a connect-src. Check whether the built index.html or any code has inline scripts/styles that a strict CSP would break. Vercel preview toolbar (vercel.live) may need allowing on previews only, or note it as accepted noise.
Done when: `vercel dev` serves the headers; sign-in, sign-out, avatar, and POST /api/visit work with zero CSP violations in the console; lint + build pass.
Report back: the final header values and why each source is allowed, what wasn't verified, commit message. Update task 1 Status in PLAN.md.
```

**Task 1 report (senior-engineer, 2026-11-30)**

Files: `front-end/vercel.json` (new), `README.md` (`vercel dev` row).

Headers, applied to every path (`/(.*)`, which includes `/api/*`):
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https:; connect-src 'self' https://nlmiirsmeqkeiihhnyks.supabase.co https://mwruzjjupolqdpcdyoef.supabase.co; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
  - `script-src 'self'`: the built `index.html` has no inline scripts (one external module script), and nothing uses `eval`. No `'unsafe-inline'` or `'unsafe-eval'`.
  - `style-src 'self'`: the build emits a single CSS file. Wordmark's `style={{ '--i': i }}` and its pointer glow are set through the CSSOM (`style.setProperty`), which CSP doesn't block. No `'unsafe-inline'`.
  - `img-src 'self' https:`: favicon plus the Google avatar (`lh3.googleusercontent.com`). `https:` rather than one host because the avatar URL comes from provider metadata. `UserBadge` already rejects non-https URLs.
  - `connect-src`: `/api/*` (same origin) plus the two Supabase projects. supabase-js calls `/auth/v1/token` (PKCE code exchange) and `/auth/v1/logout`. Previews and local use dev; production uses main. One shared policy, so each environment also permits the other project. Both are this site's own projects, so that's harmless. No `wss:` because realtime isn't used.
  - Sign-in itself is a top-level navigation to Supabase/Google, which no fetch directive governs.
  - `object-src 'none'`: added beyond the brief; it's standard hardening, and the site has no plugins.
  - `frame-ancestors 'none'`: no clickjacking. `base-uri 'self'`. `form-action 'self'`: the site has no forms.
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin` (the avatar `<img>` also keeps its own `no-referrer`)

Local dev change: the strict policy breaks Vite's dev server, which injects an inline React-refresh script and `<style>` tags. `vercel dev` applies `vercel.json` headers to it. I tried host-scoped rules (`has`/`missing` on `localhost`), but `vercel dev` ignores those conditions, so I dropped them. Instead, `devCommand` is now `vite build && vite preview`. Local `vercel dev` serves a production build under exactly the production policy (restart it to see code changes). `npm run dev` is unchanged for hot reload, and it sends no CSP. `devCommand` only affects `vercel dev`, never deployments.

Vercel toolbar (`vercel.live`): not allowed. Loosening `script-src`/`style-src`/`frame-src` for it would weaken the policy on every environment, because `vercel.json` can't vary headers by environment. The toolbar only loads for signed-in Vercel team members on previews, never for visitors. On previews it will show as blocked-script CSP errors. **QA (task 3): treat `vercel.live` violations as accepted noise**, or the user can turn the toolbar off for Preview in Vercel Project Settings → General → Vercel Toolbar.

Verified (`vercel dev` on localhost:3000, dev Supabase, in the built-in browser):
- Headers present on `/`, `/api/health`, and `POST /api/visit`.
- Sign in with Google: token exchange 200, signed in.
- Avatar from `lh3.googleusercontent.com` loads.
- Sign out: logout 204.
- `POST /api/visit` returns 204.
- `/api/health` healthy.
- Zero CSP violations or console errors.
- `npm run lint` and `npm run build` pass. Dev server stopped.

Not verified:
- Branch preview and production. In particular, I haven't checked that Vercel's deployment pipeline doesn't add anything the CSP blocks, apart from the toolbar.
- The Google consent screen for a first-time user. Only an already-consented account was tested (the browser pane had a Google session). The consent screen is on Google's origin, so this CSP doesn't apply to it.
- Phone widths. Nothing visual changed.
- Local builds under `vercel dev` use development React (`vercel dev` sets `NODE_ENV=development`). Real deployments don't. This doesn't affect the CSP.

Commit message:
```
Add CSP and security headers via vercel.json (security finding 4)

Strict Content-Security-Policy on every route: scripts, styles and
connections limited to self plus the dev and main Supabase projects,
https images for Google avatars, no framing, base-uri/form-action self,
object-src none. Also X-Content-Type-Options: nosniff and
Referrer-Policy: strict-origin-when-cross-origin.

vercel dev applies these headers locally, and Vite's dev server needs
inline scripts/styles, so devCommand now serves a production build
(vite build && vite preview) under the same policy. npm run dev is
unchanged for hot reload.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

**Task 2**
```
Agent: security
Task: Review front-end/vercel.json security headers on branch feature/security-headers.
Context: PLAN.md task 1 report. Check the CSP is as tight as the app allows (no 'unsafe-inline'/'unsafe-eval' in script-src, no wildcard connect-src beyond the two Supabase projects), frame-ancestors, nosniff, referrer policy, and that headers apply to every route including /api/*.
Done when: findings reported by severity with file:line; say whether QA can proceed.
Report back: findings. Update task 2 Status in PLAN.md.
```

**Task 2 report (security, 2026-11-30)**: **passed; QA (task 3) can proceed.** No high or medium findings. Reviewed `69c46ad`.

Low / optional, none blocking:
1. **Low: `img-src 'self' https:` is wider than the app needs** (`front-end/vercel.json:10`). Google is the only sign-in provider, and its avatars come from `*.googleusercontent.com`. `https:` also lets an injected `<img>` send a request to any host. The avatar URL comes from session `user_metadata`, which the user can edit, but only they see it. **Recommend** `img-src 'self' https://*.googleusercontent.com`. A blocked image fires `onError`, so `UserBadge` falls back to the initial letter. Keep `https:` only if another provider is planned.
2. **Nit: no `Permissions-Policy` or `X-Frame-Options`.** `frame-ancestors 'none'` already covers framing in every current browser. If you want them: `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` and `X-Frame-Options: DENY`.
3. **Nit: no CSP violation reporting.** Violations on production stay invisible. That's fine for now; revisit if the site grows third-party pieces.
4. **For later:** `connect-src` has no `wss:`. That's correct today: realtime code ships in the auth chunk but never opens a socket. Any future realtime feature must add `wss://<project>.supabase.co`.

Judgements asked for:
- **`devCommand`** (`vercel.json:3`): no security concern. It affects only `vercel dev`, never deployments. `vite preview` binds to localhost only, since `--host` isn't passed. The build uses Development env, which bundles only the public `VITE_` vars. `dist/` is gitignored. It costs hot reload under `vercel dev` (`npm run dev` still has it), but it's the right call: local tests now run under the exact production policy.
- **Not allowing `vercel.live`**: agreed. The toolbar loads only for signed-in team members on previews, never for visitors, and `vercel.json` can't vary headers by environment. Loosening `script-src`/`frame-src` everywhere to allow it would be a bad trade. QA treats `vercel.live` violations as noise, or the user turns the toolbar off for Preview.

Checked clean:
- **Fetch directives and the CSP:** `script-src 'self'` with no `unsafe-inline`/`unsafe-eval`. `style-src 'self'`. `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. Everything else falls back to `default-src 'self'`. `connect-src` lists only the two own Supabase projects, which is fine across environments.
- **Built `dist/index.html` and production HTML:** the build has one external module script, one stylesheet, and no inline script, style, or event handler. The served production HTML has 0 inline scripts, so Vercel injects nothing.
- **Bundle and source:** no `eval` or `new Function` in the bundle; no `innerHTML`, `dangerouslySetInnerHTML`, `document.write` or `cssText` in `src/`.
- **Headers on every route:** `/(.*)` covers `/` and `/api/*`. senior-engineer verified it locally; devops confirms on production in task 4.
- `nosniff` and `strict-origin-when-cross-origin` are set.
- **HSTS:** already sent by Vercel on production (`max-age=63072000`), so it's not needed in `vercel.json`.
- **Dependencies:** `npm audit --omit=dev` finds 0. The full audit shows a moderate `minimatch` ReDoS through `eslint`, a dev-only package that never ships.
- **For task 4 (devops):** production's canonical host is `https://www.vinnyporkchop.com`. The apex and `http://` both 308-redirect to it, so check the headers on `www`, both `/` and `/api/health`.

**Task 3**
```
Agent: qa
Task: Test the security-headers branch on its Vercel preview URL.
Context: PLAN.md tasks 1–2. Add the preview's exact URL to the dev Supabase redirect allow-list first (ask the user to do it), then: response headers present on / and /api/health; sign in/out works; avatar loads; /api/visit succeeds; zero CSP violations in the console; desktop + 375px look unchanged.
Done when: every case passes or fails with steps to reproduce.
Report back: pass/fail per case. Update task 3 Status in PLAN.md.
```

**Task 3 report (qa, 2026-11-30)**: **passed; task 4 can proceed.** No bugs found. Tested on `https://vinnyporkchop-com-git-feature-security-headers-porkchop1.vercel.app`, whose deployment (13:23:16) was built from `e267681`.
- **Headers:** `/`, `/api/health`, and the JS assets all carry the exact CSP from the task 1 report, plus `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. Vercel adds HSTS by itself. The served page has 0 inline scripts and 0 `<style>` tags.
- **`/api/health`:** `ok: true`, `environment: preview`, dev project.
- **`/api/visit`:** returns 204, and the row landed in dev `visits`.
- **Sign in:** the redirect lands back on the preview with a clean URL. The avatar loads from `lh3.googleusercontent.com`. Dev `profiles.last_sign_in_at` updated, so the PKCE token exchange (`connect-src`) wasn't blocked.
- **Refresh:** stays signed in.
- **Sign out:** the button comes back and every `sb-*` key is cleared. The session from this test is gone on dev, so the `/auth/v1/logout` call went through. A `securitypolicyviolation` listener caught 0 events during sign-out.
- **CSP violations:** only `https://vercel.live/_next-live/feedback/feedback.js` (the Vercel toolbar, `script-src`) is blocked, on each load. That's accepted noise per tasks 1–2. Nothing from the app is blocked.
- **Layout:** desktop and 375px look unchanged, with no horizontal scroll. The wordmark animation still plays under `style-src 'self'`.
- **Not tested:** production headers (task 4, devops, on `www`), and a first-time Google consent screen. The consent screen is on Google's origin, so this CSP doesn't apply to it.
- **For the user (task 0 / cleanup):** the dev allow-list now also has the `...git-feature-security-headers...` entry. Remove it after this branch merges.

**Task 4 report (devops, 2026-11-30)**: **done; security headers are live on production.**
- **Merge:** vegallag-compsci/vinnyporkchop.com#2 merged at 18:29 as `f1e6048`. Every branch commit is on `main`, and local `main` = `origin/main`. The Vercel production deploy is Ready.
- **Headers on `https://www.vinnyporkchop.com`**, checked on `/`, `/api/health` and the JS asset:
  - The CSP is byte-for-byte the value in `front-end/vercel.json`.
  - `X-Content-Type-Options: nosniff`.
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - Vercel's HSTS, `max-age=63072000`.
- **Served HTML:** 0 inline scripts, 0 `<style>` tags, 0 inline handlers.
- **`/api/health`:** `ok: true`, main project, `visits` locked.
- **Redirects:** `https://vinnyporkchop.com`, `http://vinnyporkchop.com` and `http://www.vinnyporkchop.com` all 308 to `https://www.vinnyporkchop.com`.
- **Live page (built-in browser):** only same-origin JS and CSS loaded, plus `/api/visit` and the lazy `auth` chunk. No console errors, and no CSP violations.
- **Sign-in on production (user, own browser):** sign in → avatar + "Welcome, {name}.", refresh stays signed in, sign out brings the button back. All worked.
- **Left for the user (task 0):**
  - Remove both `...git-feature-google-login...` and `...git-feature-security-headers...` from the dev Redirect URLs.
  - Confirm Google Audience = In production.
  - Optionally delete `feature/security-headers` (still on GitHub).

## Next
- **Optional polish (front-end-engineer):** raise the Sign out button's touch target to 44px on touch devices (QA nit; it already passes WCAG AA).
- Accepted, no action: `profiles.created_at` differs from `auth.users.created_at` by ~9 ms on new accounts; leftover `sb-*-code-verifier` keys (cleared on sign out).

## Done
- Minimal wordmark landing page
- Supabase + Vercel environments (main/dev), `/api/health`, visit logging
- Vercel CLI, read-only Supabase MCP, README, project agents
- **Google sign-in** (2026-11-30), live on production. Supabase Auth with Google only (Email off), PKCE, exact-match redirect allow-lists, a `profiles` table filled by triggers with cleaned metadata, and a header that shows the Google button or avatar + "Welcome, {name}." Merged in vegallag-compsci/vinnyporkchop.com#1 (`a84c94e`). The full task reports are in git history (`01e8357`).
