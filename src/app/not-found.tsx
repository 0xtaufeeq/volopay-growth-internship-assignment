import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PAGES } from "@/content/nav";

// A mistyped address lands here instead of on a blank error, with a way back to every page.
export default function NotFound() {
  return (
    <main id="main" className="mx-auto w-full max-w-[780px] px-5 pb-24 pt-16">
      <h1 className="text-[clamp(1.75rem,1.3rem+2vw,2.5rem)] leading-[1.12] font-semibold tracking-[-0.02em]">
        That page doesn&apos;t exist
      </h1>
      <p className="mt-3 text-[1.0625rem] text-muted-foreground">
        The address may be mistyped, or the page may have moved. These are the pages that do exist.
      </p>
      <ul className="mt-8 flex flex-wrap gap-3">
        {PAGES.map((p, i) => (
          <li key={p.href}>
            <Button asChild size="touch" variant={i === 0 ? "default" : "outline"}>
              <Link href={p.href}>{p.label}</Link>
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}
