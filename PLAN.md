# Plan

Shared task board for all agent sessions. The `project-manager` agent owns this file; other agents update only the **Status** of their own task when they finish.

Status values: `todo` · `in progress` · `blocked` · `review` · `done`

## Now — Google sign-in
Branch for all of it: `feature/google-login` (user creates it before task 2).

| # | Task | Owner | Status | Done when | Depends on |
|---|---|---|---|---|---|
| 1 | Set up Google OAuth + enable Google provider on **dev** Supabase | devops (user clicks in dashboards) | done | Google provider on in dev; redirect allow-list covers localhost + Vercel previews | — |
| 2 | Auth data layer: `profiles` migration, `lib/auth.js`, `AuthProvider` + `useAuth` | senior-engineer | review | Hook contract below works against dev; lint + build pass | 1 (for live test) |
| 3 | Security review of task 2 | security | done | No high/medium findings open | 2 |
| 4 | Apply `profiles` migration to **dev** | devops | done | `npx supabase db push --remote` done; trigger creates a row on first sign-in | 3 |
| 5 | Header UI: Google button / avatar + "Welcome, {name}." + sign out | front-end-engineer | done | Header renders both states from `useAuth()` only; lint + build pass | 2 |
| 6 | Test locally and on the branch preview | qa | done | Sign in, refresh (stays signed in), sign out, new account, phone width all pass | 4, 5 |
| 7 | User commits, pushes branch, checks preview, merges to `main` | user | done | Merged | 6 |
| 8 | Production: Google provider + redirect URLs on **main** Supabase, push migration to main | devops | done | Sign-in works on vinnyporkchop.com; `/api/health` ok | 7 + user go-ahead |

### Decisions
- **Supabase Auth, Google provider, from the browser.** `supabase.auth.signInWithOAuth({ provider: 'google' })` with the publishable key; no `api/` function and no new secrets in Vercel. The Google client secret lives only in the Supabase dashboard.
- **Sign-in = create account.** The first Google sign-in creates the Supabase user, so one "Continue with Google" button handles both.
- **"Logins save"** works in two ways: supabase-js keeps the session in localStorage, so a refresh keeps you signed in, and every account is stored in Supabase (`auth.users` plus a `public.profiles` row).
- **`public.profiles`** (`id` → `auth.users.id`, `full_name`, `avatar_url`, `created_at`, `last_sign_in_at`). A `security definer` trigger on `auth.users` fills it on sign-up and keeps it updated on later sign-ins. RLS is on, and `authenticated` can only select its own row. Revoke everything from `anon`. Later features (comments, etc.) reference it.
- **One source of truth, no duplicate functions:**
  - `src/lib/supabase.js` is the only Supabase client (already exists).
  - `src/lib/auth.js` holds `signInWithGoogle()` and `signOut()`, the only places that call `supabase.auth.*` actions.
  - `src/hooks/useAuth.js` holds `AuthProvider` (one `getSession` + one `onAuthStateChange` subscription for the whole app) and `useAuth()`.
  - Components only ever call `useAuth()`. No component imports `supabase` directly.
- **Hook contract** (senior-engineer defines, front-end-engineer consumes):
  `useAuth() → { status: 'loading' | 'signed-in' | 'signed-out', user: { name, avatarUrl } | null, signIn(), signOut() }`
- **UI:** a new `Header` component at the top of the page with two children, `GoogleSignInButton` (signed out) and `UserBadge` (avatar + "Welcome, {name}." + Sign out). It shows nothing while `loading`, so the signed-out button never flashes for a signed-in user. Reserve its height so the wordmark doesn't shift.
- **Weight:** importing supabase-js puts it in the bundle for the first time. senior-engineer measures gzip before and after, and loads the client lazily if it slows the wordmark's first paint.

### Briefs (paste into each agent's session)

