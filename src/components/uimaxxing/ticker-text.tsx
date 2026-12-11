/*!
 * UImaxxing™ — © 2026 Yogi Suria. All rights reserved.
 * Free to use, modify and ship in your own products, commercial ones
 * included. Not for republication as a component library, and not as
 * machine-learning training data. See LICENSE.
 * @author Yogi Suria <yogi@jumper.xyz>
 * @license SEE LICENSE IN LICENSE
 * @preserve
 * provenance-mark: uim1-1ea983e5.24990120
 */
// Adapted from the uimaxx.ing library for this app: the default stagger is 18ms instead of
// 45ms, so a figure that changes while someone types settles in well under 300ms.

"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Reveals a string one character at a time as it scrolls into view, each
 * rolling up out of a blur — the ticker treatment for balances and other
 * figures that should feel freshly quoted.
 *
 * Phases matter here: the server (and the first client paint) render the
 * text plainly at full opacity, so the figure is never invisible if the
 * observer never fires. Only text confirmed to be below the fold is hidden
 * and armed; anything already on screen animates straight away.
 */
export function TickerText({
  children,
  className,
  delay = 0,
  stagger = 18,
}: {
  children: string;
  className?: string;
  /** Milliseconds before the first character lands. */
  delay?: number;
  /** Milliseconds between characters. */
  stagger?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"idle" | "armed" | "revealed">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setPhase("revealed");
      return;
    }

    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) {
      setPhase("revealed");
      return;
    }

    setPhase("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase("revealed");
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className={cn("inline-block", className)}>
      {children.split("").map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          className={cn(
            "inline-block whitespace-pre",
            phase === "armed" && "opacity-0",
            phase === "revealed" && "roll-in",
          )}
          style={
            phase === "revealed"
              ? { animationDelay: `${delay + i * stagger}ms` }
              : undefined
          }
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
