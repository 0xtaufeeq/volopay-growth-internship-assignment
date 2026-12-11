import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import CopyButton from "@/components/CopyButton";
import { Code, DocCard, docCard } from "@/components/site/doc";
import { ExternalLink } from "@/components/site/external-link";
import { PageIntro } from "@/components/site/page-intro";
import { Reveal } from "@/components/site/reveal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { PagePills } from "@/components/uimaxxing/page-pills";
import {
  CHANNEL,
  WINDOW_DAYS,
  draftText,
  formatDate,
  formatMonth,
  hostOf,
  loadLatestResearch,
  type Draft,
  type Prospect,
} from "@/lib/research";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Prospect research | Outlet Spend Readiness Check",
};

const STATUS: Record<string, string> = {
  eligible: "Eligible",
  eligible_with_caveat: "Eligible, with a caveat",
  hold: "On hold",
  excluded: "Excluded",
};

const EVENT: Record<string, string> = {
  funding: "Funding",
  expansion: "Expansion",
  acquisition: "Change of ownership",
  "funding+expansion": "Funding and expansion",
};

const shell = "mx-auto w-full max-w-[780px] px-5 pb-24 pt-10 max-[420px]:px-3.5 max-[420px]:pt-7";
const term = "text-[0.8125rem] text-muted-foreground";

function isEligible(p: Prospect): boolean {
  return p.eligibility === "eligible" || p.eligibility === "eligible_with_caveat";
}

function sources(p: Prospect): { label: string; url: string }[] {
  const list = [
    { label: "trigger", url: p.trigger_source_url },
    { label: "buyer", url: p.buyer_source_url },
    { label: "outlet count", url: p.outlet_count_source_url },
  ].filter((s) => s.url);
  // The same page often backs more than one fact. Show each link once, with every fact it supports.
  const byUrl = new Map<string, string[]>();
  for (const s of list) byUrl.set(s.url, [...(byUrl.get(s.url) ?? []), s.label]);
  return [...byUrl.entries()].map(([url, labels]) => ({ url, label: labels.join(" and ") }));
}