**Task 1**
```
Agent: devops
Task: Enable Google sign-in on the DEV Supabase project (nlmiirsmeqkeiihhnyks) and walk me through the Google Cloud side step by step.
Context: Supabase Auth with Google provider, called from the browser (signInWithOAuth). I click in the dashboards; you tell me exactly what to click and enter. Needed: Google Cloud OAuth consent screen + Web OAuth client with redirect URI https://nlmiirsmeqkeiihhnyks.supabase.co/auth/v1/callback (add the main project's callback too so we reuse one client later); Google provider enabled in dev with that client ID/secret; Auth URL config: Site URL + redirect allow-list for http://localhost:5173, http://localhost:3000, and the Vercel preview wildcard for this project. Client secret goes only into the Supabase dashboard — never in the repo, .env, or Vercel. Main project is NOT touched in this task. See PLAN.md task 1.
Done when: Google provider shows enabled in dev; allow-list covers local + previews; consent screen state (testing vs published, test users) is noted.
Report back: what was configured, the exact redirect URLs allowed, anything left for production (task 8). Update task 1 Status in PLAN.md.
```

**Task 2**
```
Agent: senior-engineer
Task: Build the auth data layer for Google sign-in on branch feature/google-login.
Context: Read PLAN.md "Now — Google sign-in" → Decisions. Build: (a) migration creating public.profiles + security-definer trigger on auth.users (insert and sign-in update), RLS on, authenticated selects own row only, revoke all from anon; (b) src/lib/auth.js with signInWithGoogle() (redirectTo = window.location.origin) and signOut(); (c) src/hooks/useAuth.js with AuthProvider (single getSession + onAuthStateChange) and useAuth() matching the contract in PLAN.md exactly; wrap <App/> in AuthProvider. user.name/avatarUrl come from user_metadata (full_name/name, avatar_url/picture). No UI beyond a temporary test if needed — front-end-engineer builds the header. Measure bundle gzip before/after importing supabase-js; lazy-load the client if it is significant. Google provider is enabled on dev (task 1). Do not push the migration; devops does that after security review.
Done when: signing in/out works locally against dev using the hook; lint + build pass; migration file written but not applied.
Report back: files changed, the final hook contract, bundle size before→after, what wasn't verified, commit message. Update task 2 Status in PLAN.md.
```

**Task 2 report (senior-engineer, 2026-11-30)**
- Files: `supabase/migrations/20261130120000_create_profiles.sql` (written, NOT applied), `src/lib/auth.js`, `src/hooks/useAuth.js`, `src/main.jsx` (wraps `<App/>` in `AuthProvider`), comment in `src/lib/supabase.js`; repo-root `.claude/launch.json` (Vite preview config for agents).
- Hook contract is exactly as above. `useAuth()` throws if used outside `AuthProvider`.
- Changes from the Decisions: one `onAuthStateChange` subscription in place of `getSession` + subscribe, because it emits `INITIAL_SESSION` first; that call lives in `lib/auth.js` (`onSessionChange`) so every `supabase.auth` call is in one file. `useAuth.js` loads `lib/auth.js` with a dynamic import.
- Bundle (gzip): main JS 68.95 → 69.84 kB; supabase-js lands in a lazy `auth` chunk (56.45 kB) that loads after first paint.
- Verified locally against dev: signed-out → Google → back to localhost signed in with name + avatar; refresh stays signed in; sign out clears the session.
- Not verified: the `profiles` table and triggers (they need task 4); preview URL redirects (task 6).
- ~~For front-end-engineer: bare `#` after sign-in~~. Gone since the switch to PKCE (see the fixes below the task 3 report).
- For security (task 3): the review scope is the migration plus `lib/auth.js` (`redirectTo = window.location.origin`).

