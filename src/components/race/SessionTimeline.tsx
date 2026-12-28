import { ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCountdown, formatSessionTime } from "@/lib/session-format";
import type { WeekendSession } from "@/lib/sessions";

function StatusDot({ status }: { status: WeekendSession["status"] }) {
  return (
    <span className="relative flex size-2.5">
      {status === "live" && (
        <span className="absolute size-full animate-ping rounded-full bg-primary opacity-75" />
      )}
      <span
        className={cn(
          "relative size-full rounded-full",
          status === "live" && "bg-primary",
          status === "done" && "bg-emerald-500",
          status === "upcoming" && "border bg-card"
        )}
      />
    </span>
  );
}

function SessionRow({
  session,
  now,
  onSelect,
}: {
  session: WeekendSession;
  now: Date;
  /** Opens the results; absent while there are none. */
  onSelect?: () => void;
}) {
  const content = (
    <>
      <span className="flex items-center gap-3">
        <StatusDot status={session.status} />
        <span className={session.status === "done" ? "text-muted-foreground" : "font-medium"}>
          {session.label}
        </span>
        {session.status === "live" && <Badge className="uppercase">Live</Badge>}
      </span>
      <span className="flex items-center gap-2 text-right text-muted-foreground">
        {session.status === "upcoming" && session.start ? (
          <span className="tabular-nums">in {formatCountdown(session.start, now)}</span>
        ) : (
          <span>{formatSessionTime(session.start)}</span>
        )}
        {onSelect && (
          <span className="inline-flex items-center gap-0.5 text-xs text-primary">
            Results
            <ChevronRight className="size-3" />
          </span>
        )}
      </span>
    </>
  );
  const rowClass = "flex w-full items-center justify-between gap-3 px-3 py-2 text-sm";

  if (onSelect) {
    return (
      <li>
        <Button
          type="button"
          variant="ghost"
          onClick={onSelect}
          className={cn(rowClass, "h-auto text-left font-normal whitespace-normal")}
        >
          {content}
        </Button>
      </li>
    );
  }

  return (
    <li className={cn(rowClass, "rounded-md", session.status === "live" && "bg-primary/10")}>
      {content}
    </li>
  );
}

export default function SessionTimeline({
  sessions,
  now,
  resultKeys,
  onSelect,
}: {
  sessions: WeekendSession[];
  now: Date;
  resultKeys: Set<string>;
  onSelect: (key: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Weekend Schedule</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1">
          {sessions.map((s) => (
            <SessionRow
              key={s.key}
              session={s}
              now={now}
              onSelect={resultKeys.has(s.key) ? () => onSelect(s.key) : undefined}
            />
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Times shown in your local timezone. Live windows are estimated from start times. Click a
          session with published results to open them; practice timing isn't provided by the API.
        </p>
      </CardContent>
    </Card>
  );
}
