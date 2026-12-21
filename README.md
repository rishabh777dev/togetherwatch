<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo.webp">
  <source media="(prefers-color-scheme: light)" srcset="public/logo.webp">
  <img alt="TogetherWatch" src="public/logo.webp" width="120">
</picture>

# TogetherWatch

**Movies, TV, anime, and watch parties — together in one cinematic experience.**

[![Live Demo](https://img.shields.io/badge/Live-Demo-E50914?style=for-the-badge&logo=vercel&logoColor=white)](https://togetherwatchit.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![PWA](https://img.shields.io/badge/PWA-Installable-7C3AED?style=for-the-badge)](https://web.dev/progressive-web-apps/)

[Open the app](https://togetherwatchit.vercel.app) · [Create a room](https://togetherwatchit.vercel.app/room/create) · [Browse](https://togetherwatchit.vercel.app/browse)

</div>

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/home-hero.jpg" alt="TogetherWatch home feed" />
    </td>
    <td width="50%">
      <img src="docs/screenshots/movie-details.jpg" alt="Movie and TV details" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/theater-player.jpg" alt="Cinema player" />
    </td>
    <td width="50%">
      <img src="docs/screenshots/watch-party-room.png" alt="TogetherWatch party room" />
    </td>
  </tr>
</table>

<details>
<summary>More screenshots</summary>

![Top 10 and trending](docs/screenshots/top10-trending.jpg)

![Actor filmography](docs/screenshots/actor-filmography.jpg)

</details>

---

## Features

- **Streaming discovery** — Browse trending, popular, top-rated, upcoming, and regional movies and TV shows.
- **Anime discovery** — Explore trending anime through the AniList integration.
- **Rich media pages** — Trailers, cast, ratings, biographies, seasons, episodes, and recommendations.
- **Watch Together rooms** — Share a room code, chat live, react, manage presence, and synchronize playback.
- **Hybrid playback sync** — Uses PeerJS WebRTC when available, with Supabase Realtime as a fallback.
- **Multiple sources** — Switch between 10 configured streaming providers with remembered preferences.
- **Continue Watching** — Resume saved progress in the browser and, when signed in, from Supabase-backed watch history.
- **PWA support** — Install TogetherWatch on supported devices and run it as a standalone app.
- **Watchlists** — Save favorites from media pages for quick access later.

## Tech stack

| Area | Technology |
| --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS, custom animations and glass effects |
| State | Zustand |
| Data | Supabase Auth and PostgreSQL |
| Realtime | Supabase Realtime Broadcast and PeerJS |
| Media metadata | TMDB API, OMDb API, AniList GraphQL |
| Icons | Lucide React |
| Hosting | Vercel |

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm
- A Supabase project
- A TMDB API key

### 1. Clone and install

```bash
git clone https://github.com/rishabh777dev/togetherwatch.git
cd togetherwatch
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env.local
```

Set the required values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_TMDB_API_KEY=your-tmdb-api-key
```

Optional integrations:

```env
OMDB_API_KEY=your-omdb-api-key
NEXT_PUBLIC_OMDB_API_KEY=your-omdb-api-key
NEXT_PUBLIC_GD_KEY=your-google-drive-mirror-key
CRON_SECRET=your-cron-secret
TMDB_API_KEY=your-server-side-tmdb-api-key
```

### 3. Initialize Supabase

1. Open the Supabase SQL Editor.
2. Run [`schema.sql`](schema.sql).
3. Confirm the `rooms`, `messages`, `watch_progress`, and `watchlist` tables are enabled.
4. Use the included RLS policies and Realtime publication settings as part of the setup.

### 4. Start the app

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |

---

## How watch-party sync works

```mermaid
sequenceDiagram
    actor Host
    participant Client as TogetherWatch
    participant Transport as PeerJS / Supabase
    actor Guests

    Host->>Client: Create or join a room
    Client->>Transport: Register presence and room state
    Guests->>Transport: Join with the room code
    Host->>Client: Play, pause, or seek
    Client->>Transport: Broadcast playback state
    Transport-->>Guests: Deliver synchronized state
```

The room UI uses the same playback state for play, pause, seek, and resync actions. When PeerJS is active, it carries room updates directly over WebRTC; Supabase Broadcast remains available as a fallback.

## Deployment

Deploy directly on Vercel or any platform that supports Next.js.

Add the Supabase, TMDB, and optional integration variables to the deployment environment, then run:

```bash
npm run build
npm run start
```

The repository includes `vercel.json` and a PWA service worker. Service-worker registration is enabled in production builds.

## Project structure

```text
src/
├── app/          App Router pages and API routes
├── components/   Reusable UI and watch-room components
├── lib/          API, Supabase, progress, and player helpers
└── store/        Client-side Zustand stores
```

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a focused feature branch.
3. Run `npm run lint` and `npm run build`.
4. Open a pull request with screenshots for UI changes.

## Disclaimer

TogetherWatch is a media discovery and synchronization interface. Streaming availability and content are provided by third-party sources and may change without notice.

---

<div align="center">

Built for watching together.

</div>