**Task 3**
```
Agent: security
Task: Review the Google sign-in data layer on branch feature/google-login before its migration is applied.
Context: PLAN.md task 2 and its Decisions. Check: profiles migration (RLS, grants, revoke from anon, security definer function with fixed search_path, no way for a user to read/write others' rows); redirect allow-list / open-redirect risk in signInWithGoogle; no secrets in repo or VITE_ vars; avatar URL rendering (no injection); session storage assumptions.
Done when: findings reported by severity with file:line.
Report back: findings list; say clearly whether task 4 can proceed. Update task 3 Status in PLAN.md.
```

**Task 3 report (security, 2026-11-30)** — Status `blocked`: task 4 waits on fixes 1–3. I'll re-review once they're in.
1. **Medium: the OAuth implicit flow sends tokens in the URL fragment, and the Vercel preview wildcard allows other people's domains.** supabase-js 2.119.2 defaults to `flowType: 'implicit'` (`auth-js/.../GoTrueClient.js:24`), so the access and refresh tokens come back in `#...`. `redirectTo` is `window.location.origin` (`src/lib/auth.js:12`). Supabase checks it against the allow-list, but a `*.vercel.app` pattern (and even `*-<team>.vercel.app`) also matches projects anyone can create, so a crafted sign-in link would hand them a victim's tokens. **Fix (senior-engineer):** `createClient(url, key, { auth: { flowType: 'pkce' } })` in `src/lib/supabase.js:9`. A stolen `?code=` is useless without the verifier kept in the victim's browser. **Fix (devops):** narrow the preview entry to this project's prefix (`https://vinnyporkchop-*-<team-slug>.vercel.app/**`, or the exact branch alias) and record the exact list here.
2. **Medium: the Email auth provider is enabled on dev, and signups are open.** Dev `/auth/v1/settings` shows `email: true` and `disable_signup: false`. Anyone holding the public key can call `/auth/v1/signup` with any email, password, and `data` (user metadata). Once the migration is applied, every such signup creates a `profiles` row even before the email is confirmed. That's spam, plus a login method we don't intend to offer. **Fix (devops):** disable the Email provider on dev now and on main in task 8, keeping Google only.
3. **Low, but fix before applying: `profiles.full_name` and `avatar_url` are filled from user-controlled metadata with no limits.** `raw_user_meta_data` can be set by the user (`auth.updateUser({ data })`, or signup `data`), and the triggers copy it verbatim (`migrations/20261130120000_create_profiles.sql:37-38, 56-57`). Today only the user sees their own row. Once other people see profiles (comments), it allows unbounded names and avatar URLs pointing anywhere (tracking pixels, `http:`, `data:`). **Fix (senior-engineer, before task 4, because an applied migration needs a new migration to change):** in both functions use `left(..., 80)` for the name, and keep the avatar only if it matches `^https://` and is ≤ 2048 chars, else `null`. Don't use a CHECK constraint, because a failing insert would break sign-up. **Fix (front-end-engineer, task 5):** in `UserBadge`, render the avatar only if it starts with `https://`, otherwise show the initial-letter fallback.
4. **Low: no security headers / CSP.** The repo has no `vercel.json`, and the session lives in localStorage, so any future XSS becomes an account takeover. There is no XSS surface today, because React escapes the name and no `dangerouslySetInnerHTML` is used. Add `Content-Security-Policy` (scripts `'self'`, `connect-src` the Supabase URL, `img-src` `'self' https:`), `X-Content-Type-Options`, `Referrer-Policy`, and `frame-ancestors 'none'` as a follow-up task.

