# F1 Wiki

Personal Formula 1 reference app. Browse seasons, race results, driver stats, and championship standings from 1950 to present.

The **Race Weekend** view (`/race`) resolves the current or next Grand Prix, shows the full session schedule (practice, sprint, qualifying, race) with live status and countdowns in your local timezone, and surfaces race / qualifying / sprint / pit-stop data as the API publishes them — auto-refreshing while a session is in progress.

> Note: the Jolpica (Ergast) API publishes results after each session completes; it does not provide lap-by-lap live timing. The "live" indicators are derived from the official session schedule.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- [shadcn/ui](https://ui.shadcn.com) component kit, copied into `src/components/ui`
- React Router 7
- [Jolpica F1 API](https://api.jolpi.ca/ergast/f1/)

How it works and what it promises: [docs/SPEC.md](docs/SPEC.md). For contributors and AI agents: [AGENTS.md](AGENTS.md).

## Development

```bash
npm install
npm run dev
```

## Data

The app asks `api/f1.ts`, a Vercel function whose answers are cached for every visitor: a day for past seasons, 30 minutes for full lists and careers, 2 minutes for the current season. If it fails, the browser asks the Jolpica API directly. `npm run dev` runs the function too, without the shared cache.

Champions and their figures are stored up to 2026 (`src/lib/champions.ts`, `src/lib/greatest.ts`); later seasons are added from the API.

## Component kit

Pages are built with the kit in `src/components/ui`; a lint rule rejects raw buttons, inputs, selects and tables elsewhere. Run `npm run dev` and open `/dev/ui` to see every piece (development only). Colours live in `src/index.css`.

## Build

```bash
npm run build
npm run preview
```

## Test

```bash
npm test         # run once (Vitest)
npm run test:watch
```

## Deploy

Connected to Vercel for auto-deploy from `main`.
