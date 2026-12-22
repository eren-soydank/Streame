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

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your keys (all optional to boot—the app falls back to Cinemeta and local storage):
   ```bash
   cp .env.example .env
   ```

   | Variable | Description |
   | --- | --- |
   | `VITE_TMDB_API_KEY` | TMDB v3 API key (optional; falls back to Cinemeta) |
   | `VITE_CORS_PROXY_URL` | Deployed Cloudflare Worker URL (e.g. `https://streame-cors-proxy.<user>.workers.dev`) |
   | `VITE_FIREBASE_API_KEY` | Firebase web app API key |
   | `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
   | `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
   | `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
   | `VITE_FIREBASE_APP_ID` | Firebase app ID |

3. Start the dev server:
   ```bash
   npm run dev
   ```

4. Run typecheck and production build:
   ```bash
   npm run typecheck && npm run build
   ```

## Deploying the Cloudflare Worker CORS Proxy

1. Navigate to the `worker/` directory and deploy with Wrangler:
   ```bash
   cd worker
   npx wrangler login
   npx wrangler deploy
   ```

2. Optional: restrict allowed origins in `worker/wrangler.toml`:
   ```toml
   [vars]
   ALLOWED_ORIGINS = "https://your-app.vercel.app"
   ```

3. Set the deployed Worker URL as `VITE_CORS_PROXY_URL` in `.env` and your Vercel project environment variables (or override it directly inside **Settings** in the app).

## Firebase Setup & Firestore Rules

1. Create a Firebase project and enable **Authentication** providers: **Google** and **Email/Password**.
2. Add your production domain (e.g., `your-app.vercel.app`) to **Authentication → Settings → Authorized domains**.
3. Create a **Firestore Database** and deploy these security rules:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

## Deploying to Vercel

1. Import this repository into [Vercel](https://vercel.com/).
2. Vercel auto-detects Vite (`npm run build`, output directory `dist`). `vercel.json` handles SPA routing and disables caching for `/sw.js`.
3. Add your `VITE_*` environment variables in **Project Settings → Environment Variables**.
4. Deploy.

## Installing on iPhone

1. Open your deployed Streame URL in **Safari**.
2. Tap the **Share** button.
3. Select **Add to Home Screen**.
4. Launch Streame from your home screen for the standalone, edge-to-edge app experience.
