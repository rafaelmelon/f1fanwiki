import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { axisTicks, spreadLabels } from "@/lib/chart-scale";
import { formatPoints, type SeasonPoints } from "@/lib/season-points";

/** Checked for colour-blind readers against the card background, in this order. */
const COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
export const CHART_SERIES = COLORS.length;

/** Least distance between two end labels, in % of the chart's height. */
const LABEL_GAP = 7;
const ROUND_LABELS = 6;

const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  Home: -Infinity,
  End: Infinity,
};

/** Lines of running points. `points` holds the leading drivers, best first. */
export default function PointsChart({ points }: { points: SeasonPoints }) {
  const { rounds, drivers } = points;
  const last = rounds.length - 1;
  const [selected, setSelected] = useState(last);

  const ticks = axisTicks(Math.max(...drivers.map((d) => d.totals[last])));
  const top = ticks[ticks.length - 1];
  const x = (index: number) => (last === 0 ? 100 : (index / last) * 100);
  const y = (value: number) => 100 - (value / top) * 100;

  const ends = drivers.map((d) => y(d.totals[last]));
  const labels = spreadLabels(ends, LABEL_GAP);
  const every = Math.ceil(rounds.length / ROUND_LABELS);

  const select = (index: number) => setSelected(Math.min(last, Math.max(0, index)));

  const followPointer = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width > 0) select(Math.round(((e.clientX - box.left) / box.width) * last));
  };

  const followKeys = (e: KeyboardEvent) => {
    const step = KEY_STEPS[e.key];
    if (step === undefined) return;
    e.preventDefault();
    select(selected + step);
  };

  const { round, raceName } = rounds[selected];
  const readout = drivers.map((d) => ({
    name: `${d.driver.givenName} ${d.driver.familyName}`,
    points: formatPoints(d.totals[selected]),
  }));

  return (
    <div>
      <p className="text-sm text-muted-foreground">
        After round {round}: <span className="text-foreground">{raceName}</span>
      </p>
      <ul className="mt-2 mb-5 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {readout.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-0.5 w-4 shrink-0" style={{ backgroundColor: COLORS[i] }} />
            <span className="text-muted-foreground">{d.name}</span>
            <span className="ml-auto font-semibold tabular-nums">{d.points}</span>
          </li>
        ))}
      </ul>

      <div className="relative mr-14 mb-9 ml-8 h-64 sm:h-80">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute -left-8 w-6 -translate-y-1/2 text-right text-xs text-muted-foreground tabular-nums"
            style={{ top: `${y(tick)}%` }}
          >
            {tick}
          </span>
        ))}

        <div
          role="slider"
          tabIndex={0}
          aria-label="Round"
          aria-valuemin={1}
          aria-valuemax={rounds.length}
          aria-valuenow={selected + 1}
          aria-valuetext={`${raceName}: ${readout.map((d) => `${d.name} ${d.points}`).join(", ")}`}
          onPointerMove={followPointer}
          onPointerDown={followPointer}
          onPointerLeave={(e) => e.pointerType === "mouse" && select(last)}
          onKeyDown={followKeys}
          className="absolute inset-0 touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="size-full overflow-visible"
            aria-hidden="true"
          >
            {ticks.map((tick) => (
              <line
                key={tick}
                x1={0}
                x2={100}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-border"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <line
              x1={x(selected)}
              x2={x(selected)}
              y1={0}
              y2={100}
              className="stroke-muted-foreground"
              vectorEffect="non-scaling-stroke"
            />
            {/* The champion is drawn last, on top. */}
            {drivers.map((_, i) => drivers.length - 1 - i).map((i) => (
              <polyline
                key={drivers[i].driver.driverId}
                points={drivers[i].totals.map((t, r) => `${x(r)},${y(t)}`).join(" ")}
                fill="none"
                stroke={COLORS[i]}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {drivers.map((d, i) => (
            <span
              key={d.driver.driverId}
              className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-card"
              style={{
                left: `${x(selected)}%`,
                top: `${y(d.totals[selected])}%`,
                backgroundColor: COLORS[i],
              }}
            />
          ))}
        </div>

        {/* Thin connectors: labels move apart when two drivers finish close. */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute left-full ml-1.5 h-full w-3 overflow-visible"
          aria-hidden="true"
        >
          {drivers.map((d, i) => (
            <line
              key={d.driver.driverId}
              x1={0}
              x2={100}
              y1={ends[i]}
              y2={labels[i]}
              stroke={COLORS[i]}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {drivers.map((d, i) => (
          <span
            key={d.driver.driverId}
            aria-hidden="true"
            className="absolute left-full ml-6 -translate-y-1/2 text-xs font-medium"
            style={{ top: `${labels[i]}%` }}
          >
            {d.code}
          </span>
        ))}

        {rounds.map(
          (r, i) =>
            (last - i) % every === 0 && (
              <span
                key={r.round}
                className="absolute top-full mt-2 -translate-x-1/2 text-xs text-muted-foreground tabular-nums"
                style={{ left: `${x(i)}%` }}
              >
                {r.round}
              </span>
            )
        )}
      </div>
    </div>
  );
}
