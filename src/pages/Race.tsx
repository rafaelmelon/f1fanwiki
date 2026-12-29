import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import { PitStopsTable, QualifyingTable, ResultsTable } from "@/components/race/ResultTables";
import SessionTimeline from "@/components/race/SessionTimeline";
import TextLink from "@/components/TextLink";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getPitStops,
  getQualifyingResults,
  getRace,
  getRaceResults,
  getSprintResults,
  invalidateCache,
} from "@/lib/api";
import { formatCountdown } from "@/lib/session-format";
import { getRaceSessions, getWeekendInfo } from "@/lib/sessions";
import type {
  PitStop,
  QualifyingResult,
  Race as RaceType,
  RaceResult,
  RaceWithResults,
} from "@/lib/types";
import { useClock } from "@/lib/useClock";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

const REFRESH_MS = 60_000;

type TabKey = "schedule" | "race" | "qualifying" | "sprint" | "pitstops";

export default function Race() {
  const { year, round } = useParams<{ year: string; round: string }>();
  const now = useClock(1000);
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: race, loading: rl, error: rerr } = useFetch<RaceType | null>(
    () => getRace(year!, round!),
    [year, round, refreshKey]
  );
  const { data: results } = useFetch<RaceWithResults | null>(
    () => getRaceResults(year!, round!),
    [year, round, refreshKey]
  );
  const { data: qualifying } = useFetch<QualifyingResult[]>(
    () => getQualifyingResults(year!, round!),
    [year, round, refreshKey]
  );
  const { data: sprint } = useFetch<RaceResult[]>(
    () => getSprintResults(year!, round!),
    [year, round, refreshKey]
  );
  const { data: pitstops } = useFetch<PitStop[]>(
    () => getPitStops(year!, round!),
    [year, round, refreshKey]
  );

  usePageTitle(race ? `${race.raceName} · ${year}` : "Race Weekend");

  const sessions = useMemo(() => (race ? getRaceSessions(race, now) : []), [race, now]);
  const weekend = useMemo(() => (race ? getWeekendInfo(race, now) : null), [race, now]);

  const hasRace = !!results?.Results?.length;
  const hasQuali = !!qualifying?.length;
  const hasSprint = !!sprint?.length;
  const hasPits = !!pitstops?.length;

  // Schedule rows that map to a results view the API actually publishes.
  const resultKeys = useMemo(() => {
    const keys = new Set<string>();
    if (hasRace) keys.add("race");
    if (hasQuali) keys.add("qualifying");
    if (hasSprint) keys.add("sprint");
    return keys;
  }, [hasRace, hasQuali, hasSprint]);

  // Auto-refresh data while the weekend is in progress.
  useEffect(() => {
    if (!weekend?.weekendActive || !year || !round) return;
    const id = setInterval(() => {
      invalidateCache(`/${year}/${round}`);
      setRefreshKey((k) => k + 1);
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [weekend?.weekendActive, year, round]);

  const [tab, setTab] = useState<TabKey>("schedule");
  const [tabTouched, setTabTouched] = useState(false);

  // Pick the most relevant default tab once data lands (unless the user chose).
  useEffect(() => {
    if (tabTouched) return;
    if (hasRace) setTab("race");
    else if (hasQuali) setTab("qualifying");
    else if (hasSprint) setTab("sprint");
    else setTab("schedule");
  }, [hasRace, hasQuali, hasSprint, tabTouched]);

  const tabs: { key: TabKey; label: string; show: boolean }[] = [
    { key: "schedule", label: "Schedule", show: true },
    { key: "race", label: "Race", show: hasRace },
    { key: "qualifying", label: "Qualifying", show: hasQuali },
    { key: "sprint", label: "Sprint", show: hasSprint },
    { key: "pitstops", label: "Pit Stops", show: hasPits },
  ];

  const selectTab = (key: string) => {
    setTab(key as TabKey);
    setTabTouched(true);
  };

  return (
    <div>
      <BackLink to={`/season/${year}`}>{year} Season</BackLink>

      {rerr && <ErrorMessage message={rerr} />}
      {rl && !race && <Loader />}

      {race && (
        <>
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold">{race.raceName}</h1>
              {weekend?.isLive && (
                <Badge className="uppercase">
                  <span className="size-2 animate-pulse rounded-full bg-white" />
                  {weekend.liveSession?.shortLabel} Live
                </Badge>
              )}
            </div>
            <p className="mt-1 text-muted-foreground">
              <TextLink to={`/circuit/${race.Circuit.circuitId}`}>
                {race.Circuit.circuitName}
              </TextLink>{" "}
              &middot; {race.Circuit.Location.locality},{" "}
              {race.Circuit.Location.country}
            </p>
            {weekend && !weekend.isLive && weekend.nextSession?.start && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
                <span className="text-muted-foreground">Next: {weekend.nextSession.label} in</span>
                <span className="font-semibold text-primary tabular-nums">
                  {formatCountdown(weekend.nextSession.start, now)}
                </span>
              </p>
            )}
          </div>

          <Tabs value={tab} onValueChange={selectTab} className="gap-6">
            <div className="overflow-x-auto">
              <TabsList aria-label="Weekend data">
                {tabs
                  .filter((t) => t.show)
                  .map((t) => (
                    <TabsTrigger key={t.key} value={t.key} className="px-3">
                      {t.label}
                    </TabsTrigger>
                  ))}
              </TabsList>
            </div>

            <TabsContent value="schedule">
              <SessionTimeline
                sessions={sessions}
                now={now}
                resultKeys={resultKeys}
                onSelect={selectTab}
              />
            </TabsContent>
            <TabsContent value="race">
              {results && hasRace && <ResultsTable results={results.Results} />}
            </TabsContent>
            <TabsContent value="qualifying">
              {qualifying && <QualifyingTable results={qualifying} />}
            </TabsContent>
            <TabsContent value="sprint">{sprint && <ResultsTable results={sprint} />}</TabsContent>
            <TabsContent value="pitstops">
              {pitstops && (
                <PitStopsTable
                  stops={pitstops}
                  drivers={results?.Results?.map((r) => r.Driver) ?? []}
                />
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
