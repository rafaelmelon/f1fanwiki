# F1 Wiki

## What This Project Is

A public Formula 1 reference site: seasons, races, drivers, constructors and
circuits from 1950 to today. It is a static React app plus one Vercel function
that shares the data API's answers between visitors. No database, no accounts, no
environment variables.

## Spec

The project spec lives in `docs/SPEC.md`: what the site does, its acceptance
criteria and how data flows. Keep it a snapshot of what is true now, not a history.

## Checks

```bash
npx tsc -b        # type check
npm run lint
npm test          # Vitest, about 5 seconds
npm run build
```

Test names start with the criterion they guard (`AC-FONE-023 ...`). Tests never
call the real API.

## Where Things Are

| Path | Content |
|------|---------|
| `api/f1.ts` | Vercel function: allowed queries, cache times |
| `src/lib/fetch-api.ts` | Every data request: shared cache first, then the API directly |
| `src/lib/api.ts`, `api-profiles.ts`, `season-points.ts` | One function per kind of data |
| `src/lib/champions.ts`, `constructor-champions.ts`, `greatest.ts` | Stored champions and figures up to 2026 |
| `src/lib/champion-updates.ts`, `greatest-updates.ts` | Later seasons, added from the API |
| `src/components/ui` | Component kit (shadcn/ui, copied in) |
| `src/pages` | One file per route; the routes are in `src/main.tsx` |

## Rules That Are Easy To Break

- **New API query:** add it to `ALLOWED_PATHS` in `api/f1.ts` and to its test.
  Without that the function rejects it, and every visitor asks the API directly
  without anyone noticing.
- **Rate limit:** the API accepts 4 requests per second and 500 per hour from one
  address. Count the requests a page makes, and space out manual checks by a second
  or more.
- **Lists:** the API returns 30 rows by default and 100 at most. Use `fetchAll`.
- **Seasons end late:** a sprint updates the standings the day before the last race.
  Use the helpers in `champion-updates.ts` to decide whether a season is over.
- **Ids mislead:** `hill` is Graham, `rosberg` is Nico, `keke_rosberg` is Keke and
  `mario_andretti` is Mario. Old teams have one id per engine (`lotus-climax`,
  `team_lotus`).
- **Poles:** count `/grid/1/results`. `/qualifying/1` includes sessions the driver
  did not win.
- **Shared cars:** in the 1950s two drivers could share a result, and the API's
  totals for a constructor count it twice.
- **Components:** build pages with the kit; lint rejects raw buttons, inputs,
  selects and tables elsewhere. `npm run dev` shows every piece at `/dev/ui`.

## Deploy

Every push to `main` goes live on Vercel. Work on a branch and open a pull request.
