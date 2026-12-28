import { useState } from "react";

export type SortDir = "asc" | "desc";

/**
 * Sort state of a table. Choosing the current column reverses it; choosing
 * another one starts in `firstDir`.
 */
export function useSort<K extends string>(
  initialKey: K,
  firstDir: SortDir = "asc",
  onChange?: () => void
) {
  const [sort, setSort] = useState<{ key: K; dir: SortDir }>({
    key: initialKey,
    dir: firstDir,
  });

  const headerProps = (key: K) => ({
    active: sort.key === key,
    dir: sort.dir,
    onSort: () => {
      setSort((s) => {
        if (s.key !== key) return { key, dir: firstDir };
        return { key, dir: s.dir === "asc" ? "desc" : "asc" };
      });
      onChange?.();
    },
  });

  return { sort, headerProps };
}
