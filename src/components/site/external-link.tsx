import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** A link to another site. Opens in a new tab and says so to screen readers. */
export function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-block py-1.5 text-primary underline decoration-primary/30 underline-offset-4 transition-colors duration-150 break-words hover:decoration-primary",
        className,
      )}
    >
      {children}
      {"\u00A0"}
      <ArrowUpRight aria-hidden strokeWidth={1.75} className="inline size-3.5 align-[-0.1em]" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
