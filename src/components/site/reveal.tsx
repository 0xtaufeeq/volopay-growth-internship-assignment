"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Fades and lifts its children into place the first time they scroll into view.
 *
 * The server and the first paint render the content fully visible, so it can never be
 * stuck hidden if this script does not run. Only content that is below the fold when the
 * page becomes interactive is hidden and armed. It plays once and then stays put.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** Milliseconds to wait, for staggering siblings. Keep it under 100 between items. */
  delay?: number;
  as?: "div" | "section" | "li";
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  // One ref serves all three tags; they share everything this component uses.
  const Comp = Tag as "div";
  const [phase, setPhase] = useState<"idle" | "armed" | "in">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.92) return; // already on screen: leave it alone

    setPhase("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase("in");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Comp
      ref={ref}
      data-reveal={phase}
      style={delay ? ({ "--reveal-delay": delay + "ms" } as React.CSSProperties) : undefined}
      className={cn("reveal", className)}
    >
      {children}
    </Comp>
  );
}
