import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import TextLink from "@/components/TextLink";

export default function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <TextLink
      to={to}
      className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground"
    >
      <ArrowLeft className="size-3.5" />
      {children}
    </TextLink>
  );
}
