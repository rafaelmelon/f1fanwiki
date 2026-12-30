import { waitForTurn } from "../src/lib/rate-limit.js";

/**
 * Vercel function that asks the F1 data API on behalf of the app, so that
 * Vercel's cache can share each answer between visitors.
 *
 * GET /api/f1?path=/2025/results.json&limit=100&offset=0
 */
const UPSTREAM = "https://api.jolpi.ca/ergast/f1";
const UPSTREAM_TIMEOUT_MS = 8000;
/** The API requires an app name and version, and blocks default ones with a 403. */
const USER_AGENT = "F1FanWiki/1.0";

const YEAR = "(?:19|20)\\d{2}";
const ROUND = "\\d{1,2}";
const ID = "[A-Za-z0-9_-]{1,40}";

/** The queries the app makes. Anything else is rejected. */
const ALLOWED_PATHS = [
  "/(?:seasons|drivers|circuits)\\.json",
  "/current/(?:drivers|circuits)\\.json",
  `/${YEAR}\\.json`,
  `/${YEAR}/(?:driverStandings|constructorStandings|results|sprint)\\.json`,
  `/${YEAR}/${ROUND}\\.json`,
  `/${YEAR}/${ROUND}/(?:results|qualifying|sprint|pitstops)\\.json`,
  `/drivers/${ID}\\.json`,
  `/drivers/${ID}/(?:seasons|results|results/[123]|grid/1/results)\\.json`,
  `/constructors/${ID}\\.json`,
  `/constructors/${ID}/(?:seasons|results/[123]|grid/1/results)\\.json`,
  `/current/constructors/${ID}/drivers\\.json`,
  `/circuits/${ID}\\.json`,
  `/circuits/${ID}/results/1\\.json`,
].map((pattern) => new RegExp(`^${pattern}$`));

const ALLOWED_PARAMS: Record<string, RegExp> = {
  limit: /^(?:0|100)$/,
  offset: /^(?:0|[1-9]\d?00)$/,
};

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long the shared cache keeps an answer, by how often it can change. */
function cacheControl(path: string): string {
  const year = /^\/(\d{4})[/.]/.exec(path)?.[1];
  let fresh = 30 * MINUTE; // full lists and career totals
  let stale = 30 * MINUTE;
  if (year && Number(year) < new Date().getUTCFullYear()) {
    fresh = DAY;
    stale = 7 * DAY;
  } else if (year) {
    fresh = 2 * MINUTE;
    stale = 2 * MINUTE;
  }
  // stale-if-error keeps the site working while the data API is down.
  return `public, max-age=0, s-maxage=${fresh}, stale-while-revalidate=${stale}, stale-if-error=${DAY}`;
}

function failure(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** The address to ask, or null when the app would never make this query. */
function upstreamUrl(params: URLSearchParams): string | null {
  const path = params.get("path") ?? "";
  if (!ALLOWED_PATHS.some((allowed) => allowed.test(path))) return null;

  const query = new URLSearchParams();
  for (const [name, value] of params) {
    if (name === "path") continue;
    if (query.has(name) || !ALLOWED_PARAMS[name]?.test(value)) return null;
    query.set(name, value);
  }
  return `${UPSTREAM}${path}${query.size > 0 ? `?${query}` : ""}`;
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const url = upstreamUrl(params);
  if (!url || params.getAll("path").length !== 1) return failure(400, "Unsupported query");

  await waitForTurn();
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) return failure(res.status === 429 ? 503 : 502, `Data API error: ${res.status}`);
    const body = await res.json();
    return Response.json(body, {
      headers: { "Cache-Control": cacheControl(params.get("path")!) },
    });
  } catch {
    return failure(502, "Data API unreachable");
  }
}
