import { cn } from "@/lib/utils";

/** The title block at the top of every page: one headline with a deliberate line break, a lede, and a note. */
export function PageIntro({
  lines,
  lede,
  note,
  className,
}: {
  /** The headline, one entry per line, so it never wraps by accident. */
  lines: string[];
  lede: string;
  note?: string;
  className?: string;
}) {
  return (
    <header className={cn("max-w-[46rem]", className)}>
      <h1 className="text-[clamp(1.75rem,1.3rem+2vw,2.5rem)] leading-[1.12] font-semibold tracking-[-0.02em]">
        {lines.map((line, i) => (
          <span key={line} className="rise-in block" style={{ "--rise-delay": i * 70 + "ms" } as React.CSSProperties}>
            {line}
            {i < lines.length - 1 && <span className="sr-only"> </span>}
          </span>
        ))}
      </h1>
      <p className="rise-in mt-3 text-[1.0625rem] text-muted-foreground" style={{ "--rise-delay": "150ms" } as React.CSSProperties}>
        {lede}
      </p>
      {note && (
        <p className="rise-in mt-4 text-sm text-muted-foreground" style={{ "--rise-delay": "230ms" } as React.CSSProperties}>
          {note}
        </p>
      )}
    </header>
  );
}
