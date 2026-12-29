import { cn } from "cn";
import { CalendarDays, ChartColumn, MapPin, Star, Users, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { useChampions } from "@/lib/useChampions";

interface SectionLink {
  to: string;
  title: string;
  text: string;
  Icon: LucideIcon;
  tone: string;
}

function sectionLinks(latestYear: string | undefined, championCount: number): SectionLink[] {
  return [
    {
      to: "/seasons",
      title: "All Seasons",
      text: `Every F1 championship from 1950${latestYear ? ` to ${latestYear}` : ""}. Race calendars, results, and standings.`,
      Icon: CalendarDays,
      tone: "bg-primary/10 text-primary",
    },
    {
      to: "/drivers",
      title: "All Drivers",
      text: "Search and filter 870+ drivers. Sort by name, nationality, or number. Pin favorites to compare.",
      Icon: Users,
      tone: "bg-sky-500/10 text-sky-400",
    },
    {
      to: "/greatest",
      title: "Greatest Drivers",
      text: `All ${championCount} World Champions ranked by titles, wins, podiums, poles, and win rate across eras.`,
      Icon: Star,
      tone: "bg-amber-500/10 text-amber-400",
    },
    {
      to: "/circuits",
      title: "Circuits",
      text: "All 78 circuits that have hosted a Grand Prix. Filter by country and active/historic status.",
      Icon: MapPin,
      tone: "bg-emerald-500/10 text-emerald-400",
    },
    {
      to: "/compare",
      title: "Compare Drivers",
      text: "Pin your favorite drivers and compare their career stats side by side.",
      Icon: ChartColumn,
      tone: "bg-purple-500/10 text-purple-400",
    },
  ];
}

export default function SectionLinks({ latestYear }: { latestYear?: string }) {
  const champions = useChampions();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sectionLinks(latestYear, champions.size).map(({ to, title, text, Icon, tone }) => (
        <Link key={to} to={to} className="group rounded-xl">
          <Card className="h-full transition-colors group-hover:border-primary/50">
            <CardContent>
              <div className={cn("mb-3 flex size-10 items-center justify-center rounded-lg", tone)}>
                <Icon className="size-5" />
              </div>
              <p className="text-lg font-bold transition-colors group-hover:text-primary">
                {title}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
