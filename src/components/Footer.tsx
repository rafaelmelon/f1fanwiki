import type { ReactNode } from "react";

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 transition-colors hover:text-primary"
    >
      {children}
    </a>
  );
}

/** Credits the data source, as its licence requires. */
export default function Footer() {
  return (
    <footer className="mt-auto border-t">
      <p className="mx-auto max-w-5xl px-4 py-6 text-xs text-muted-foreground">
        Data from the{" "}
        <ExternalLink href="https://github.com/jolpica/jolpica-f1">Jolpica F1 API</ExternalLink>,
        licensed{" "}
        <ExternalLink href="https://creativecommons.org/licenses/by-nc-sa/4.0/">
          CC BY-NC-SA 4.0
        </ExternalLink>
        , with some totals calculated by this site. Driver photos from{" "}
        <ExternalLink href="https://en.wikipedia.org">Wikipedia</ExternalLink>.
      </p>
    </footer>
  );
}
