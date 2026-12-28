import { useState } from "react";
import { cn } from "cn";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isPinned, togglePin, type PinnedDriver } from "@/lib/favorites";

export default function PinButton({
  driver,
  onToggle,
}: {
  driver: PinnedDriver;
  onToggle?: (pinned: boolean) => void;
}) {
  const [pinned, setPinned] = useState(() => isPinned(driver.driverId));

  const handleClick = () => {
    const nowPinned = togglePin(driver);
    setPinned(nowPinned);
    onToggle?.(nowPinned);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      onClick={handleClick}
      title={pinned ? "Remove from comparison" : "Add to comparison"}
      aria-label={`Pin ${driver.givenName} ${driver.familyName} to compare`}
      aria-pressed={pinned}
      className={cn(
        "text-muted-foreground hover:text-foreground",
        pinned &&
          "border-primary bg-primary/10 text-primary hover:text-primary dark:border-primary dark:bg-primary/10 dark:hover:bg-primary/20"
      )}
    >
      <Star className={cn(pinned && "fill-current")} />
      <span className="hidden sm:inline">{pinned ? "Pinned" : "Pin"}</span>
    </Button>
  );
}
