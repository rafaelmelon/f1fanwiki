import { useState, useEffect } from "react";
import { cn } from "cn";
import { Menu } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPinnedDrivers, FAVORITES_EVENT, STORAGE_KEY } from "@/lib/favorites";

const links = [
  { to: "/", label: "Home" },
  { to: "/race", label: "Race Weekend" },
  { to: "/seasons", label: "Seasons" },
  { to: "/drivers", label: "Drivers" },
  { to: "/greatest", label: "Greatest" },
  { to: "/circuits", label: "Circuits" },
  { to: "/compare", label: "Compare" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [pinnedCount, setPinnedCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const update = () => setPinnedCount(getPinnedDrivers().length);
    update();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) update();
    };
    window.addEventListener("storage", handleStorage); // cross-tab
    window.addEventListener(FAVORITES_EVENT, update); // same-tab
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(FAVORITES_EVENT, update);
    };
  }, []);

  const renderLink = (
    { to, label }: { to: string; label: string },
    { className, onClick }: { className?: string; onClick?: () => void } = {}
  ) => (
    <Button
      key={to}
      asChild
      variant="ghost"
      size="sm"
      className={cn(
        pathname === to ? "bg-accent text-accent-foreground" : "text-muted-foreground",
        className
      )}
    >
      <Link to={to} onClick={onClick} aria-current={pathname === to ? "page" : undefined}>
        {label}
        {to === "/compare" && pinnedCount > 0 && (
          <Badge className="h-4 min-w-4 px-1 text-[10px]">{pinnedCount}</Badge>
        )}
      </Link>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5">
        <Link to="/" className="text-xl font-bold tracking-tight">
          <span className="text-primary">F1</span> Wiki
        </Link>

        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {links.map((l) => renderLink(l))}
        </nav>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined}>
            <SheetHeader>
              <SheetTitle>Menu</SheetTitle>
            </SheetHeader>
            <nav aria-label="Main" className="flex flex-col gap-1 px-2">
              {links.map((l) =>
                renderLink(l, {
                  className: "h-11 justify-start text-base",
                  // Also closes when the link is the current page.
                  onClick: () => setMenuOpen(false),
                })
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