Clean: RLS on, grants explicit, `anon` fully revoked, `authenticated` select-own only via `(select auth.uid()) = id`, no insert/update/delete for browser roles; both functions are `security definer` with `search_path = ''` and execute revoked from `public, anon, authenticated`; sign-in trigger guarded by `is distinct from`. No secrets in tracked files or history (only `sb_secret_...` placeholders); `.env*`, `*.local`, `vercel-*.env` ignored; built `dist/` has no secret key (the one `sb_secret_` hit is supabase-js's prefix check); only the publishable key is `VITE_`. Dev DB: `profiles` not yet applied, `visits` RLS on with no browser grants, no triggers on `auth.users`; advisors show only the known `visits` no-policy info and leaked-password protection (moot once Email is off). `npm audit --omit=dev`: 0 vulnerabilities.

**Task 3 fixes (senior-engineer, 2026-11-30)**: fixes for 1 and 3 are in; ready for security to re-review. Fix 2, the 1b allow-list narrowing, and 4 are still open (devops / front-end / follow-up).
- **1 (PKCE):** `src/lib/supabase.js` now passes `{ auth: { flowType: 'pkce' } }`. Verified on dev in the auth edge logs: `/authorize` carries `code_challenge_method=s256`, then `POST /token?grant_type=pkce` returns 200. The redirect lands on a clean `http://localhost:5173/` (no token fragment). Refresh stays signed in, and sign out clears all `sb-*` keys.
- **3 (metadata cleaning):** the migration (still unapplied, edited in place) gains `public.profile_name(jsonb)` (trim, `left(..., 80)`, blank → null) and `public.profile_avatar(jsonb)` (kept only if `^https://` and ≤ 2048 chars, else null). Both triggers use them, and on sign-in a bad or missing value keeps the old one. The helpers are `immutable`, `search_path = ''`, and execute is revoked from `public, anon, authenticated`. No CHECK constraint. Ran the same expressions against dev Postgres on 10 inputs: Google `full_name`/`avatar_url` and `name`/`picture` pass; `http:`, `data:`, `javascript:`, over-length URLs, and blank/empty/null metadata → null; a 500-char name is cut to 80.
- Bundle unchanged: main 69.84 kB gzip, lazy `auth` chunk 56.46 kB.

**Task 3 fixes (devops, 2026-11-30)**: devops' parts of fixes 1 and 2 are done on dev, so fixes 1–3 are all in; ready for security to re-review.
- **1b (allow-list):** the user removed the wildcard `https://vinnyporkchop-com-*-porkchop1.vercel.app/**`, because anyone could create a project named like `vinnyporkchop-com-evil-porkchop1` and get a `.vercel.app` address that matches it. Dev Auth → URL Configuration is now exactly:
  - Site URL: `http://localhost:5173`
  - Redirect URLs: `http://localhost:5173/**`, `http://localhost:3000/**`, `https://vinnyporkchop-com-git-feature-google-login-porkchop1.vercel.app/**`
  - Only this project can hold that branch address. Each future branch that needs sign-in on its preview gets its own exact entry (README → Supabase).
  - Not verified from outside: `/authorize` passes `redirect_to` through unchanged, and Supabase only checks it at the callback after a real Google sign-in. QA checks it in task 6 (preview redirects back to the preview, and nowhere else).
- **2 (Email provider):** disabled on dev. Confirmed: `/auth/v1/settings` → `google: true`, `email: false`. Task 8 does the same on main.

**Task 3 re-review (security, 2026-11-30)**: **passed; task 4 can proceed.** No high or medium findings remain open.
- **1 fixed:** `src/lib/supabase.js:11` sets `flowType: 'pkce'`, and the built `auth` chunk includes it. The allow-list is now exact entries only, with no wildcard. What I can't check from outside is that Supabase rejects an unlisted `redirect_to` at the callback; QA covers that in task 6.
- **2 fixed:** dev `/auth/v1/settings` lists only `google`. A `POST /auth/v1/signup` probe returned `400 Email signups are disabled`. Task 8 must repeat this on main.
- **3 fixed in the DB:** I read the new helpers in `migrations/20261130120000_create_profiles.sql:28-48` (`immutable`, `search_path = ''`, execute revoked) and re-ran their expressions on dev. A Google `https` avatar passes. `http:`, `javascript:`, `data:` and >2048-char URLs → null. A 500-char name → 80. Blank, `{}` and null → null. The UI half (render the avatar only if it starts with `https://`) is still part of task 5.
- **4 still open (low):** security headers/CSP, to add as a follow-up in Next.
- Lint and build pass. The bundle has no secret key (main 69.84 kB, `auth` 56.46 kB gzip). The working tree was clean at `992c1ca`.

**Task 4**
```
Agent: devops
Task: Apply the profiles migration from branch feature/google-login to the DEV Supabase project.
Context: Security review (task 3) passed. Run `npx supabase db push --remote` from front-end/. Main is not touched.
Done when: migration listed on dev; RLS on; signing in once creates a profiles row (check with the MCP); advisors show no new warnings.
Report back: migration applied, advisor results. Update task 4 Status in PLAN.md.
```

**Task 4 report (devops, 2026-11-30)**: done on dev. Main not touched.
- **Changed before applying:** `handle_user_sign_in()` was update-only, so a user created before the migration (dev had 1) would never get a row. It's now `insert ... on conflict (id) do update`: name and avatar go through the cleaning helpers, `created_at` comes from `auth.users.created_at`, and empty or rejected values keep the old ones. Security re-reviewed just this function and passed it.
- **Applied:** dry run, then `npx supabase db push --remote`. Dev migrations: create_visits, grant_visits_to_service_role, revoke_visits_from_browser_roles, create_profiles.
- **Verified on dev:**
  - RLS is on.
  - `anon` has no privileges, `authenticated` has `select` only, `service_role` has none.
  - There is one policy, "Users can read their own profile" (select, authenticated).
  - Triggers `on_auth_user_created` and `on_auth_user_signed_in` exist on `auth.users`.
  - The 2 trigger functions are `security definer`. All 4 functions have `search_path=""`, and none can be called by anon or authenticated.
- **Sign-in check:** the user signed out and back in on localhost. There is 1 `auth.users` row and 1 `profiles` row with a name, an `https://` avatar, a fresh `last_sign_in_at`, and `created_at` equal to the auth account's. This was the pre-existing account, so the upsert path is proven. A brand-new account (the insert trigger) is in QA's task 6 cases.
- **Advisors:** security shows only the 2 known items (`visits` RLS-no-policy info, leaked-password protection; that one is moot with Email off). Performance shows none. No new warnings.
- **For task 8:** the same migration file, now with the upsert, goes to main.

**Task 5**
```
Agent: front-end-engineer
Task: Build the top-of-page auth header on branch feature/google-login.
Context: Read PLAN.md Decisions → UI and Hook contract. Use only useAuth() from src/hooks/useAuth.js — never import supabase. Components: Header.jsx (fixed/top, right-aligned, height reserved so the wordmark doesn't shift), GoogleSignInButton.jsx ("Continue with Google", inline SVG G logo, no icon library), UserBadge.jsx (round avatar with referrerPolicy="no-referrer" + initial-letter fallback if the image fails, text "Welcome, {name}.", small Sign out button). Security (task 3, fix 3): render the <img> ONLY if avatarUrl starts with "https://" — anything else (http:, data:, javascript:, relative, empty) shows the initial-letter fallback and never reaches the DOM as a src. user.avatarUrl comes straight from user_metadata, not the cleaned profiles row, so the UI check is required. Render nothing while status is 'loading'. Own stylesheet per component; match the dark/white tokens; keyboard focus styles; reduced-motion fallback for any transition.
Done when: both states look right at desktop and 375px, no console errors, Tab reaches every control; lint + build pass.
Report back: files, screenshots of both states at both widths, bundle size before→after, commit message. Update task 5 Status in PLAN.md.
```

**Task 5 report (front-end-engineer, 2026-11-30)**: built; needs a real Google sign-in to confirm the live avatar (task 6).
- Files: `src/components/Header.jsx`, `GoogleSignInButton.jsx`, `UserBadge.jsx`; `src/styles/header.css`, `google-sign-in-button.css`, `user-badge.css`; `src/App.jsx` renders `<Header/>` above `<Wordmark/>`; new tokens in `global.css` (`--surface`, `--border`, `--focus`, `--header-h`, `--ease-out`). No component imports `supabase`; only `useAuth()`.
- Header is `position: fixed` (64px), so the wordmark never shifts; it renders an empty bar while `loading`.
- **Avatar rule (task 3, fix 3):** `UserBadge` renders `<img>` only when `avatarUrl` starts with `https://`. Checked with a temporary mock (since removed): `data:` and `http:` → no `<img>` in the DOM, initial-letter shown; an `https://` URL that fails to load → initial-letter via `onError`.
- Checked at desktop and 375px: both states fit, no horizontal scroll, a long name truncates with an ellipsis and Sign out stays on screen, Tab reaches each control with a visible ring. Hover tint and press use opacity/transform only; reduced-motion fallbacks are in CSS but not visually tested.
- Bundle (gzip): main JS 69.84 → 70.81 kB, CSS 0.79 → 1.40 kB; `auth` chunk unchanged at 56.46 kB.
- User tested locally (2026-11-30) with a real Google sign-in: avatar loads, sign in, refresh, and sign out all work. Preview-URL checks remain for task 6. The console's `POST /api/visit 502` under `npm run dev` is pre-existing (api/ only runs under `vercel dev`).

**Task 6**
```
Agent: qa
Task: Test Google sign-in on branch feature/google-login locally and on its Vercel preview URL.
Context: PLAN.md tasks 1–5. Cases: signed-out shows Google button; sign in → avatar + "Welcome, {name}."; refresh keeps you signed in; sign out returns the button; a brand-new Google account creates a profiles row (check via MCP); no button flash on reload while signed in; no layout shift; 375px width; keyboard; console errors; preview redirects back to the preview URL (not localhost or prod).
Done when: every case passes or fails with steps to reproduce.
Report back: pass/fail per case, bugs with severity. Update task 6 Status in PLAN.md.
```

**Task 6 report (qa, 2026-11-30)**: **passed; task 7 can proceed.** No bugs found. Tested on the preview `https://vinnyporkchop-com-git-feature-google-login-porkchop1.vercel.app` (deployment from 12:35:55, right after `b91aff4`) and on localhost:5173.
- **Pass:**
  - Signed out shows "Continue with Google".
  - Sign-in on the preview lands back on the preview, not localhost or prod; local sign-in lands on localhost. Avatar (`https://`, `no-referrer`) and "Welcome, {name}." show.
  - Refresh stays signed in. No button flash; CLS 0.
  - Sign out brings the button back and clears every `sb-*` key.
  - At 375px both states fit, with no horizontal scroll and an ellipsis on long names. Hover styles sit behind `(hover: hover)`, so nothing sticks on touch.
  - Tab reaches the button with a visible ring, and Enter starts sign-in.
  - No console errors on the preview. Preview `/api/health` returns `ok: true` (dev project, `visits` locked). Lint and build pass; bundle unchanged (main 70.81 kB, `auth` 56.46 kB gzip).
  - Dev DB: RLS on; `anon` has nothing, `authenticated` select only; both triggers present.
  - **New account** (user's own Chrome): `auth.users` and `profiles` both went 1 → 2. The new row has a name and an `https://` avatar.
  - **Unlisted redirect** (`redirect_to=https://example.com/qa`): fell back to the Site URL `http://localhost:5173`; never reached example.com.
- **Notes for security and task 8:**
  - Supabase still answers a hand-made `/authorize` without `code_challenge` using the implicit flow (tokens in `#`). Our app always uses PKCE, so only the exact-match allow-list limits where tokens can go. Task 8's production allow-list must also be exact entries only.
  - During the test the user pasted a resulting dev token URL into chat. That session is gone: the dev SQL Editor shows 0 rows in `auth.sessions` and in `auth.refresh_tokens`.
- **Low / nits (senior-engineer / front-end-engineer, optional):**
  - On insert, `profiles.created_at` uses the column default `now()`, about 9 ms before `auth.users.created_at`. The sign-in upsert copies the auth value instead, so the two paths disagree. Nobody can see the difference; fixing it would take a new migration.
  - After sign-in, supabase-js leaves 2 used `sb-*-code-verifier` keys in localStorage (seen on preview and local). They're harmless and sign out clears them.
  - The Sign out button is 32px tall. That passes the WCAG AA minimum of 24px but is under the 44px touch guideline.
- **Not tested:** reduced-motion rendering (the CSS has 4 `prefers-reduced-motion` rules, but I couldn't emulate the setting). I didn't watch the new account's header myself; the user did that in Chrome.
- Preview only: Deployment Protection sends anyone not signed in to Vercel to Vercel's login page, and the Vercel toolbar is the first thing Tab reaches.

**Task 8**
```
Agent: devops
Task: Turn on Google sign-in in PRODUCTION (main Supabase mwruzjjupolqdpcdyoef) after feature/google-login is merged.
Context: Same setup as task 1, now on main: enable Google provider with the same OAuth client, Site URL https://vinnyporkchop.com, redirect allow-list for the production domain(s); publish the Google consent screen if still in testing. Then `npx supabase db push --remote=mwruzjjupolqdpcdyoef` — only with my go-ahead.
Done when: sign-in works on vinnyporkchop.com, a profiles row appears in main, /api/health returns ok.
Report back: what was configured, verification results. Update task 8 Status in PLAN.md.
```

**Task 7 + 8 report (devops, 2026-11-30)**: Google sign-in is live on production.
- **Order changed:** the Supabase side went first, so the button worked the moment the merge deployed. The migration is additive and nothing on the old site used it.
- **Migration:** ran `npx supabase db push --remote=mwruzjjupolqdpcdyoef` after a dry run, with the user's go-ahead. Main lists all 4 migrations, the same as dev. The user ran a SQL check on main: RLS on, `anon` can't read, `authenticated` can select but not insert, both triggers present. The CLI stays linked to dev.
- **Main Auth (user in dashboard):**
  - Providers: Google on, with the same OAuth client; Email off.
  - Site URL: `https://www.vinnyporkchop.com`. The apex redirects to `www` with a 308.
  - Redirect URLs, exact only: `https://www.vinnyporkchop.com/**` and `https://vinnyporkchop.com/**`.
  - Google consent screen: publish requested. The user signed in with 2 accounts; whether it shows "In production" isn't confirmed here.
- **Merge:** PR vegallag-compsci/vinnyporkchop.com#1 merged at 18:04 as `a84c94e`. Local and origin `main` match, and no feature commits are left out. The Vercel production deploy is Ready.
- **Verified on production:**
  - `/api/health` → `ok: true`, main project, `visits` locked.
  - `/auth/v1/settings` → `google: true`, `email: false`. A signup probe → `400 Email signups are disabled`.
  - `/authorize` → `accounts.google.com`, with main's callback.
  - No `sb_secret_` in the live bundle.
  - After the user signed in with 2 Google accounts: 2 `auth.users`, 2 `profiles` rows, all with a name, an `https://` avatar and a fresh `last_sign_in_at`.
- **Left over (user):**
  - Remove the dev redirect entry `https://vinnyporkchop-com-git-feature-google-login-porkchop1.vercel.app/**`, now that the branch is merged.
  - Optionally delete the branch with `git branch -d feature/google-login` and `git push origin --delete feature/google-login`.
  - Confirm Google Auth Platform → Audience shows "In production".
- **Still open:** security finding 4 (security headers / CSP). Task 2's Status still reads `review` (senior-engineer / project-manager to close).

## Next
-

## Done
- Minimal wordmark landing page
- Supabase + Vercel environments (main/dev), `/api/health`, visit logging
- Vercel CLI, read-only Supabase MCP, README, project agents
