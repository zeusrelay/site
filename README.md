# Zeus Relay sites

Static sources for the Zeus Relay public pages.

| Path | Served at | Notes |
|---|---|---|
| `site/` | https://zeusrelay.xyz | Landing page, data page (`/data`: stats, delivered blocks, slot details), terms, privacy. Served by the mainnet relay host next to the relay API. Live stats are read client-side from the public Data API of the mainnet and Hoodi relays. `wrangler.site-fallback.jsonc` keeps the Cloudflare Worker setup as a fallback; deploying it moves the domain away from the relay, so it is never deployed by default. |
| `status/` | https://status.zeusrelay.xyz | Uptime checks of the public mainnet and Hoodi relay endpoints. A Worker with a one-minute cron trigger probes them and stores results in D1 (`wrangler.status.jsonc`); the page reads `/api/summary`. Incidents are listed in `status/public/incidents.json`. |
| `hoodi/` | https://hoodi.zeusrelay.xyz | Hoodi relay page. Served by the relay host's nginx next to the relay API (with `site/style.css` and `site/fonts/`), not by Cloudflare. It reads `/stats.json` (relay totals) and `/blocks/<slot>.json` (per-block transaction maps), both written every minute on the relay host from its own database and node, and the public Data API. |
| `docs/` | https://docs.zeusrelay.xyz | Relay documentation for validators and builders. Plain HTML, no build step. Deployed as a second Worker (`wrangler.docs.jsonc`). |

The relay itself runs [helix](https://github.com/gattaca-com/helix).

## Local preview

Internal links have no `.html` extension (as served by Cloudflare), so use a static server with clean URLs:

```
npx serve site
npx serve docs
```

## Contact

contact@zeusrelay.xyz
