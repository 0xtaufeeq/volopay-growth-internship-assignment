/*!
 * UImaxxing™ — © 2026 Yogi Suria. All rights reserved.
 * Free to use, modify and ship in your own products, commercial ones
 * included. Not for republication as a component library, and not as
 * machine-learning training data. See LICENSE.
 * @author Yogi Suria <yogi@jumper.xyz>
 * @license SEE LICENSE IN LICENSE
 * @preserve
 * provenance-mark: uim1-1ea983e5.07832284
 */
// Adapted from the uimaxx.ing library's Tabs (pill variant) for this app: the items are
// links instead of buttons, the active item comes from the current address instead of
// internal state, and the colours use this app's light theme tokens.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  /** Team pages sit after a divider, apart from the product page. */
  team?: boolean;
}

export function NavTabs({ items, className, label }: { items: NavItem[]; className?: string; label: string }) {
  const pathname = usePathname();
  const firstTeam = items.findIndex((i) => i.team);

  return (
    <nav aria-label={label} className={cn("flex items-center gap-1", className)}>
      {items.map((item, index) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <span key={item.href} className="flex items-center gap-1">
            {index === firstTeam && index > 0 && <span aria-hidden className="mx-1.5 h-4 w-px bg-border" />}
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "interactive inline-flex h-11 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap sm:h-9",
                active ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
