"use client";

// The interactive check, laid out as three steps: your outlets, three controls, a next step.
// All numbers come from src/lib/calc.ts; this file only draws them.
// Nothing typed here is stored or sent anywhere.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronRight, CircleAlert, CircleCheck, CircleHelp, Copy, RotateCcw } from "lucide-react";

import { ExternalLink } from "@/components/site/external-link";
import { Reveal } from "@/components/site/reveal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TickerText } from "@/components/uimaxxing/ticker-text";
import links from "@/content/links.json";
import { copyText } from "@/lib/copy";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";
import {
  DEFAULT_ANSWERS,
  DEFAULT_RAWS,
  FIELDS,
  FORMULAS,
  assumptions,
  barScale,
  buildSummary,
  compute,
  fmtHours,
  fmtINR,
  fmtInt,
  parseAll,
  plural,
  recommend,
  scenarioLine,
  workedSteps,
  type Answer,
  type Answers,
  type ControlId,
  type FieldId,
  type Parsed,
  type Raws,
  type Touched,
} from "@/lib/calc";

const OPTIONS: { value: Answer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "Unsure" },
];

// How far each slider travels. The text box beside it still accepts the full range,
// so a group larger than the slider's end can type its number.
const SLIDERS: Partial<Record<FieldId, { max: number; step: number }>> = {
  current: { max: 300, step: 1 },
  additional: { max: 100, step: 1 },
  perOutlet: { max: 500, step: 5 },
  minutes: { max: 30, step: 0.5 },
};

const UNITS: Record<FieldId, string> = {
  current: "outlets",
  additional: "outlets",
  perOutlet: "purchases",
  minutes: "minutes",
  cost: "₹ an hour",
};

// The Volopay feature that relates to each control. Shown as a possible fit, never as a claim.
const FIT: Record<ControlId, { name: string; text: string }> = {
  limits: { name: "Spend limits", text: "Set a limit on each card, so an outlet cannot overspend." },
  approvals: { name: "Approvals", text: "A purchase needs a yes before the money goes out." },
  receipts: { name: "Expense visibility", text: "See every outlet's spending and receipts in one place." },
};

const card = "gap-0 rounded-[16px] border border-border bg-card p-6 shadow-none ring-0 max-[420px]:p-[18px]";
const fine = "text-[0.8125rem] text-muted-foreground";

function signedHours(h: number): string {
  return (h > 0 ? "+" : "") + fmtHours(h);
}

// What a screen reader hears after the figures change.
function liveMessage(parsed: Parsed): string {
  if (!parsed.valid) return "Result paused. Some numbers need fixing.";
  const r = compute(parsed.values);
  return (
    "Result updated. Extra work: " +
    fmtHours(r.incMonthlyHours) +
    " " +
    plural(r.incMonthlyHours, "hour", "hours") +
    " a month, " +
    fmtHours(r.incAnnualHours) +
    " a year."
  );
}

