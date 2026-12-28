import { cn } from "cn";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";
import type { SortDir } from "@/lib/useSort";

interface SortableHeaderProps {
  label: string;
  active: boolean;
  dir: SortDir;
  onSort: () => void;
  className?: string;
  align?: "left" | "right";
}

/** A table header with a real button, so it works with the keyboard and announces its order. */
export default function SortableHeader({
  label,
  active,
  dir,
  onSort,
  className,
  align = "left",
}: SortableHeaderProps) {
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <TableHead
      className={cn("px-1", align === "right" && "text-right", className)}
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onSort}
        className={cn("px-2 has-[>svg]:px-2", active && "text-foreground")}
      >
        {label}
        <Icon className={cn("size-3", active ? "text-primary" : "hidden opacity-40 sm:block")} />
      </Button>
    </TableHead>
  );
}
