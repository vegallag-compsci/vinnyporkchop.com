/* global process */
// POST /api/visit: records one page visit in the Supabase `visits` table (server-side, secret key).
// Optionally pings Discord if DISCORD_WEBHOOK_URL is set. Always answers 204 so the page never waits or breaks.

const clip = (value, max) => (value ? String(value).slice(0, max) : null)

async function recordVisit(row) {
  const rawUrl = process.env.VITE_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!rawUrl || !secret) return

  const res = await fetch(`${new URL(rawUrl).origin}/rest/v1/visits`, {
    method: 'POST',
    headers: {
      apikey: secret,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
  })
  if (!res.ok) console.error('visit insert failed', res.status, await res.text())
}

async function notifyDiscord(row) {
  const webhook = process.env.DISCORD_WEBHOOK_URL
  if (!webhook) return
  await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: `New visit to vinnyporkchop.com${row.country ? ` from ${row.country}` : ''}` }),
  })
}

export async function POST(request) {
  // Only what's useful for counting visits; no IP addresses are stored.
  const row = {
    country: clip(request.headers.get('x-vercel-ip-country'), 2),
    referrer: clip(request.headers.get('referer'), 500),
    user_agent: clip(request.headers.get('user-agent'), 300),
  }

  const results = await Promise.allSettled([recordVisit(row), notifyDiscord(row)])
  for (const r of results) if (r.status === 'rejected') console.error('visit side effect failed', r.reason)

  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
