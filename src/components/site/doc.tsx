import { Reveal } from "@/components/site/reveal";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

// The building blocks of the two reading pages. One card, one list and one table shape, used everywhere.

export const docCard = "gap-0 rounded-[16px] border border-border bg-card p-6 shadow-none ring-0 max-[420px]:p-[18px]";

export function DocCard({ id, title, children, className }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <Reveal>
      <Card className={cn(docCard, className)}>
        <section aria-labelledby={id}>
          <h2 id={id} className="text-lg leading-snug font-semibold tracking-[-0.005em]">
            {title}
          </h2>
          <div className="mt-3 grid gap-3 text-[0.9375rem]">{children}</div>
        </section>
      </Card>
    </Reveal>
  );
}

export function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="grid list-decimal gap-2.5 pl-5 marker:font-semibold marker:tabular-nums">
      {items.map((item, i) => (
        <li key={i} className="pl-1">
          {item}
        </li>
      ))}
    </ol>
  );
}

export function Dots({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-2 pl-5 marker:text-muted-foreground">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded-[5px] bg-muted px-1.5 py-0.5 font-mono text-[0.875em] [overflow-wrap:anywhere]">{children}</code>;
}

/**
 * A two-column table. On a phone each row stacks, with the first cell as its heading,
 * because two narrow columns of prose are harder to read than one wide one.
 */
export function Pairs({ head, rows }: { head: [string, string]; rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <>
      <dl className="grid sm:hidden">
        {rows.map(([a, b], i) => (
          <div key={i} className="border-b border-border py-3 first:pt-0 last:border-0 last:pb-0">
            <dt className="font-semibold">{a}</dt>
            <dd className="mt-1">{b}</dd>
          </div>
        ))}
      </dl>
      <Table className="hidden text-[0.9375rem] sm:table">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {head.map((h) => (
              <TableHead key={h} className="h-8 px-0 pr-4 text-[0.8125rem] font-semibold text-muted-foreground">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([a, b], i) => (
            <TableRow key={i} className="hover:bg-transparent">
              <TableCell className="w-[38%] px-0 py-2.5 pr-4 align-top whitespace-normal">{a}</TableCell>
              <TableCell className="px-0 py-2.5 align-top whitespace-normal">{b}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
