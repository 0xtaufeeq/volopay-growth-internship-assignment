import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { daysBefore, draftText, formatDate, formatMonth, hostOf, loadLatestResearch, parseCsv, toProspects } from "./research";

describe("csv parsing", () => {
  it("handles quotes, commas and line breaks inside a field", () => {
    const rows = parseCsv('a,b,c\n1,"two, with comma","say ""hi""\nnext line"\n');
    expect(rows).toEqual([
      ["a", "b", "c"],
      ["1", "two, with comma", 'say "hi"\nnext line'],
    ]);
  });

  it("ignores a byte-order mark and blank lines", () => {
    expect(parseCsv("﻿a,b\r\n\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("turns rows into objects keyed by the header", () => {
    const [p] = toProspects("rank,company\n1, Example Foods \n");
    expect(p.rank).toBe("1");
    expect(p.company).toBe("Example Foods");
  });
});

describe("dates and labels", () => {
  it("finds the start of the 120-day window", () => {
    expect(daysBefore("2026-12-11", 120)).toBe("2026-08-13");
  });

  it("formats dates and months for reading", () => {
    expect(formatDate("2026-11-19")).toBe("19 Nov 2026");
    expect(formatMonth("2026-12")).toBe("December 2026");
  });

  it("shortens a link to its site name", () => {
    expect(hostOf("https://www.example.org/a/b")).toBe("example.org");
  });
});

describe("the research file shown on the page", () => {
  const run = loadLatestResearch(join(__dirname, "..", ".."));

  it("loads the newest month", () => {
    expect(run).not.toBeNull();
    expect(run!.month).toMatch(/^\d{4}-\d{2}$/);
    expect(run!.rows.length).toBeGreaterThan(0);
    expect(run!.rows.length).toBeLessThanOrEqual(15);
  });

  it("is in rank order with a direct source for every trigger", () => {
    run!.rows.forEach((r, i) => {
      expect(Number(r.rank)).toBe(i + 1);
      expect(r.trigger_source_url).toMatch(/^https:\/\//);
    });
  });

  it("never names an unverified buyer and never states pain as fact", () => {
    for (const r of run!.rows) {
      if (r.buyer_status === "unverified") expect(r.buyer_name).toBe("");
      expect(r.unverified_pain_hypothesis).toMatch(/^Hypothesis:/);
    }
  });

  it("carries no email addresses", () => {
    const all = run!.rows.map((r) => Object.values(r).join(" ")).join(" ");
    expect(all).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  });
});

describe("the draft messages shown on the page", () => {
  const run = loadLatestResearch(join(__dirname, "..", ".."))!;
  const drafts = run.drafts!;
  const row = (company: string) => run.rows.find((r) => r.company === company);

  it("loads the drafts saved beside the research file", () => {
    expect(drafts).not.toBeNull();
    expect(drafts.firstTouches.length).toBeGreaterThan(0);
  });

  it("drafts only to groups that passed, and only to the person the research verified", () => {
    for (const d of drafts.firstTouches) {
      const r = row(d.company);
      expect(r, d.company + " is not in the research file").toBeDefined();
      expect(["eligible", "eligible_with_caveat"]).toContain(r!.eligibility);
      expect(r!.buyer_status).toBe("verified");
      expect(d.to).toBe(r!.buyer_name);
    }
  });

  it("has no draft for any group on hold", () => {
    const drafted = new Set(drafts.firstTouches.map((d) => d.company));
    for (const r of run.rows.filter((x) => x.eligibility === "hold")) expect(drafted.has(r.company)).toBe(false);
  });

  it("stores no email address or phone number", () => {
    const all = JSON.stringify(drafts);
    expect(all).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(all).not.toMatch(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/);
  });

  it("puts the subject line first when a draft is copied", () => {
    expect(draftText({ subject: "Hello", body: "Body" })).toBe("Subject: Hello\n\nBody");
    expect(draftText({ subject: "", body: "Body" })).toBe("Body");
  });
});
