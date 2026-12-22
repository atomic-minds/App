# Atomic Minds — Teaching Management System

> *Stop Memorizing. Start realizing.*

A mobile-first teaching LMS / PWA for students and teachers: recorded & live classes, notes, tests with
attempts/resume/review, announcements, calendar and an admin panel. Plain HTML + CSS + JavaScript (no build step),
Firebase Authentication + Cloud Firestore (free **Spark** plan only), hosted as a static site on Netlify.

## Project structure

```
/
├── index.html              App markup + main application script
├── manifest.json           PWA manifest (name, colours, icons)
├── service-worker.js       PWA service worker (must stay at the site root)
├── 404.html                Branded "page not found" page (Netlify serves it automatically)
├── _headers                Netlify response headers (security + no-cache for the update-critical files)
└── assets/
    ├── css/
    │   └── styles.css      All application styles (theme, components, responsive/desktop layout)
    ├── js/
    │   ├── tms-player.js   Test player that runs inside the test iframe (self-contained, never minify)
    │   └── admin.js        Admin panel — downloaded on demand, only for admin sessions
    ├── icons/
    │   ├── icon-192.png    PWA / favicon / notification icon
    │   ├── icon-512.png    PWA install icon
    │   └── apple-touch-icon.png   iOS home-screen icon
    └── img/
        └── logo.png        Brand artwork (splash screen + logo mark)
```

`firestore.rules` (Firestore security rules) is **not** part of the hosted site. It is deployed from the Firebase
console (Firestore → Rules) and is kept outside this folder on purpose.

## Run locally

Any static file server works (a service worker needs `http://localhost` or HTTPS, not `file://`):

```
npx serve .
# or
python3 -m http.server 8080
```

## Deploy to Netlify

1. Netlify → **Add new site → Deploy manually** → drag this folder (or the zip) onto the drop area.
   `index.html` must be at the top level of what you drop.
2. Or connect the Git repository: build command *(empty)*, publish directory `/` (the repository root).
3. After the first deploy, open the site, log in as a student and as an admin, and open a test.

### One-time Firebase settings for a new domain

- **Authentication → Settings → Authorized domains**: add the Netlify domain (e.g. `your-site.netlify.app`).
- **Google Cloud Console → APIs & Services → Credentials → your browser API key**: if "Website restrictions" are
  set, add the new domain there too, otherwise every request from the new site is rejected.

### Moving from another domain (e.g. GitHub Pages)

Each domain is a separate "device" for the browser: students must log in again, and the one-device rule treats
the new site as a different device. Ask students to **log out on the old site first**, or use **Admin → Student →
Reset Device**. Do not switch while a Live/Regular test is running — unfinished local attempt state does not move
between domains.

## Updating the app

- Keep the folder layout above; every path in `index.html`, `styles.css`, `manifest.json` and
  `service-worker.js` depends on it.
- Deploy all changed files together. `.css`/`.js` files are always fetched fresh by the service worker, so a new
  `index.html` can never run against stale code.
- Bump `CACHE_NAME` in `service-worker.js` only when the manifest or icons change.
- Never rely on frontend filtering for security — Firestore Rules enforce access.
