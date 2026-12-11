import { ArrowDown } from "lucide-react";

import ReadinessCheck from "@/components/ReadinessCheck";
import { Button } from "@/components/ui/button";
import { PagePills } from "@/components/uimaxxing/page-pills";

const delay = (ms: number) => ({ "--rise-delay": ms + "ms" }) as React.CSSProperties;

export default function Home() {
  return (
    <main id="main" className="mx-auto w-full max-w-[1080px] px-5 pb-24 max-[420px]:px-3.5">
      <section aria-labelledby="h-hero" className="pt-14 pb-16 sm:pt-24 sm:pb-24">
        <h1 id="h-hero" className="text-[clamp(2.25rem,1.3rem+4.2vw,4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance">
          {/* Two set lines on a wide screen. On a phone the words flow and balance themselves. */}
          <span className="rise-in inline sm:block">See the extra finance work </span>
          <span className="rise-in inline sm:block" style={delay(70)}>
            your new outlets will create.
          </span>
        </h1>
        <p className="rise-in mt-6 max-w-[40rem] text-lg text-muted-foreground sm:text-xl" style={delay(150)}>
          Put in four numbers about your outlets. You get the extra hours your finance team will spend checking
          purchases each month.
        </p>
        <div className="rise-in mt-9" style={delay(230)}>
          <Button asChild size="touch" className="nudge-down h-12 px-6 text-base">
            <a href="#calculator">
              Enter your numbers
              <ArrowDown aria-hidden strokeWidth={1.75} className="size-4" />
            </a>
          </Button>
        </div>
      </section>

      <ReadinessCheck />

      <div className="mt-12" data-print="hide">
        <PagePills next={{ href: "/research", label: "Prospect research" }} />
      </div>
    </main>
  );
}
