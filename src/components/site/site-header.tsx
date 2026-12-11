import Link from "next/link";

import { BrandMark } from "@/components/site/brand-mark";
import { NavTabs } from "@/components/uimaxxing/nav-tabs";
import { PAGES } from "@/content/nav";

export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md" data-print="hide">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to the content
      </a>
      <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center justify-between gap-x-6 gap-y-0 px-5 py-2">
        <Link href="/" className="inline-flex h-11 items-center gap-2.5 text-[0.9375rem] font-semibold tracking-[-0.01em] sm:h-9">
          <BrandMark className="size-6" />
          Outlet Spend Check
        </Link>
        <NavTabs
          label="Pages"
          items={PAGES.map(({ href, short, team }) => ({ href, label: short, team }))}
          className="-mx-3.5 sm:mx-0"
        />
      </div>
      {/* How far down the page you are. Driven by the scroll position itself, with no script. */}
      <div aria-hidden className="scroll-progress" />
    </header>
  );
}
