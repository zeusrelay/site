# Zeus Relay sites

Static sources for the Zeus Relay public pages.

| Path | Served at | Notes |
|---|---|---|
| `site/` | https://zeusrelay.xyz | Landing page, terms, privacy. Deployed as a Cloudflare Worker (static assets only, see `wrangler.jsonc`). Live stats are read client-side from the public Data API of the Hoodi relay. |
| `status/` | https://status.zeusrelay.xyz (not yet routed) | Uptime checks of the public Hoodi relay endpoints. A Worker with a one-minute cron trigger probes them and stores results in D1 (`wrangler.status.jsonc`); the page reads `/api/summary`. Incidents are listed in `status/public/incidents.json`. |
| `docs/` | https://docs.zeusrelay.xyz | Relay documentation for validators and builders. Plain HTML, no build step. Deployed as a second Worker (`wrangler.docs.jsonc`). |

The relay itself runs [helix](https://github.com/gattaca-com/helix). The Hoodi relay landing page at https://hoodi.zeusrelay.xyz is the standard helix status page.

## Local preview

Internal links have no `.html` extension (as served by Cloudflare), so use a static server with clean URLs:

```
npx serve site
npx serve docs
```

## Contact

contact@zeusrelay.xyz