/** The latest value once it has stopped changing. Lets the headline animate once per change, not once per drag tick. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

function StepHeading({ n, id, title }: { n: number; id: string; title: string }) {
  return (
    <h2 id={id} className="max-w-[44rem] text-[clamp(1.375rem,1.15rem+1vw,1.75rem)] leading-tight font-semibold tracking-[-0.02em]">
      <span aria-hidden="true" className="mr-3 text-muted-foreground tabular-nums">
        {n}
      </span>
      <span className="sr-only">Step {n}: </span>
      {title}
    </h2>
  );
}

function Bar({ name, value, share, tone }: { name: string; value: string; share: number; tone: "today" | "projected" }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{name}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn("bar-fill h-full rounded-full", tone === "today" ? "bg-chart-1" : "bg-chart-2")}
          style={{ "--p": share } as CSSProperties}
        />
      </div>
    </li>
  );
}

function ReferenceLinks({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  return (
    <ul className={cn("grid gap-0.5", className)}>
      {links.map((l) => (
        <li key={l.href}>
          <ExternalLink href={l.href} className={linkClassName}>
            {l.label}
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}

export default function ReadinessCheck() {
  const [raws, setRaws] = useState<Raws>(DEFAULT_RAWS);
  const [touched, setTouched] = useState<Touched>({});
  const [blurred, setBlurred] = useState<Touched>({});
  const [answers, setAnswers] = useState<Answers>(DEFAULT_ANSWERS);
  const [copied, setCopied] = useState<"idle" | "done" | "blocked">("idle");
  const [live, setLive] = useState("");
  const [showJump, setShowJump] = useState(false);
  // The shortcut bar stays away until something has been changed. Before that there is no new result to jump to.
  const [interacted, setInteracted] = useState(false);

  const inputRefs = useRef<Partial<Record<FieldId, HTMLInputElement | null>>>({});
  const resultsRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnnounced = useRef<string | null>(null);
  // True between an arrow-key press and the focus move it causes, so arrows select like a radio group.
  const arrowMove = useRef(false);
  const { ref: barsRef, seen: barsSeen } = useInView<HTMLElement>();

  const parsed = useMemo(() => parseAll(raws), [raws]);
  const results = parsed.valid ? compute(parsed.values) : null;
  const rec = recommend(answers);
  const summary = buildSummary(parsed, touched, answers);
  const liveMsg = liveMessage(parsed);

  const heroValue = results ? signedHours(results.incMonthlyHours) : "";
  const heroUnit = results ? plural(results.incMonthlyHours, "hour", "hours") + " a month" : "";
  const settledHero = useSettled(heroValue, 170);

  // Announce new figures to screen readers, but only after typing pauses.
  useEffect(() => {
    if (lastAnnounced.current === null || lastAnnounced.current === liveMsg) {
      lastAnnounced.current = liveMsg;
      return;
    }
    lastAnnounced.current = liveMsg;
    const t = setTimeout(() => setLive(liveMsg), 700);
    return () => clearTimeout(t);
  }, [liveMsg]);

  // Small screens: show a shortcut to the result while the result card is off screen.
  useEffect(() => {
    const el = resultsRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) setShowJump(!en.isIntersecting);
      },
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  function setField(id: FieldId, value: string) {
    setRaws((prev) => ({ ...prev, [id]: value }));
    setTouched((prev) => ({ ...prev, [id]: true }));
    setInteracted(true);
  }

  function reset() {
    setRaws(DEFAULT_RAWS);
    setTouched({});
    setBlurred({});
    setAnswers(DEFAULT_ANSWERS);
    setCopied("idle");
    setInteracted(false);
    lastAnnounced.current = liveMessage(parseAll(DEFAULT_RAWS));
    setLive("Everything is back to the example numbers.");
    inputRefs.current.current?.focus();
  }

  async function copySummary() {
    const ok = await copyText(summary);
    setCopied(ok ? "done" : "blocked");
    if (copyTimer.current) clearTimeout(copyTimer.current);
    if (ok) copyTimer.current = setTimeout(() => setCopied("idle"), 2500);
  }

  function jumpToResults(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const target = resultsRef.current;
    if (!target) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  }

  const invalidFields = FIELDS.filter((f) => parsed.errors[f.id]);
  const scale = results ? barScale(results.currentHours, results.projectedHours) : { today: 0, projected: 0 };
  const steps = parsed.valid && results ? workedSteps(parsed.values, results) : [];

  let heroCaption = "";
  if (parsed.valid && results) {
    const v = parsed.values;
    if (results.incMonthlyHours > 0) {
      heroCaption =
        fmtInt(v.additional) +
        " new " +
        plural(v.additional, "outlet means", "outlets mean") +
        " about this much more time checking purchases.";
    } else if (v.additional === 0) {
      heroCaption = "You are not opening any new outlets, so there is no extra work.";
    } else {
      heroCaption = "With these numbers there is nothing to check, so there is no extra work.";
    }
  }

  const jumpVisible = showJump && interacted;
  const copyLabel = copied === "done" ? "Copied" : "Copy my results";
  const CopyIcon = copied === "done" ? Check : Copy;

  return (
    <>
      {/* Step 1: numbers in, hours out */}
      <section id="calculator" aria-labelledby="h-step1" className="scroll-mt-24">
        <StepHeading n={1} id="h-step1" title="Tell us about your outlets" />

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
          <div className="grid min-w-0 content-start gap-4">
            <Card className={card}>
              <form noValidate autoComplete="off" aria-labelledby="h-step1" onSubmit={(e) => e.preventDefault()} className="grid gap-6">
                {FIELDS.map((f) => {
                  const err = parsed.errors[f.id];
                  // An empty field is only flagged once you leave it, so typing is not interrupted.
                  const showError = Boolean(err) && (raws[f.id].trim() !== "" || Boolean(blurred[f.id]));
                  const slider = SLIDERS[f.id];
                  const n = Number(raws[f.id]);
                  const sliderValue = slider && Number.isFinite(n) && raws[f.id].trim() !== "" ? Math.min(Math.max(n, f.min), slider.max) : f.min;
                  return (
                    <div key={f.id}>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
                        <div className="min-w-0">
                          <Label htmlFor={"f-" + f.id} className="block text-[0.9375rem] leading-snug font-semibold">
                            {f.label}
                          </Label>
                          {f.hint && (
                            <p id={"h-" + f.id} className={cn(fine, "mt-0.5")}>
                              {f.hint}
                            </p>
                          )}
                        </div>
                        <div className="relative w-full shrink-0 sm:w-[10.5rem]">
                          <Input
                            id={"f-" + f.id}
                            name={f.id}
                            type="text"
                            inputMode={f.integer ? "numeric" : "decimal"}
                            value={raws[f.id]}
                            aria-required={f.required || undefined}
                            aria-invalid={showError || undefined}
                            aria-describedby={[f.hint ? "h-" + f.id : "", "u-" + f.id, showError ? "e-" + f.id : ""].filter(Boolean).join(" ")}
                            className="h-11 rounded-[10px] bg-card pr-[5.75rem] pl-3 text-base font-semibold tabular-nums md:text-base"
                            ref={(el) => {
                              inputRefs.current[f.id] = el;
                            }}
                            onChange={(e) => setField(f.id, e.target.value)}
                            onBlur={() => setBlurred((prev) => ({ ...prev, [f.id]: true }))}
                          />
                          <span id={"u-" + f.id} className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
                            {UNITS[f.id]}
                          </span>
                        </div>
                      </div>
                      {slider && (
                        <Slider
                          className="mt-3.5"
                          min={f.min}
                          max={slider.max}
                          step={slider.step}
                          value={[sliderValue]}
                          thumbLabel={f.label + ", slider"}
                          onValueChange={([v]) => setField(f.id, String(v))}
                        />
                      )}
                      {showError && (
                        <p id={"e-" + f.id} className="mt-2 text-[0.8125rem] font-semibold text-destructive">
                          {err}
                        </p>
                      )}
                    </div>
                  );
                })}
              </form>
            </Card>

            <Button type="button" variant="ghost" size="touch" className="justify-self-start text-muted-foreground hover:text-foreground" onClick={reset}>
              <RotateCcw aria-hidden strokeWidth={1.75} className="size-4" />
              Start again with the example numbers
            </Button>
          </div>

          <Card className={cn(card, "lg:sticky lg:top-20")} id="results" tabIndex={-1} ref={resultsRef} role="region" aria-labelledby="h-results">
            <h3 id="h-results" className="text-[0.9375rem] font-semibold">
              Extra work for your finance team
            </h3>
            <p className={cn(fine, "mt-0.5")} data-scenario>
              {scenarioLine(touched)}
            </p>

            {!parsed.valid && (
              <div className="mt-5 rounded-[10px] bg-muted p-4" data-paused>
                <p className="font-semibold">Fix these numbers to see the result:</p>
                <ul className="mt-1.5 list-disc pl-5 text-[0.9375rem]">
                  {invalidFields.map((f) => (
                    <li key={f.id}>
                      <a
                        href={"#f-" + f.id}
                        className="text-primary underline underline-offset-4"
                        onClick={(e) => {
                          e.preventDefault();
                          inputRefs.current[f.id]?.focus();
                        }}
                      >
                        {f.label}
                      </a>
                      : {parsed.errors[f.id]}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {parsed.valid && results && (
              <>
                <div className="mt-4" data-hero>
                  <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="sr-only">
                      {heroValue} {heroUnit}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[clamp(3.25rem,2.3rem+4.6vw,5rem)] leading-none font-semibold tracking-[-0.04em] tabular-nums"
                    >
                      {/* While a slider is moving the number just updates. Once it settles, the digits roll in once. */}
                      {settledHero === heroValue ? <TickerText key={heroValue}>{heroValue}</TickerText> : heroValue}
                    </span>
                    <span aria-hidden="true" className="text-xl font-semibold whitespace-nowrap">
                      {heroUnit}
                    </span>
                  </p>
                  <p className="mt-2.5 max-w-[30rem] text-muted-foreground">{heroCaption}</p>
                </div>

                <figure className="mt-7" ref={barsRef}>
                  <figcaption className="text-sm font-semibold">Hours spent checking purchases each month</figcaption>
                  <ul className="mt-3 grid gap-3.5" data-bars>
                    <Bar
                      tone="today"
                      share={barsSeen ? scale.today : 0}
                      name={"Today, " + fmtInt(parsed.values.current) + " " + plural(parsed.values.current, "outlet", "outlets")}
                      value={fmtHours(results.currentHours) + " " + plural(results.currentHours, "hour", "hours")}
                    />
                    <Bar
                      tone="projected"
                      share={barsSeen ? scale.projected : 0}
                      name={"After opening, " + fmtInt(results.projectedOutlets) + " " + plural(results.projectedOutlets, "outlet", "outlets")}
                      value={fmtHours(results.projectedHours) + " " + plural(results.projectedHours, "hour", "hours")}
                    />
                  </ul>
                </figure>

                <dl className="mt-6 border-t border-border text-[0.9375rem]" data-extra>
                  <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
                    <dt>Purchases to check each month</dt>
                    <dd className="text-right font-semibold tabular-nums">
                      {fmtInt(results.currentTx)}
                      <span className="sr-only"> today, </span>
                      <span aria-hidden="true" className="px-1.5 font-normal text-muted-foreground">
                        →
                      </span>
                      {fmtInt(results.projectedTx)}
                      <span className="sr-only"> after opening</span>
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
                    <dt>Extra hours each year</dt>
                    <dd className="text-right font-semibold tabular-nums">{fmtHours(results.incAnnualHours)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
                    <dt>Extra cost each month</dt>
                    {results.incMonthlyCost === null ? (
                      <dd className="text-right text-muted-foreground">Add an hourly cost to see this</dd>
                    ) : (
                      <dd className="text-right font-semibold tabular-nums">{fmtINR(results.incMonthlyCost)}</dd>
                    )}
                  </div>
                </dl>
                <p className={cn(fine, "mt-2.5")} data-fine>
                  An estimate of extra work, not a saving.
                </p>
              </>
            )}

            <Collapsible className="mt-5 border-t border-border pt-2">
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="group/trigger -ml-2.5 h-11 gap-1.5 px-2.5 text-[0.9375rem] font-semibold">
                  <ChevronRight
                    aria-hidden
                    strokeWidth={1.75}
                    className="size-4 transition-transform duration-200 ease-out group-data-[state=open]/trigger:rotate-90 motion-reduce:transition-none"
                  />
                  How this is worked out
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                {parsed.valid && results && (
                  <Table className="mt-2 text-sm tabular-nums" data-figures>
                    <caption className="sr-only">Today compared with after opening, per month</caption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="h-8 px-0">
                          <span className="sr-only">Measure</span>
                        </TableHead>
                        <TableHead className="h-8 px-0 pl-3 text-right text-[0.8125rem] font-semibold text-muted-foreground">Today</TableHead>
                        <TableHead className="h-8 px-0 pl-3 text-right text-[0.8125rem] font-semibold text-muted-foreground">After opening</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[
                        ["Outlets", fmtInt(parsed.values.current), fmtInt(results.projectedOutlets)],
                        ["Purchases to check each month", fmtInt(results.currentTx), fmtInt(results.projectedTx)],
                        ["Hours spent checking each month", fmtHours(results.currentHours), fmtHours(results.projectedHours)],
                      ].map(([label, now, next]) => (
                        <TableRow key={label} className="hover:bg-transparent">
                          <TableCell className="px-0 py-2 whitespace-normal">{label}</TableCell>
                          <TableCell className="px-0 py-2 pl-3 text-right">{now}</TableCell>
                          <TableCell className="px-0 py-2 pl-3 text-right">{next}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                <ol className="mt-4 grid list-decimal gap-2.5 pl-5 text-sm marker:text-muted-foreground" data-formulas>
                  {FORMULAS.map((formula, i) => (
                    <li key={formula}>
                      {formula}
                      {steps[i] && <span className="block text-muted-foreground tabular-nums">{steps[i]}</span>}
                    </li>
                  ))}
                </ol>
                {parsed.valid && results && (
                  <>
                    <h4 className="mt-4 text-sm font-semibold">What this assumes</h4>
                    <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-muted-foreground" data-assumptions>
                      {assumptions(parsed.values, results).map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                      <li>Figures on screen are rounded.</li>
                    </ul>
                  </>
                )}
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>
      </section>

      {/* Step 2: the three controls, answered and explained in place */}
      <section aria-labelledby="h-step2" className="mt-20 sm:mt-28">
        <Reveal>
          <StepHeading n={2} id="h-step2" title="Three quick questions about your outlets" />
        </Reveal>

        {rec.allYes && (
          <p className="mt-6 rounded-[12px] bg-muted px-4 py-3.5 font-semibold" data-allclear>
            {rec.message}
          </p>
        )}

        <ul className="mt-6 grid gap-5 md:grid-cols-3" data-recs>
          {rec.items.map((i, index) => {
            const StatusIcon = i.answer === "Yes" ? CircleCheck : i.answer === "No" ? CircleAlert : CircleHelp;
            const fit = FIT[i.id];
            return (
              <Reveal as="li" key={i.id} delay={index * 70} className="flex">
                <Card className={cn(card, "w-full")}>
                  <h3 id={"q-" + i.id} className="text-[0.9375rem] leading-snug font-semibold">
                    {i.question}
                  </h3>
                  <ToggleGroup
                    type="single"
                    value={answers[i.id]}
                    onValueChange={(v) => {
                      // Selecting the current answer again keeps it, so a question is never left blank.
                      if (v) setAnswers((prev) => ({ ...prev, [i.id]: v as Answer }));
                    }}
                    aria-labelledby={"q-" + i.id}
                    onKeyDownCapture={(e) => {
                      arrowMove.current = e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End";
                    }}
                    spacing={0}
                    className="mt-3 grid w-full grid-cols-3 gap-[3px] rounded-[10px] bg-muted p-[3px]"
                  >
                    {OPTIONS.map((o) => (
                      <ToggleGroupItem
                        key={o.value}
                        value={o.value}
                        onFocus={() => {
                          // Arrow keys move focus between the three answers. Select the one focus lands on,
                          // which is how a radio group behaves. Tabbing in does not change the answer.
                          if (!arrowMove.current) return;
                          arrowMove.current = false;
                          setAnswers((prev) => ({ ...prev, [i.id]: o.value }));
                        }}
                        className="h-11 w-full rounded-[7px] border border-transparent px-2 text-[0.9375rem] font-normal text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:border-input data-[state=on]:bg-card data-[state=on]:font-semibold data-[state=on]:text-foreground first:rounded-[7px] last:rounded-[7px]"
                      >
                        {o.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>

                  <div className="mt-4 flex items-start gap-2.5" data-rec>
                    <StatusIcon
                      aria-hidden
                      strokeWidth={1.75}
                      className={cn("mt-0.5 size-[1.125rem] shrink-0", i.answer === "Yes" ? "text-muted-foreground" : "text-primary")}
                    />
                    <div>
                      <p className={cn("text-[0.9375rem] leading-snug", i.answer === "Yes" ? "text-muted-foreground" : "font-semibold")}>
                        {i.action}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{i.why}</p>
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="border-t border-border pt-4">
                      <p className={fine}>How Volopay could help</p>
                      <p className="mt-0.5 text-[0.9375rem] font-semibold">{fit.name}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{fit.text}</p>
                    </div>
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </ul>
        <Reveal delay={120}>
          <p className="mt-5 max-w-[44rem] text-sm text-muted-foreground">
            These are your own answers, so this is not an audit. Volopay may or may not suit how you work.
          </p>
        </Reveal>
      </section>

      {/* Step 3: one clear next move */}
      <Reveal as="section" className="mt-20 sm:mt-28">
        <div
          aria-labelledby="h-step3"
          role="region"
          className="rounded-[22px] bg-primary px-6 py-10 text-primary-foreground sm:px-12 sm:py-14"
          style={{ "--ring": "#ffffff" } as CSSProperties}
        >
          <h2 id="h-step3" className="text-[clamp(1.625rem,1.2rem+2vw,2.5rem)] leading-[1.08] font-semibold tracking-[-0.025em]">
            <span aria-hidden="true" className="mr-3 text-primary-foreground/60 tabular-nums">
              3
            </span>
            <span className="sr-only">Step 3: </span>
            Talk it through with Volopay
          </h2>
          <p className="mt-4 max-w-[54ch] text-[1.0625rem] text-primary-foreground/85">
            Volopay helps companies set spending limits, approve purchases and see receipts in one place. Pick one
            everyday task, like an urgent purchase at an outlet, and walk through how it works for you today.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" size="touch" className="h-12 bg-white px-6 text-base text-primary hover:bg-white/90">
                  Talk to Volopay about one task
                </Button>
              </DialogTrigger>
              {/* Information only. This panel has no form and contacts nobody. */}
              <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-[16px] p-6 text-base duration-200 ease-out sm:max-w-[560px]">
                <DialogHeader className="gap-3 pr-8 text-left">
                  <DialogTitle className="text-xl leading-snug font-semibold">Talk to Volopay about one task</DialogTitle>
                  <DialogDescription className="text-base text-foreground">
                    This page sends nothing, so nobody at Volopay has seen your numbers. A conversation works best when
                    it is about one everyday task.
                  </DialogDescription>
                </DialogHeader>
                <h3 className="mt-5 text-[0.9375rem] font-semibold">Pick one task</h3>
                <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[0.9375rem]">
                  <li>An urgent purchase at an outlet, from asking, to paying, to filing the receipt</li>
                  <li>Setting up spending for a brand-new outlet</li>
                  <li>Getting receipts from outlet managers to finance</li>
                </ul>
                <h3 className="mt-5 text-[0.9375rem] font-semibold">What to bring</h3>
                <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[0.9375rem]">
                  <li>Your results from this page, if you want to share them</li>
                  <li>One recent example of that task, step by step</li>
                  <li>Who says yes to it today, and where the receipt ends up</li>
                </ul>
                <h3 className="mt-5 text-[0.9375rem] font-semibold">How to start</h3>
                <p className="mt-2 text-[0.9375rem]">
                  Reply to the person who shared this check with you, or use the contact options on Volopay&apos;s own
                  site.
                </p>
                <ReferenceLinks className="mt-2 text-[0.9375rem]" />
                <DialogFooter className="mt-5 sm:justify-start">
                  <DialogClose asChild>
                    <Button type="button" size="touch">
                      Close
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button
              type="button"
              variant="outline"
              size="touch"
              className="h-12 border-white/35 bg-transparent px-5 text-base text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
              onClick={copySummary}
              disabled={!parsed.valid}
            >
              <CopyIcon aria-hidden strokeWidth={1.75} className="size-4" />
              {copyLabel}
            </Button>
          </div>
          <p className="mt-3 min-h-5 text-sm text-primary-foreground/85" role="status" data-copy-status>
            {copied === "done" && "Your numbers and results are copied. Paste them into an email or a chat."}
            {copied === "blocked" && "This browser blocked the copy. Your results are below, so select them and copy by hand."}
          </p>
          {copied === "blocked" && (
            <>
              <Label htmlFor="summary" className="sr-only">
                Your results as plain text
              </Label>
              <Textarea
                id="summary"
                readOnly
                spellCheck={false}
                value={summary}
                onFocus={(e) => e.currentTarget.select()}
                className="mt-2 h-56 resize-y rounded-[10px] border-white/25 bg-white/10 p-3 text-sm leading-normal text-primary-foreground tabular-nums [field-sizing:fixed] md:text-sm"
              />
            </>
          )}

          <div className="mt-6 border-t border-white/20 pt-4 text-sm">
            <ReferenceLinks
              className="sm:flex sm:flex-wrap sm:gap-x-6"
              linkClassName="text-primary-foreground decoration-white/40 hover:decoration-white"
            />
          </div>
        </div>
      </Reveal>

      {/* Enters and leaves from the bottom edge, the same way each time. */}
      <a
        href="#results"
        onClick={jumpToResults}
        tabIndex={jumpVisible ? 0 : -1}
        aria-hidden={!jumpVisible}
        data-print="hide"
        data-jump
        className={cn(
          "fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-xl bg-foreground px-4 py-3 text-[0.9375rem] text-background tabular-nums no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-200 ease-out lg:hidden",
          jumpVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[calc(100%+1rem)] opacity-0",
        )}
      >
        <span>{results ? "Extra work: " + heroValue + " " + heroUnit : "Result paused"}</span>
        <strong className="font-semibold whitespace-nowrap">See results</strong>
      </a>

      <div className="sr-only" aria-live="polite">
        {live}
      </div>
    </>
  );
}
