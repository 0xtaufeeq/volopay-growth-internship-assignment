"use client";

import { useEffect, useState } from "react";

/**
 * True once the element has been on screen. Used to start a one-off animation at the right moment.
 *
 * The ref is a callback, so if the element is removed and drawn again (the chart disappears
 * while a number is invalid), the new element is watched too. Once seen, it stays seen.
 */
export function useInView<T extends Element>() {
  const [node, setNode] = useState<T | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!node || seen) return;
    if (typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setSeen(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [node, seen]);

  return { ref: setNode, seen };
}
