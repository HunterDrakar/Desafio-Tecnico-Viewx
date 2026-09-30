# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

VIEWX — full-stack short-form video analytics. Given a public profile handle on **Instagram** or **TikTok**, scrapes the 20 most recent posts and displays metrics, analytics, side-by-side comparison and CSV/PDF export. Backend is FastAPI + Playwright/curl_cffi, frontend is React 19 + Vite + Tailwind v4.

## Commands

### Docker (full stack)
```bash
docker compose up          # frontend on http://localhost:3000, backend proxied at /api
```

### Backend (local dev)
```bash
cd backend
pip install -r requirements.txt
playwright install chromium    # required for the fallback scrapers (IG + TikTok)
uvicorn app.main:app --port 8000 --reload
```

### Frontend (local dev)
```bash
cd frontend
npm install
npm run dev        # vite dev server, proxies /api -> localhost:8000
npm run build      # tsc -b && vite build
npm run preview
```

There is no test suite and no linter configured.

## Architecture

### Multi-platform scraper with dual-layer fallback (backend)

The entry point is [backend/app/scraper/orchestrator.py](backend/app/scraper/orchestrator.py), which dispatches to per-platform scrapers through a registry:

```python
SCRAPERS: dict[Platform, tuple[RestFn, BrowserFn, CacheTTL]] = {
    "instagram": (scrape_instagram_rest, scrape_instagram_browser, 300),
    "tiktok":    (scrape_tiktok_rest,    scrape_tiktok_browser,    600),
}
```

Each platform has two implementations that both return `list[ReelData]`:

1. **Primary — curl_cffi REST** (`{platform}/rest.py`): impersonates Chrome's TLS fingerprint, hits the site's internal web API. Fast (~2–3s for Instagram, a bit more for TikTok because of signing overhead).
2. **Fallback — Playwright** (`{platform}/browser.py`): headless Chromium that **intercepts network responses** (not DOM) — resilient to CSS/template churn.

Cache is in-memory, keyed by `(platform, username)`, with platform-specific TTL (TikTok is stricter on rate limits, so 10min vs IG's 5min).

Error flow is uniform across platforms:
- `ValueError` (private/not found) → propagates; no fallback (deterministic).
- `RateLimitError` (from [backend/app/scraper/base.py](backend/app/scraper/base.py)) → propagates; **no fallback** — if we're rate-limited, Playwright would be too.
- Any other exception → warning + Playwright fallback.

### Instagram scrapers

- [instagram/rest.py](backend/app/scraper/instagram/rest.py): visits `/{username}/` for session cookies, resolves `user_id` via `/api/v1/users/web_profile_info/`, paginates `/api/v1/clips/user/`. Contains `_detect_crosspost()` which returns `"facebook" | None` based on IG-internal metadata fields.
- [instagram/browser.py](backend/app/scraper/instagram/browser.py): navigates `/{username}/reels/`, intercepts GraphQL + `api/v1/clips` responses while scrolling.

### TikTok scrapers

- [tiktok/rest.py](backend/app/scraper/tiktok/rest.py): visits `/@{username}` to seed cookies (including `msToken`) and parse the embedded `__UNIVERSAL_DATA_FOR_REHYDRATION__` JSON for `secUid` + `privateAccount`. Then paginates `/api/post/item_list/` with a signed query string.
- [tiktok/signer.py](backend/app/scraper/tiktok/signer.py): generates the `X-Bogus` header that TikTok requires on signed endpoints. This is the **fragile** part — TikTok rotates the algorithm. When it breaks, this file changes; the orchestrator already handles generic exceptions by falling back to Playwright, so a broken signer degrades to slower-but-working.
- [tiktok/browser.py](backend/app/scraper/tiktok/browser.py): navigates `/@{username}`, intercepts `/api/post/item_list/` and `/api/recommend/item_list/`, reuses `parse_item` from `rest.py`.

### API surface

Single endpoint: `POST /api/reels` with `{ "username": string, "platform": "instagram" | "tiktok" }` → `ScrapeResponse` ([main.py](backend/app/main.py), [models.py](backend/app/models.py)). Status codes: 200 / 400 unsupported platform / 404 private-or-missing / 429 rate-limited / 500 internal. The response includes `platform` and `method` (`"rest"` or `"playwright"`).

### Frontend state flow

Everything flows through the [useReels](frontend/src/hooks/useReels.ts) hook, which owns:
- raw `reels`, `platform`, and `username` fetched from the API,
- UI state for sort (`date|views|likes|comments|engagement`), filter (caption query, `crosspostOnly` toggle), and up-to-4 selection for comparison,
- derived `processedReels` (filtered + sorted) and `metrics` — metrics are **computed from all reels, not the filtered set**, so the dashboard stays stable as the user filters.

Analytics helpers in [frontend/src/utils/analytics.ts](frontend/src/utils/analytics.ts) are platform-agnostic pure functions: `calculateMetrics`, `getEngagementRate`, `getPerformanceBadge` (top = ≥2× avg views, above = ≥avg), `extractTopHashtags`, `sortReels`, `filterReels`.

Platform selection is a segmented toggle in [SearchBar](frontend/src/components/SearchBar/SearchBar.tsx). The active platform is owned by [App.tsx](frontend/src/App.tsx) and passed on each `search()` call (separate from the `platform` the server echoes back, which drives display).

### Networking / proxy

Both dev and prod route `/api/*` to the backend — never call the backend URL directly from components. Use `fetchReels` from [frontend/src/api/client.ts](frontend/src/api/client.ts), which has a 120s timeout to accommodate the Playwright fallback path.

- Dev: Vite proxy in [vite.config.ts](frontend/vite.config.ts) → `localhost:8000`.
- Prod: nginx in [frontend/nginx.conf](frontend/nginx.conf) → `backend:8000` (docker service name), with `proxy_read_timeout 120s`.

### Design system

Tailwind v4 with `@theme` tokens defined in [frontend/src/index.css](frontend/src/index.css) — the canonical source for the Viewx brand tokens (colors, fonts Geist/Geist Mono, animations). The reference extraction from viewx.com.br lives in [viewx-design-tokens.md](viewx-design-tokens.md). When adding colors, add them as `--color-*` theme tokens rather than inline hex so Tailwind picks them up as utility classes (`bg-accent`, `text-text-tertiary`, etc.).

## Conventions worth knowing

- Backend comments are in Portuguese, **ASCII-only (no diacritics)** — earlier revisions hit encoding issues on Windows. Keep new comments in the same style.
- `ReelData.shortcode` is an **opaque identifier** — it's IG's short code on Instagram and the numeric video ID on TikTok. Don't build platform-specific URLs from it; use `reel.url`.
- `ReelData.crosspost` is tri-state: `null` = not detected / not applicable, string = cross-posted to that platform (e.g. `"facebook"`). Don't coerce `null` to `false`. TikTok currently never sets this.
- Plataformas novas: add an entry to `SCRAPERS` in [orchestrator.py](backend/app/scraper/orchestrator.py), extend the `Platform` literal in [models.py](backend/app/models.py) and [frontend/src/api/types.ts](frontend/src/api/types.ts), add a toggle entry in [SearchBar](frontend/src/components/SearchBar/SearchBar.tsx), and flip the `SUPPORTS_CROSSPOST` map in [SortFilterBar](frontend/src/components/SortFilterBar/SortFilterBar.tsx). No other changes are required — analytics, dashboard, compare, CSV/PDF are platform-agnostic.
