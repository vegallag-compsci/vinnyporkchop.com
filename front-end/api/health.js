/* global process */
// GET /api/health — confirms this deployment's Supabase env vars are present and accepted by Supabase.
// Never returns key values: only the project ref (already public in the site's JS) and pass/fail flags.

async function probe(url, key, path) {
  try {
    const res = await fetch(`${url}${path}`, { headers: { apikey: key } })
    return res.status
  } catch {
    return 'unreachable'
  }
}

const BLOCKED = [401, 403]

async function checkBrowserLockout(url, key) {
  const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
  try {
    const read = await fetch(`${url}/rest/v1/visits?select=id&limit=1`, { headers })
    // An empty insert: if this ever succeeds it adds one blank row, which is itself the warning sign.
    const write = await fetch(`${url}/rest/v1/visits`, { method: 'POST', headers, body: '{}' })
    const readRows = read.ok ? (await read.json()).length : 0
    return {
      readStatus: read.status,
      writeStatus: write.status,
      tableExists: read.status !== 404,
      // A 200 that returns no rows means RLS is still filtering, which is also safe.
      locked: (BLOCKED.includes(read.status) || (read.ok && readRows === 0)) && BLOCKED.includes(write.status),
    }
  } catch {
    return { locked: false, error: 'unreachable' }
  }
}

export async function GET() {
  const rawUrl = process.env.VITE_SUPABASE_URL
  // Use only the origin, so a pasted path or trailing slash (e.g. ".../rest/v1/") can't break the checks.
  const url = rawUrl ? new URL(rawUrl).origin : null
  const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const secret = process.env.SUPABASE_SECRET_KEY

  const result = {
    environment: process.env.VERCEL_ENV ?? 'unknown',
    projectRef: url ? new URL(url).hostname.split('.')[0] : null,
    // Should be exactly "https://<ref>.supabase.co" with nothing after it.
    urlIsClean: rawUrl === url,
    present: { url: !!url, publishableKey: !!publishable, secretKey: !!secret },
    looksRight: {
      publishableKey: !!publishable?.startsWith('sb_publishable_'),
      secretKey: !!secret?.startsWith('sb_secret_'),
    },
  }

  if (url && publishable) {
    // Any valid key can read public auth settings.
    result.publishableKeyStatus = await probe(url, publishable, '/auth/v1/settings')
  }
  if (url && secret) {
    // Only a secret (admin) key may list users.
    result.secretKeyStatus = await probe(url, secret, '/auth/v1/admin/users?per_page=1')
  }

  if (url && publishable) {
    // The browser (publishable) key must NOT be able to read or write visits.
    // 401/403 = blocked (good). 404 = table missing. 2xx = the browser can get in (bad).
    result.visitsFromBrowser = await checkBrowserLockout(url, publishable)
  }

  result.ok =
    result.publishableKeyStatus === 200 &&
    result.secretKeyStatus === 200 &&
    result.visitsFromBrowser?.locked === true

  return Response.json(result, {
    status: result.ok ? 200 : 500,
    headers: { 'Cache-Control': 'no-store' },
  })
}
