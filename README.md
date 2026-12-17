# Zeus Relay sites

Static sources for the Zeus Relay public pages.

| Path | Served at | Notes |
|---|---|---|
| `site/` | https://zeusrelay.xyz | Landing page, terms, privacy. Deployed as a Cloudflare Worker (static assets only, see `wrangler.jsonc`). Live stats are read client-side from the public Data API of the Hoodi relay. |
| `docs/` | https://docs.zeusrelay.xyz | Relay documentation for validators and builders. Plain HTML, no build step. Deployed as a second Worker (`wrangler.docs.jsonc`). |

The relay itself runs [helix](https://github.com/gattaca-com/helix). The Hoodi relay landing page at https://hoodi.zeusrelay.xyz is the standard helix status page.

## Local preview

Open the HTML files directly, or serve a folder:

```
python3 -m http.server -d site 8080
python3 -m http.server -d docs 8081
```

## Contact

contact@zeusrelay.xyz
