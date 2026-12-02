# Drivecine

A YouTube-style streaming app powered entirely by the Google Drive API. No login,
no database — your public Google Drive folder *is* the content library. A thin
Express proxy hides your API key, caches responses, and streams video with full
Range-request support; a React + TypeScript frontend renders it in a cinematic
dark-mode UI.

---

## 1. Google Cloud Console setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) and create
   a new project (or select an existing one).
2. Navigate to **APIs & Services → Library**, search for **Google Drive API**,
   and click **Enable**.
3. Navigate to **APIs & Services → Credentials → Create Credentials → API key**.
4. Copy the generated key — this is your `GOOGLE_API_KEY`.
5. (Recommended) Click **Restrict key** and limit it to the **Google Drive API**
   only, so it can't be used for other Google services if leaked.

This app uses a plain API key (not OAuth), because it only ever reads **public**
files — anything restricted to "Anyone with the link" or fully public. It never
accesses private files, never writes, and never needs a user to sign in.

## 2. Prepare your Google Drive folder

1. In Google Drive, create one top-level folder. This is your **root folder** —
   every subfolder inside it becomes a "category" in the app.
2. For each category, create a subfolder (e.g. `Tutorials`, `Vlogs`,
   `Documentaries`).
3. Drop video files (`.mp4`, `.mkv`, `.mov`, `.webm`) directly into each
   category subfolder.
4. **Sharing**: right-click the root folder → **Share → General access →
   Anyone with the link → Viewer**. Sharing the root folder this way also
   covers everything inside it.
5. Get your **root folder ID**: open the folder in Drive, copy the ID from the
   URL — `https://drive.google.com/drive/folders/`**`THIS_PART`**.

### Optional: category cover art
Drop an image named `thumbnail.jpg`, `thumbnail.png`, `cover.jpg`, or
`cover.png` inside a category subfolder to use it as that category's cover
image. Otherwise a default folder icon is shown.

### Optional: captions / subtitles
Caption files must share the video's base filename, with an optional language
code before the extension:

```
lecture-01.mp4
lecture-01.en.vtt      → English captions
lecture-01.fr.srt      → French captions (auto-converted to VTT on the fly)
```

If no language code is given, captions default to `en`. Multiple language
tracks are picked up automatically and exposed via the player's caption
language selector.

### Optional: file descriptions
Anything typed into a file's **Description** field in Drive's "File
information" panel becomes the video's description in the app, and is
searchable.

## 3. Local development

### Prerequisites
- Node.js 18+
- npm

### Install & run the backend

```bash
cd server
npm install
cp ../.env.example .env   # or create server/.env directly
# edit .env and set GOOGLE_API_KEY and ROOT_FOLDER_ID
npm run dev
```

The API proxy starts on `http://localhost:3001`.

### Install & run the frontend

```bash
cd client
npm install
npm run dev
```

The app starts on `http://localhost:5173` and proxies `/api/*` requests to
the backend automatically (configured in `vite.config.ts`).

Open `http://localhost:5173` in your browser — no login required.

## 4. Environment variables

| Variable | Description | Default |
|---|---|---|
| `GOOGLE_API_KEY` | Your Google Drive API key | — (required) |
| `ROOT_FOLDER_ID` | The Drive folder ID containing your categories | — (required) |
| `PORT` | Backend port | `3001` |
| `CACHE_TTL_CATEGORIES` | Seconds to cache the category list | `60` |
| `CACHE_TTL_VIDEOS` | Seconds to cache video listings | `30` |
| `CACHE_TTL_SEARCH` | Seconds to cache search results | `30` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window per IP | `200` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |

## 5. How it scales to hundreds of concurrent users

- **Server-side caching**: folder listings, video metadata, and search
  results are cached in-memory (`node-cache`) with short TTLs. A burst of 500
  simultaneous page loads results in roughly one Drive API call per unique
  resource, not 500.
- **HTTP cache headers**: `/api/categories` and `/api/videos` responses
  include `Cache-Control` headers so a CDN (Cloudflare, Vercel Edge, etc.) in
  front of the proxy can absorb most read traffic before it ever reaches your
  server.
- **Streaming, not downloading**: `/api/stream/:fileId` pipes the Drive
  download stream directly to the client — nothing touches server disk —
  and supports HTTP Range requests so seeking works and only the requested
  byte range is fetched.
- **Rate limiting**: general API routes are capped at 200 req/min/IP; the
  stream endpoint (the most expensive one) is capped separately at
  20 req/min/IP.
- **Frontend caching**: React Query keeps a 30s stale time and 5min garbage
  collection time, so navigating back to an already-visited category or
  video reuses cached data instantly instead of refetching.

## 6. Docker deployment

A `docker-compose.yml` at the repo root builds and runs both services:

```bash
cp .env.example .env
# edit .env with your GOOGLE_API_KEY and ROOT_FOLDER_ID
docker compose up --build -d
```

This starts:
- `server` — the Express proxy, on port `3001`
- `client` — an Nginx container serving the built React app on port `80`,
  proxying `/api/*` to the `server` container

Visit `http://localhost` once both containers are healthy.

To stop:

```bash
docker compose down
```

## 7. Project structure

```
/
├── server/              # Express proxy (Drive API, caching, streaming)
│   ├── index.js
│   ├── routes/
│   ├── services/
│   └── middleware/
├── client/               # React + TypeScript + Vite frontend
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── hooks/
│       ├── store/
│       └── lib/
├── .env.example
└── docker-compose.yml
```

## 8. Notes & limitations

- This app only reads publicly shared files — it never authenticates as a
  user and never writes to Drive.
- Google Drive API quotas apply (1000 requests / 100 seconds / user by
  default). The caching layer is designed to keep usage far below this even
  under load, but very large libraries with high traffic may need a longer
  cache TTL or a Redis-backed cache for multi-instance deployments.
- Video files are streamed as-is — there is no transcoding, so playback
  compatibility depends on the browser's native support for the source
  codec/container (MP4/H.264 has the broadest support).