function Fact({ name, children, wide }: { name: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn(wide && "sm:col-span-2")}>
      <dt className={term}>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** A message shown the way it would be pasted: who it is for, the subject, then the words. */
function Message({ channel, to, subject, body, note, label }: { channel: string; to: string; subject?: string; body: string; note?: string; label: string }) {
  return (
    <div className="rounded-[12px] border border-border bg-background p-4" data-draft>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-semibold">
            {CHANNEL[channel] ?? channel}
            {to && <span className="font-normal text-muted-foreground"> to {to}</span>}
          </p>
          {subject && (
            <p className="mt-0.5 text-sm">
              <span className="text-muted-foreground">Subject: </span>
              {subject}
            </p>
          )}
        </div>
        <CopyButton text={draftText({ subject, body })} label={label} />
      </div>
      <p className="mt-3 text-[0.9375rem] whitespace-pre-line">{body}</p>
      <p className={cn(term, "mt-3")}>Draft, not sent.{note ? " " + note : ""}</p>
    </div>
  );
}

function ProspectCard({ p, draft }: { p: Prospect; draft?: Draft }) {
  const days = Number(p.days_since_event);
  const headingId = "p-" + p.rank;
  return (
    <Reveal>
    <Card className={docCard} data-prospect>
      <article aria-labelledby={headingId}>
        <header className="flex items-start gap-3.5">
          <span aria-hidden="true" className="min-w-9 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.02em] text-muted-foreground tabular-nums">
            {p.rank}
          </span>
          <div>
            <h3 id={headingId} className="text-lg leading-snug font-semibold">
              <span className="sr-only">Rank {p.rank}: </span>
              {p.company}
            </h3>
            <p className={cn("mt-0.5 text-sm", isEligible(p) ? "text-foreground" : "text-muted-foreground")}>
              {STATUS[p.eligibility] ?? p.eligibility}. {p.eligibility_reason}
            </p>
          </div>
        </header>

        <p className="mt-4 text-[1.0625rem]">{p.verified_trigger}</p>
        <p className={cn(term, "mt-1.5")}>
          {EVENT[p.event_type] ?? p.event_type}, {formatDate(p.event_date)}. {days} {days === 1 ? "day" : "days"} before this run.
        </p>

        <dl className="mt-4 grid gap-x-6 gap-y-3.5 text-[0.9375rem] sm:grid-cols-2">
          <Fact name="Contact">
            {p.buyer_status === "verified" ? (
              <>
                <span className="font-semibold">{p.buyer_name}</span>
                <span className="block">{p.buyer_role}</span>
                <span className={cn(term, "block")}>
                  {draft ? "Reach by " + (CHANNEL[draft.channel] ?? draft.channel).toLowerCase() + ". " : ""}
                  Named on{" "}
                  <a href={p.buyer_source_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                    {hostOf(p.buyer_source_url)}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  .
                </span>
              </>
            ) : (
              <>
                No named person verified
                <span className={cn(term, "block")}>Find who owns finance before any outreach.</span>
              </>
            )}
          </Fact>
          <Fact name="Outlets">{p.outlet_count === "not stated" ? "Not stated in the sources read" : p.outlet_count}</Fact>
          <Fact name="Bengaluru connection">{p.bengaluru_connection}</Fact>
          <Fact name="Score">
            <span className="tabular-nums">
              {p.total_score} of 10 (freshness {p.freshness_score}, fit {p.fit_score})
            </span>
          </Fact>
          <Fact name="Next action" wide>
            {p.next_action}
          </Fact>
        </dl>

        <div className="mt-5">
          <h4 className="text-sm font-semibold">Draft first touch</h4>
          {draft ? (
            <div className="mt-2">
              <Message
                channel={draft.channel}
                to={draft.to}
                subject={draft.subject}
                body={draft.body}
                note={draft.note}
                label={"Copy the draft for " + p.company}
              />
            </div>
          ) : (
            <p className="mt-1 text-[0.9375rem] text-muted-foreground" data-no-draft>
              {isEligible(p)
                ? "No draft yet."
                : "No draft. This group is on hold, and a message should wait until the missing fact is verified."}
            </p>
          )}
        </div>

        <Collapsible className="mt-4 border-t border-border pt-2">
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" className="group/trigger -ml-2.5 h-11 gap-1.5 px-2.5 text-[0.9375rem] font-semibold">
              <ChevronRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform duration-200 ease-out group-data-[state=open]/trigger:rotate-90 motion-reduce:transition-none" />
              Evidence and checks
              <span className="sr-only"> for {p.company}</span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <dl className="mt-2 grid gap-3.5 text-[0.9375rem]">
              <Fact name="Verified fact">{p.verified_fact}</Fact>
              <Fact name="Pain, not verified">{p.unverified_pain_hypothesis}</Fact>
              <Fact name="Why this rank">{p.ranking_reason}</Fact>
              <Fact name="Brands">{p.brands}</Fact>
              <Fact name="Duplicate group check">{p.duplicate_group_check}</Fact>
              <Fact name="Franchise control">
                {p.franchise_control === "not stated" ? "Not stated in the sources read" : p.franchise_control}
              </Fact>
              <Fact name="Existing customer">
                {p.existing_customer_status === "unknown" ? "Unknown. No CRM was available for this run." : p.existing_customer_status}
              </Fact>
              <Fact name="Published">{formatDate(p.publication_date)}</Fact>
            </dl>
          </CollapsibleContent>
        </Collapsible>

        <ul className="mt-3 grid gap-0.5 border-t border-border pt-3 text-sm" data-sources>
          {sources(p).map((s) => (
            <li key={s.url}>
              <ExternalLink href={s.url}>{hostOf(s.url)}</ExternalLink>
              <span className="text-muted-foreground"> for the {s.label}</span>
            </li>
          ))}
        </ul>
      </article>
    </Card>
    </Reveal>
  );
}

export default function ResearchPage() {
  const run = loadLatestResearch();

  if (!run || run.rows.length === 0) {
    return (
      <main id="main" className={shell}>
        <PageIntro
          lines={["No research run yet"]}
          lede="Run the expansion trigger research skill. Its CSV shows up here once it is saved under the research folder and the app is rebuilt."
        />
        <div className="mt-10">
          <PagePills back={{ href: "/", label: "Readiness check" }} next={{ href: "/how-it-was-built", label: "Build notes" }} />
        </div>
      </main>
    );
  }

  const draftFor = new Map((run.drafts?.firstTouches ?? []).map((d) => [d.company, d]));
  const eligible = run.rows.filter(isEligible);
  const held = run.rows.filter((p) => !isEligible(p));
  const financeVerified = run.rows.filter((p) => p.buyer_is_finance_owner === "yes").length;

  const stats: [string, number][] = [
    ["Groups listed", run.rows.length],
    ["Eligible", eligible.length],
    ["On hold", held.length],
    ["Finance leader verified", financeVerified],
    ["Drafts ready", draftFor.size],
  ];

  return (
    <main id="main" className={shell}>
      <PageIntro
        className="mb-8"
        lines={["Restaurant groups with a", "reason to talk, " + formatMonth(run.month)]}
        lede={
          "Bengaluru-connected restaurant and café groups that announced funding or expansion in the last " +
          WINDOW_DAYS +
          " days. Every claim was checked on the page it came from."
        }
      />

      <div className="grid gap-5">
        <DocCard id="r-run" title="This run">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5" data-stats>
            {stats.map(([name, value]) => (
              <div key={name}>
                <dt className={term}>{name}</dt>
                <dd className="text-[2rem] leading-[1.15] font-semibold tracking-[-0.02em] tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p>
            The run was on {formatDate(run.checkedOn)} and covers events from {formatDate(run.windowStart)}.
          </p>
          <Collapsible className="border-t border-border pt-2">
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" className="group/trigger -ml-2.5 h-11 gap-1.5 px-2.5 text-[0.9375rem] font-semibold">
                <ChevronRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform duration-200 ease-out group-data-[state=open]/trigger:rotate-90 motion-reduce:transition-none" />
                How the ranking works
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-2 grid gap-3 text-sm text-muted-foreground">
                <p>
                  The score is freshness plus fit, out of 10, and a tie goes to the more recent event. Eligibility is
                  judged separately, so a group on hold can outrank an eligible one.
                </p>
                <p>
                  Freshness depends on the days between the event and the run. An event up to 30 days old scores 5, up
                  to 60 scores 4, up to 90 scores 3, and up to {WINDOW_DAYS} scores 2. Anything older is left out.
                </p>
                <p>
                  Fit is one point for each of five things, and only when a source confirms it. They are an outlet count
                  between 10 and 300, a Bengaluru headquarters, a trigger that commits to more outlets or new cities,
                  outlets run by the company (or franchise spend controlled by head office), and a named finance
                  leader.
                </p>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </DocCard>

        <section aria-labelledby="r-eligible" className="grid gap-4">
          <h2 id="r-eligible" className="mt-3 text-lg leading-snug font-semibold">
            Eligible ({eligible.length})
          </h2>
          {eligible.map((p) => (
            <ProspectCard key={p.rank} p={p} draft={draftFor.get(p.company)} />
          ))}
        </section>

        {held.length > 0 && (
          <section aria-labelledby="r-held" className="grid gap-4">
            <h2 id="r-held" className="mt-3 text-lg leading-snug font-semibold">
              On hold ({held.length})
            </h2>
            {held.map((p) => (
              <ProspectCard key={p.rank} p={p} draft={draftFor.get(p.company)} />
            ))}
          </section>
        )}

        {run.drafts && run.drafts.followUps.length > 0 && (
          <DocCard id="r-after" title="After the first touch">
            {run.drafts.followUps.map((f) => (
              <div key={f.title}>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mb-2 text-[0.9375rem] text-muted-foreground">{f.context}</p>
                <Message channel={f.channel} to={f.to} body={f.body} label={"Copy: " + f.title} />
              </div>
            ))}
          </DocCard>
        )}

        <DocCard id="r-file" title="Where this comes from">
          <p>
            This page reads <Code>research/{run.month}/prospects.csv</Code> and the drafts in{" "}
            <Code>research/{run.month}/drafts.json</Code> when the app is built. The candidates that
            were dropped, and every field that could not be verified, are in{" "}
            <Code>research/{run.month}/notes.md</Code> beside it. The steps for next month&apos;s run are on the{" "}
            <Link
              href="/how-it-was-built"
              className="text-primary underline decoration-primary/30 underline-offset-4 transition-colors duration-150 hover:decoration-primary"
            >
              build page
            </Link>
            .
          </p>
        </DocCard>
      </div>

      <div className="mt-10" data-print="hide">
        <PagePills back={{ href: "/", label: "Readiness check" }} next={{ href: "/how-it-was-built", label: "Build notes" }} />
      </div>
    </main>
  );
}
