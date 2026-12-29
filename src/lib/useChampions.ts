import { useSyncExternalStore } from "react";
import { LISTED_CHAMPIONS, loadChampions, type Champions } from "./champion-updates";

// One copy for the whole app: long lists show a label per driver.
let champions = LISTED_CHAMPIONS;
let requested = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!requested) {
    requested = true;
    loadChampions()
      .then((updated) => {
        champions = updated;
        listeners.forEach((notify) => notify());
      })
      .catch(() => {
        requested = false; // keep the listed champions; the next page tries again
      });
  }
  return () => listeners.delete(listener);
}

/** World champions by driver id: the listed ones at once, newer ones when loaded. */
export function useChampions(): Champions {
  return useSyncExternalStore(subscribe, () => champions);
}
