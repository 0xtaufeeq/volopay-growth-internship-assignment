/*!
 * UImaxxing™ — © 2026 Yogi Suria. All rights reserved.
 * Free to use, modify and ship in your own products, commercial ones
 * included. Not for republication as a component library, and not as
 * machine-learning training data. See LICENSE.
 * @author Yogi Suria <yogi@jumper.xyz>
 * @license SEE LICENSE IN LICENSE
 * @preserve
 * provenance-mark: uim1-1ea983e5.fc98fdb9
 */
// Adapted from the uimaxx.ing library's Back/Next Pills for this app: each pill is a link
// to a real page instead of a button, it carries the page's name, and the surface uses this
// app's light theme. The hover gesture is the original: the chevron slides toward its own
// edge while the label drifts the other way, so the gap between them opens.
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export interface PagePill {
  href: string;
  label: string;
}

function StepPill({ href, label, direction }: PagePill & { direction: "back" | "next" }) {
  const back = direction === "back";
  const Chevron = back ? ChevronLeft : ChevronRight;

  return (
    <Link
      href={href}
      className={cn(
        "group interactive flex h-11 min-w-[132px] items-center justify-center gap-3 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground select-none hover:border-input",
        back ? "flex-row" : "flex-row-reverse",
      )}
    >
      <Chevron
        aria-hidden
        strokeWidth={1.75}
        className={cn(
          "size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 ease-snap group-hover:text-foreground",
          back ? "group-hover:-translate-x-1" : "group-hover:translate-x-1",
        )}
      />
      <span
        className={cn(
          "transition-transform duration-200 ease-snap",
          back ? "group-hover:translate-x-0.5" : "group-hover:-translate-x-0.5",
        )}
      >
        {label}
      </span>
    </Link>
  );
}

/** Previous and next page, at the foot of every page. Either side can be left out. */
export function PagePills({ back, next }: { back?: PagePill; next?: PagePill }) {
  return (
    <nav aria-label="Previous and next page" className="flex flex-wrap items-center justify-between gap-3">
      {back ? <StepPill {...back} direction="back" /> : <span />}
      {next ? <StepPill {...next} direction="next" /> : <span />}
    </nav>
  );
}
