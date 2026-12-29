/** Requests per second the F1 data API accepts from one address. */
const MAX_PER_SECOND = 4;

/** Start times of the latest requests, including those still waiting their turn. */
let recentStarts: number[] = [];

/** Waits until starting a request keeps us within MAX_PER_SECOND. */
export async function waitForTurn(): Promise<void> {
  const now = performance.now();
  const oldest = recentStarts.length < MAX_PER_SECOND ? 0 : recentStarts[0] + 1000;
  const start = Math.max(now, oldest);
  recentStarts = [...recentStarts, start].slice(-MAX_PER_SECOND);
  if (start > now) await new Promise((resolve) => setTimeout(resolve, start - now));
}
