# vinnyporkchop.com

Personal site: React 19 + Vite in `front-end/`, Vercel serverless functions in `front-end/api/`, Supabase for data. Command reference: `README.md`.

## Environments
| | Vercel | Supabase project |
|---|---|---|
| Production | pushes to `main` deploy live | main `mwruzjjupolqdpcdyoef` |
| Preview | every other branch | dev `nlmiirsmeqkeiihhnyks` |
| Local (`vercel dev`) | Development env, `front-end/.env.local` | dev |

- Vercel root directory is `front-end`; the CLI link lives at repo-root `.vercel/`.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (public), `SUPABASE_SECRET_KEY` (server-only). The Supabase integration's other vars (`SUPABASE_ANON_KEY`, `NEXT_PUBLIC_*`, `POSTGRES_*`) are unused.
- `GET /api/health` verifies keys and the browser-key lockout per environment; expect `"ok": true`.
- The Supabase MCP server (`supabase-dev`, `.mcp.json`) is read-only and dev-only.

## Rules
- **The user makes all git commits.** Never commit, push, merge, or delete branches. Finish each task with a ready-to-paste commit message.
- **Dev before main.** Apply migrations with `npx supabase db push --remote` (dev), have the user test, then `--remote=mwruzjjupolqdpcdyoef` (main) only with the user's go-ahead.
- **Every new table migration** enables RLS and states its grants explicitly: grant only what `service_role` needs, `revoke all ... from anon, authenticated` unless the browser genuinely needs access (then add RLS policies).
- **Never prefix a secret with `VITE_`**; anything `VITE_` ships in the public bundle. Never print or paste key values.
- **Keep the front-end light**: no heavy libraries, images, or web fonts without a reason; animate only `transform`/`opacity`; respect `prefers-reduced-motion`.
- Stop any dev server you start (`npm run dev`, `vercel dev`) when done; a running watcher locks files on Windows.
- Shell is Windows PowerShell; run front-end, Vercel, and Supabase commands from `front-end/`.

## Checks before handing back
`npm run lint` and `npm run build` in `front-end/` must pass.

## Roles
Project agents live in `.claude/agents/`: `consultant`, `project-manager`, `senior-engineer`, `front-end-engineer`, `devops`, `qa`, `security`. Questions about the agent setup, tooling, or Claude itself go to `consultant`; it doesn't plan or build. Delegate review and testing to `qa` / `security` so they judge the work without the author's assumptions.

- If a session's first message says "you are the <role> agent", read `.claude/agents/<role>.md` and follow it for the whole session, including its limits on what you may edit.
- Sessions don't share conversations. Hand-offs go through files: `PLAN.md` (task board, owned by `project-manager`) and the repo itself. When you finish a task, update its Status in `PLAN.md` and end with a short report another session can act on.
- Only one session edits application code at a time in this folder. Parallel code changes need a separate worktree.
