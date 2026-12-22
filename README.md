# Streame

A mobile-first, Stremio-inspired Progressive Web App (PWA) with a Netflix-style dark interface, optimized for iPhone ("Add to Home Screen") and deployable on Vercel with a lightweight Cloudflare Worker CORS proxy.

## Features

- **Cinematic Dark UI:** Full-bleed Hero Banner, horizontal carousels (*Continue Watching*, *Trending Movies*, *Popular Series*, *Top Rated*), responsive desktop navbar, and frosted-glass mobile bottom tab bar.
- **Dual Catalog & Metadata:** Uses **TMDB** for rich artwork, episode stills, cast, and live search (mapping to IMDb IDs via `/external_ids`), with automatic fallback to **Cinemeta**.
- **Stremio Addon Protocol & Debrid:** Install and manage any Stremio addon `manifest.json` URL (Torrentio, MediaFusion, Comet, OpenSubtitles v3), store Debrid credentials (Real-Debrid, AllDebrid, TorBox, Premiumize), and filter/sort streams by **Cached Only**, **4K / 1080p / 720p**, **HDR / DV**, and **Size**.
- **iPhone-Optimized Video Player:** Inline HTML5/HLS playback (`playsInline`), custom touch controls, ±10s skip/double-tap, playback speed, Media Session lock screen controls, SRT-to-WebVTT subtitle conversion, codec failure fallback toast, and automatic progress saving every ~15 seconds.
- **Cloud Sync:** Firebase Authentication (Google + Email/Password) and Firestore sync for Watchlist, Continue Watching, Addons, and Settings—with graceful local-storage fallback when Firebase is unconfigured.
- **Cloudflare Worker Proxy:** Standalone `/worker` proxy that adds CORS headers and safely forwards Stremio addon and subtitle requests.

## Project Structure

```text
├── public/icons/          # PWA icons & Apple touch icon
├── src/
│   ├── components/        # Reusable UI components & VideoPlayer
│   ├── context/           # AuthContext & UserDataContext (Firestore + localStorage)
│   ├── hooks/             # useDebounce, useInstallPrompt
│   ├── pages/             # Home, Search, Watchlist, Detail, Addons, Settings, Player
│   ├── services/          # Firebase, Proxy, Cinemeta, TMDB, Catalog, Addons, Debrid, Parser, Subtitles
│   └── types/             # TypeScript domain definitions
├── worker/                # Ready-to-deploy Cloudflare Worker CORS proxy
├── .env.example
├── vercel.json
└── vite.config.ts
```
