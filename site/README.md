# Landing page

A self-contained, black-glass marketing and documentation page for Device Activity
Tracker. Plain HTML, CSS and JavaScript — no framework, no build step, no tracking,
no network calls at runtime.

**This folder is the only change.** No file outside `site/` is added, edited or
moved; the tracker application in `src/` and `client/`, the root Dockerfile,
Compose file, `fly.toml` and README all stay exactly as they were.

## What is inside

| File | Purpose |
| --- | --- |
| `index.html` | All ten views (Overview, Documentation, Live demo, Findings, Deploy, Mechanism, API reference, FAQ, Community, Ethics) |
| `assets/style.css` | Design system, glass surfaces, responsive layout, motion |
| `assets/app.js` | Hash router, canvas background, RTT charts, simulation, ⌘K palette |
| `assets/example.png` | Screenshot of the real React dashboard |
| `Dockerfile`, `nginx.conf` | Static nginx image on port 8080 |
| `railway.json` | Railway Dockerfile builder + health check |
| `fly.toml` | Fly.io machine config for the static site |

Navigation is hash-based (`#/overview`, `#/docs`, `#/demo`, `#/findings`,
`#/deploy`, `#/mechanism`, `#/api`, `#/faq`, `#/community`, `#/ethics`), so any
static host works without rewrite rules.

The Documentation view has a sticky section index with scroll-spy and in-page
anchors. The API view documents every Socket.IO event, payload and field used by
the backend. The FAQ uses native `<details>` accordions, and the command palette
(Cmd/Ctrl+K) indexes every page.

## Preview locally

```bash
cd site
python3 -m http.server 8080
# → http://localhost:8080
```

## Deploy

### Railway

Railway builds the repository root unless the service is pointed elsewhere. The
root build is the backend, which answers `Cannot GET /`, so set the service's
root directory to `site/` — a dashboard setting, with no repository changes:

1. Service → Settings → **Root Directory**: `site`
2. Networking → **Generate Domain**, target port `8080`

Or with the CLI:

```bash
npm i -g @railway/cli
cd site
railway login
railway init
railway up
```

`site/railway.json` pins the Dockerfile builder and a `/` health check. If a
domain still answers `Cannot GET /`, the service is building the repository root.

### Fly.io

`site/fly.toml` targets the existing app `device-activity-tracker`
(https://device-activity-tracker.fly.dev). Run from this folder so Fly uses the
nginx Dockerfile and the correct port:

```bash
cd site
fly auth login
fly deploy
fly open
```

Deploying replaces that app's current release with the static site. To keep a
backend on Fly too, use a second app and change `app` in `site/fly.toml`.
For your own copy, run `fly launch --copy-config` once and pick a unique name.

If the Fly GitHub integration is still connected to this repository, set its
base directory to `site/` (or disconnect it) — otherwise a push can rebuild the
root backend image over the site.

### Docker anywhere

```bash
docker build -t dat-site ./site
docker run --rm -p 8080:8080 dat-site
```

## Why the earlier Fly.io deploy showed no website

The repository-root `fly.toml` routes traffic to `internal_port = 8080`, while the
root `Dockerfile` builds only the TypeScript backend, exposes `3001`, and never builds
the React client. The machine came up serving an API, so there was no page to load.
Use this folder's config (nginx on 8080) for the landing page, and `docker compose`
or a multi-stage image if you want to host the actual tracker.

## Cache busting

`index.html` references `assets/style.css?v=3` and `assets/app.js?v=3`. Bump the
version in both places whenever you change those files, so returning visitors do
not keep an old script from cache. HTML is served with `expires -1` (revalidate)
and assets with a one-hour cache.

## Content rules

The page presents the project as security research. Keep the disclaimers, the ethics
view and the "simulated data" labels in place if you edit copy. The demo generates
numbers in the browser only — it must never call a real tracker backend.
