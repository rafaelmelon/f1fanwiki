import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm">
      <Button variant="outline" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        <ChevronLeft />
        Previous
      </Button>
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="hidden sm:inline">Page</span>
        <Input
          type="number"
          aria-label="Page"
          min={1}
          max={totalPages}
          value={page}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (v >= 1 && v <= totalPages) onChange(v);
          }}
          className="h-8 w-16 text-center text-foreground"
        />
        <span>of {totalPages}</span>
      </div>
      <Button variant="outline" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Next
        <ChevronRight />
      </Button>
    </nav>
  );
}
