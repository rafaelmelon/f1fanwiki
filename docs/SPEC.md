# F1 Wiki

## Overview

A Formula 1 reference site for fans, live at https://f1fanwiki.vercel.app. The
interface is in English, with a single dark theme.

| Route | Content |
|-------|---------|
| `/` | Next race, current standings, links to every section |
| `/race` | Current or next race weekend |
| `/seasons`, `/season/:year` | Every season: calendar, points chart, both championships |
| `/season/:year/race/:round` | Schedule, race, sprint, qualifying and pit stops |
| `/drivers`, `/driver/:driverId` | Searchable list; career figures and seasons |
| `/constructor/:constructorId` | Titles, figures, current drivers and seasons |
| `/circuits`, `/circuit/:circuitId` | Searchable list; winners of every race and who has won most |
| `/greatest` | Every world champion, ranked by career figures |
| `/compare` | Pinned drivers side by side |

Pinned drivers are kept in the visitor's browser. Nothing about visitors is stored
elsewhere.

## Data

- **Source:** the [Jolpica F1 API](https://github.com/jolpica/jolpica-f1), successor
  of Ergast. Free for non-commercial use; the data is licensed CC BY-NC-SA 4.0. It
  publishes results after each session, with no live timing. Driver photos come from
  Wikipedia.
- **Shared cache:** the app asks `api/f1.ts`. Vercel keeps each answer for a day
  (past seasons), 30 minutes (full lists and careers) or 2 minutes (current season).
- **Fallback:** if the function fails or takes over 5 seconds, the browser asks the
  API directly, at most 4 requests per second, retrying when it is rate-limited.
- **In the browser:** answers are reused for 5 minutes. During a race weekend the
  race page refreshes every minute.
- **Stored figures:** champions and their career figures up to 2026 are in the code.
  Later seasons are added to them from the API.

## Acceptance criteria

### Data

- **AC-FONE-001** Lists are complete, whatever the API's page size: the 1953 driver
  standings have 108 entries.
- **AC-FONE-002** Every season from 1950 to 2026 has exactly one stored champion,
  under the API's own driver id.
- **AC-FONE-003** Before a new season has data, Home and Race Weekend show the latest
  season that has it, labelled with its real year. An error is never hidden this way.
- **AC-FONE-004** Direct requests stay within 4 per second. A rate-limited one is
  retried after 1, 2 and 4 seconds, and then shows a readable message.
- **AC-FONE-005** Driver photos load for names with accents and for ambiguous names.
- **AC-FONE-006** Production dependencies have no known vulnerabilities.

### Interface

- **AC-FONE-010** The kit provides button, card, table, tabs, select, input, badge,
  sheet, skeleton and alert, with the site's colours.
- **AC-FONE-011** Every page is built with the kit.
- **AC-FONE-012** Tabs, selects and the mobile menu work with the keyboard and expose
  the right roles.
- **AC-FONE-013** Lint rejects raw buttons, inputs, selects and tables outside the kit.
- **AC-FONE-044** Every page credits the data source and its licence.

### Shared cache and champions

- **AC-FONE-020** The function only accepts the queries the app makes, identifies
  itself to the API, and rejects anything else without calling it.
- **AC-FONE-021** Finished seasons are cached for at least a day and current data for
  minutes; errors are never cached.
- **AC-FONE-022** If the function fails in any way, the app asks the API directly.
- **AC-FONE-023** A season after 2026 adds its champion once its last race was on an
  earlier day and the standings belong to that round. A season in progress never does.
- **AC-FONE-024** Greatest Drivers adds the results of seasons after 2026 to the
  stored figures, and keeps the stored ones if the API fails.

### Constructors and circuits

- **AC-FONE-030** A constructor page shows titles, wins, podiums, poles, seasons and
  current drivers. A car shared by two drivers counts once.
- **AC-FONE-031** A circuit page lists the winner of every race held there with a link
  to it, and who has won most, saying how many more are tied.
- **AC-FONE-032** Standings, results, calendars and the circuits list link to them.
- **AC-FONE-033** Constructors' titles are stored from 1958 to 2026, and later ones
  are added like drivers' titles.
- **AC-FONE-034** An unknown constructor or circuit shows a clear message, and a failed
  request an error.

### Chart and comparison

- **AC-FONE-040** A season page charts the points of its five leading drivers after
  every race, sprints included.
- **AC-FONE-041** When the official standings differ from the points scored, the page
  gives the official ones. Until 1990 only each driver's best results counted.
- **AC-FONE-042** The chart can be read without colour and without a mouse: driver
  codes on the lines, arrow keys, and a table with the same figures.
- **AC-FONE-043** Compare shows races, wins, win percentage, podiums, poles and
  seasons, and highlights the best of each.

## Known limits

- Poles are starts from first on the grid. The stored figures of retired champions
  may differ slightly from that count.
- Race counts follow the API, which includes some entries that did not start.
- Old teams are split by engine, as in the API, so their titles are spread over
  several pages.
- The first visit to a season nobody has opened lately needs up to 11 requests. If the
  API is busy, that part of the page shows a notice.
