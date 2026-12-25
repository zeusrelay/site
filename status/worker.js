// Zeus Relay status: probes the public endpoints of the mainnet and Hoodi relays every minute from Cloudflare's
// network and serves a 90-day daily uptime summary. Only what is measured here is shown on the page.
const TIMEOUT_MS = 5000;
const CHECKS = [
  { id: "m-builder", net: "Mainnet", name: "Builder API", path: "/eth/v1/builder/status" },
  { id: "m-data", net: "Mainnet", name: "Data API", path: "/relay/v1/data/bidtraces/proposer_payload_delivered?limit=1" },
  { id: "m-page", net: "Mainnet", name: "Relay page", path: "/" },
  { id: "builder", net: "Hoodi", name: "Builder API", path: "/eth/v1/builder/status" },   // ids kept: 90 days of history hang on them
  { id: "data", net: "Hoodi", name: "Data API", path: "/relay/v1/data/bidtraces/proposer_payload_delivered?limit=1" },
  { id: "page", net: "Hoodi", name: "Relay page", path: "/" },
];
const BASE = { Mainnet: "https://zeusrelay.xyz", Hoodi: "https://hoodi.zeusrelay.xyz" };
const KEEP_RAW_S = 2 * 86400;

async function probe(c) {
  const t0 = Date.now();
  let code = 0;
  try {
    const r = await fetch(BASE[c.net] + c.path, { headers: { "user-agent": "zeusrelay-status" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    code = r.status;
    await r.arrayBuffer();
  } catch {
    code = 0;
  }
  const ms = Date.now() - t0;
  return { chk: c.id, ok: code === 200 && ms < TIMEOUT_MS ? 1 : 0, code, ms };
}

async function run(env, scheduledTime) {
  const ts = Math.floor(scheduledTime / 60000) * 60;
  const day = new Date(ts * 1000).toISOString().slice(0, 10);
  const res = await Promise.all(CHECKS.map(probe));
  const stmts = [];
  for (const r of res) {
    stmts.push(env.DB.prepare("INSERT OR IGNORE INTO probe (ts, chk, ok, code, ms) VALUES (?, ?, ?, ?, ?)").bind(ts, r.chk, r.ok, r.code, r.ms));
    stmts.push(env.DB.prepare("INSERT INTO daily (day, chk, total, ok) VALUES (?, ?, 1, ?) ON CONFLICT (chk, day) DO UPDATE SET total = total + 1, ok = ok + excluded.ok").bind(day, r.chk, r.ok));
  }
  if (ts % 3600 === 0) stmts.push(env.DB.prepare("DELETE FROM probe WHERE ts < ?").bind(ts - KEEP_RAW_S));
  await env.DB.batch(stmts);
}

async function summary(env) {
  const now = Math.floor(Date.now() / 1000);
  const since = new Date((now - 89 * 86400) * 1000).toISOString().slice(0, 10);
  const [daily, buckets, last] = await env.DB.batch([
    env.DB.prepare("SELECT chk, day, total, ok FROM daily WHERE day >= ? ORDER BY day").bind(since),
    env.DB.prepare("SELECT chk, (ts / 600) * 600 AS b, COUNT(*) AS n, SUM(ok) AS ok, CAST(AVG(ms) AS INTEGER) AS ms FROM probe WHERE ts >= ? GROUP BY chk, b ORDER BY b").bind(now - 86400),
    env.DB.prepare("SELECT p.chk, p.ts, p.ok, p.code, p.ms FROM probe p JOIN (SELECT chk, MAX(ts) AS ts FROM probe GROUP BY chk) m ON p.chk = m.chk AND p.ts = m.ts"),
  ]);
  const out = { generated: now, timeout_ms: TIMEOUT_MS, checks: CHECKS.map((c) => ({ id: c.id, net: c.net, name: c.name, path: c.path.split("?")[0], daily: [], last24h: [], last: null })) };
  const by = Object.fromEntries(out.checks.map((c) => [c.id, c]));
  for (const r of daily.results) by[r.chk]?.daily.push({ day: r.day, total: r.total, ok: r.ok });
  for (const r of buckets.results) by[r.chk]?.last24h.push({ t: r.b, n: r.n, ok: r.ok, ms: r.ms });
  for (const r of last.results) if (by[r.chk]) by[r.chk].last = { t: r.ts, ok: r.ok, code: r.code, ms: r.ms };
  return out;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env, event.scheduledTime));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/summary") {
      const body = JSON.stringify(await summary(env));
      return new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
    }
    return env.ASSETS.fetch(req);
  },
};
