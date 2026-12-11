import links from "@/content/links.json";
import { ExternalLink } from "@/components/site/external-link";

// The disclosure and the official references, on every page. Page links live in the header.
export function SiteFooter() {
  return (
    <footer className="border-t border-border" data-print="hide">
      <div className="mx-auto grid w-full max-w-[1080px] gap-8 px-5 py-10 text-sm md:grid-cols-[1.4fr_1fr] md:gap-16">
        <div className="max-w-sm text-muted-foreground">
          <p className="font-semibold text-foreground">Outlet Spend Readiness Check</p>
          <p className="mt-2">
            A private prototype built for a growth assignment. It is not an official Volopay product, and it sends
            nothing you type anywhere.
          </p>
        </div>

        <nav aria-label="Official Volopay pages">
          <h2 className="font-semibold">Official Volopay pages</h2>
          <ul className="mt-2 grid gap-0.5">
            {links.map((l) => (
              <li key={l.href}>
                <ExternalLink href={l.href}>{l.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
