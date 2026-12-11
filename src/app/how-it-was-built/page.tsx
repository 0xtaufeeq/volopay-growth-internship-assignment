import type { Metadata } from "next";
import Link from "next/link";

import CopyButton from "@/components/CopyButton";
import { Code, Dots, DocCard, Pairs, Steps } from "@/components/site/doc";
import { PageIntro } from "@/components/site/page-intro";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PagePills } from "@/components/uimaxxing/page-pills";
import { FIELDS, FORMULAS, fmtInt } from "@/lib/calc";
import {
  BUILD_STEPS,
  CHANGES,
  COMMANDS,
  COMPONENTS,
  CORRECTIONS,
  EXAMPLE_REQUESTS,
  LIMITATIONS,
  MONTHLY,
  PROMPTS,
  TESTED,
} from "@/content/runbook";

export const metadata: Metadata = {
  title: "Build notes | Outlet Spend Readiness Check",
};

const link = "text-primary underline decoration-primary/30 underline-offset-4 transition-colors duration-150 hover:decoration-primary";

export default function HowItWasBuilt() {
  return (
    <main id="main" className="mx-auto w-full max-w-[780px] px-5 pb-24 pt-10 max-[420px]:px-3.5 max-[420px]:pt-7">
      <PageIntro
        className="mb-8"
        lines={["How Claude built this,", "and how to run it again"]}
        lede="This is Task 2 of the Volopay growth assignment, the first step of the plan. It was built with Claude Code and no engineers."
      />

      <div className="grid gap-5">
        <DocCard id="d-steps" title="How Claude was made to do it">
          <Steps items={BUILD_STEPS} />
        </DocCard>

        <DocCard id="d-prompts" title="The prompts, word for word">
          {PROMPTS.map((p) => (
            <div key={p.title} className="mt-2 first:mt-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">{p.title}</h3>
                <CopyButton text={p.text} label={"Copy " + p.title} />
              </div>
              <pre
                tabIndex={0}
                className="mt-2 max-h-80 overflow-auto rounded-[8px] border border-border bg-background p-3 font-sans text-sm whitespace-pre-wrap [overflow-wrap:anywhere]"
              >
                {p.text}
              </pre>
            </div>
          ))}
        </DocCard>

        <DocCard id="d-run" title="Run it again">
          <p>Open a terminal in the project folder.</p>
          <Pairs head={["Command", "What it does"]} rows={COMMANDS.map((c) => [<Code key={c.cmd}>{c.cmd}</Code>, c.what])} />
        </DocCard>

        <DocCard id="d-monthly" title="Each month">
          <Steps items={MONTHLY} />
        </DocCard>

        <DocCard id="d-research" title="Optional: monthly prospect research">
          <p>
            A second skill, at <Code>.claude/skills/expansion-trigger-research/SKILL.md</Code>, finds Bengaluru-connected
            restaurant and café groups with a dated funding or expansion announcement in the last 120 days. It checks
            each one at its source, ranks them and saves a CSV. It sends nothing and collects no contact details, and
            it leaves the tool&apos;s formulas alone.
          </p>
          <Steps
            items={[
              "Open Claude Code in the project folder and say “run the expansion trigger research for this month”.",
              <>
                Check the file it saves with <Code>npm run research:check -- research/YYYY-MM/prospects.csv</Code>
              </>,
              "Rebuild the app. The research page picks up the newest month by itself.",
            ]}
          />
          <p>
            <Link href="/research" className={link}>
              See the latest research run
            </Link>
          </p>
        </DocCard>

        <DocCard id="d-change" title="Change it with Claude">
          <p>
            Open Claude Code in the project folder and say what you want in plain words. The project carries a skill at{" "}
            <Code>.claude/skills/outlet-spend-check/SKILL.md</Code> that gives Claude the rules: no invented benchmarks,
            no savings claims, test after every change, and look at it in a browser. Requests like these work as
            written.
          </p>
          <Dots items={EXAMPLE_REQUESTS} />
          <Pairs head={["To", "Edit"]} rows={CHANGES.map((c) => [c.want, <Code key={c.want}>{c.where}</Code>])} />
        </DocCard>

        <DocCard id="d-components" title="What the screens are made of">
          <Pairs head={["Source", "Used for"]} rows={COMPONENTS.map((c) => [c.source, c.use])} />
        </DocCard>

        <DocCard id="d-formulas" title="Formulas and input rules">
          <Steps items={FORMULAS} />
          <Table className="text-[0.9375rem]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {["Input", "Allowed", "Default"].map((h) => (
                  <TableHead key={h} className="h-8 px-0 pr-4 text-[0.8125rem] font-semibold text-muted-foreground">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {FIELDS.map((f) => (
                <TableRow key={f.id} className="hover:bg-transparent">
                  <TableCell className="min-w-[11rem] px-0 py-2.5 pr-4 whitespace-normal">{f.label}</TableCell>
                  <TableCell className="px-0 py-2.5 pr-4 tabular-nums">
                    {f.integer ? "Whole number, " : "Number, "}
                    {fmtInt(f.min)} to {fmtInt(f.max)}
                  </TableCell>
                  <TableCell className="px-0 py-2.5 tabular-nums">{f.def === "" ? "Blank" : f.def}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p>
            Only digits and one decimal point are accepted. Signs, commas, exponents and units are rejected with a
            message. While any input is invalid the estimate is paused, so a partial result is never shown.
          </p>
        </DocCard>

        <DocCard id="d-tests" title="What was tested">
          <Dots
            items={TESTED.map((t) => (
              <>
                <strong className="font-semibold">{t.what}.</strong> {t.how}
              </>
            ))}
          />
        </DocCard>

        <DocCard id="d-wrong" title="Where Claude got it wrong">
          <Pairs head={["What was wrong", "What was done"]} rows={CORRECTIONS.map((c) => [c.wrong, c.fix])} />
        </DocCard>

        <DocCard id="d-limits" title="Limitations">
          <Dots items={LIMITATIONS} />
        </DocCard>
      </div>

      <div className="mt-10" data-print="hide">
        <PagePills back={{ href: "/research", label: "Prospect research" }} />
      </div>
    </main>
  );
}
