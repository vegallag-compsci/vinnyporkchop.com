# vinnyporkchop.com

React + Vite site in `front-end/`, deployed on Vercel, with Supabase for data.

| Environment | Where | Supabase project |
|---|---|---|
| Production | https://vinnyporkchop.com (pushes to `main`) | main (`mwruzjjupolqdpcdyoef`) |
| Preview | a URL per branch, listed in Vercel → Deployments | dev (`nlmiirsmeqkeiihhnyks`) |
| Local | your computer | dev |

Run every command below from the `front-end` folder unless noted.

---

## Run the site locally

| Command | What it does | Then visit |
|---|---|---|
| `npm install` | Installs dependencies. Run after cloning or when `package.json` changes. | — |
| `npm run dev` | Site only, with instant reload on save. `api/` functions don't run. | http://localhost:5173 |
| `vercel dev` | Site **and** `api/` functions, using the dev database, with the same security headers as production. Serves a production build, so restart it to see code changes. | http://localhost:3000 |
| `npm run dev -- --host` | Same as `npm run dev`, reachable from your phone on the same Wi-Fi. | the "Network" URL it prints |
| `npm run lint` | Checks code for mistakes. | — |
| `npm run build` | Builds the production version into `dist/`, like Vercel does. | — |

Stop any running server with `Ctrl+C`.

### Health check
| URL | What it tells you |
|---|---|
| http://localhost:3000/api/health | Local keys and database lockout (needs `vercel dev`) |
| `<preview-url>/api/health` | Same, for a branch preview (dev database) |
| https://vinnyporkchop.com/api/health | Same, for the live site (main database) |

You want `"ok": true`.

---

## Vercel CLI

| Command | What it does |
|---|---|
| `vercel login` | Signs in (once per computer). |
| `vercel link` | Connects this folder to the Vercel project (once). |
| `vercel env ls` | Lists environment variables and which environments they apply to. |
| `vercel env pull .env.local` | Downloads the dev variables for local use. Never commit `.env.local`. |
| `vercel logs` | Shows the last 30 minutes of logs (errors from `api/` show up here). Add `--since 1h` for longer. |

Dashboard: https://vercel.com/dashboard

---

## Supabase (database)

Table changes live as SQL files in `supabase/migrations/`. Always apply to **dev first**, test, then main.

| Command | What it does |
|---|---|
| `npx supabase login` | Signs in (once per computer). |
| `npx supabase link --project-ref nlmiirsmeqkeiihhnyks` | Links this folder to the dev project (once). |
| `npx supabase migration new <name>` | Creates an empty migration file to write SQL in. |
| `npx supabase db push --remote --dry-run` | Shows which migrations would run on dev, without running them. |
| `npx supabase db push --remote` | Applies new migrations to **dev**. |
| `npx supabase db push --remote=mwruzjjupolqdpcdyoef` | Applies new migrations to **main (live)**. |

Dashboard: https://supabase.com/dashboard → Table Editor to see rows.

### Google sign-in on a branch preview
Supabase only sends people back to addresses on its allow-list, and we list each preview exactly. A wildcard would also match other people's Vercel projects. For a branch that needs sign-in on its preview:
1. Dev project → **Authentication → URL Configuration → Redirect URLs → Add URL**.
2. Enter `https://vinnyporkchop-com-git-<branch>-porkchop1.vercel.app/**`, with the branch name's `/` turned into `-` (e.g. `feature/google-login` → `feature-google-login`). Copy the exact address from the branch's deployment in Vercel if unsure.
3. Remove the entry once the branch is merged.

---

## Git

### Everyday loop
| Command | What it does |
|---|---|
| `git status` | Shows what changed and what's staged. Run this often. |
| `git diff` | Shows the exact line changes not yet staged. |
| `git add -A` | Stages every change in the repo (new, edited, deleted files). |
| `git commit -m "message"` | Saves the staged changes as one commit on your computer. |
| `git push` | Uploads your commits to GitHub. On `main`, this deploys the live site. |
| `git pull` | Downloads commits from GitHub that you don't have yet. |
| `git log --oneline -10` | Lists the last 10 commits. |

### Branches (test before going live)
| Command | What it does |
|---|---|
| `git checkout -b <name>` | Creates a new branch and switches to it. |
| `git push -u origin <name>` | Pushes a new branch to GitHub the first time. Vercel builds a preview. |
| `git branch` | Lists local branches (`*` = the one you're on). |
| `git checkout main` | Switches back to `main`. |
| `git merge <name>` | Brings a branch's commits into the branch you're on. |
| `git branch -d <name>` | Deletes a local branch (only if it's merged). |
| `git push origin --delete <name>` | Deletes a branch on GitHub. |
| `git fetch --prune` | Cleans up references to branches deleted on GitHub. |

### Typical feature flow
```powershell
git checkout -b my-feature        # 1. new branch
# ...make changes...
git add -A                        # 2. stage
git commit -m "Describe change"   # 3. commit
git push -u origin my-feature     # 4. preview URL on Vercel; test it there
git checkout main                 # 5. back to main
git merge my-feature              # 6. bring the work in
git push                          # 7. goes live
git branch -d my-feature          # 8. tidy up
```

### Undo (safe ones)
| Command | What it does |
|---|---|
| `git restore <file>` | Throws away unstaged edits to a file. |
| `git restore --staged <file>` | Unstages a file but keeps your edits. |
| `git commit --amend -m "new message"` | Rewrites the last commit's message. Only before you've pushed it. |
| `git revert <commit>` | Makes a new commit that undoes an old one. Safe after pushing. |

---

## Secrets

- Real keys live only in Vercel and `front-end/.env.local` (git-ignored). Variable names are in `front-end/.env.example`.
- `VITE_` variables end up in the public site. The secret key must never get a `VITE_` prefix.
