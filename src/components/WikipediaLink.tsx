import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function WikipediaLink({ url }: { url: string }) {
  return (
    <Button asChild variant="link" className="mt-2 h-auto p-0 has-[>svg]:px-0">
      <a href={url} target="_blank" rel="noopener noreferrer">
        Wikipedia
        <ExternalLink className="size-3.5" />
      </a>
    </Button>
  );
}
