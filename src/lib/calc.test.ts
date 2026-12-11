import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import links from "@/content/links.json";
import {
  ALL_CLEAR,
  FIELDS,
  barScale,
  buildSummary,
  compute,
  fmtHours,
  fmtINR,
  parseAll,
  parseField,
  recommend,
  scenarioLine,
  workedSteps,
  type FieldId,
  type Results,
  type Values,
} from "./calc";

const V = (current: number, additional: number, perOutlet: number, minutes: number, cost: number | null = null): Values => ({
  current,
  additional,
  perOutlet,
  minutes,
  cost,
});
const field = (id: FieldId) => FIELDS.find((f) => f.id === id)!;
const rejected = (id: FieldId, raw: string) => parseField(raw, field(id)).ok === false;
const accepted = (id: FieldId, raw: string) => {
  const r = parseField(raw, field(id));
  return r.ok ? r.value : "rejected";
};
const allFinite = (r: Results) => Object.values(r).every((x) => x === null || Number.isFinite(x));

describe("formulas", () => {
  it("matches every formula at the illustrative defaults", () => {
    const r = compute(V(20, 5, 60, 3));
    expect(r.currentTx).toBe(1200); // 20 x 60
    expect(r.projectedTx).toBe(1500); // 25 x 60
    expect(r.currentHours).toBe(60); // 1200 x 3 / 60
    expect(r.projectedHours).toBe(75); // 1500 x 3 / 60
    expect(r.incMonthlyHours).toBe(15); // 75 - 60
    expect(r.incAnnualHours).toBe(180); // 15 x 12
    expect(r.incMonthlyCost).toBeNull(); // no staff cost, no cost figure
  });

  it("multiplies incremental hours by staff cost when one is entered", () => {
    expect(compute(V(20, 5, 60, 3, 500)).incMonthlyCost).toBe(7500);
  });

  it("treats a staff cost of 0 as provided", () => {
    expect(compute(V(20, 5, 60, 3, 0)).incMonthlyCost).toBe(0);
  });

  it("handles decimal minutes without floating-point noise", () => {
    expect(compute(V(20, 5, 60, 2.5)).currentHours).toBe(50);
    expect(compute(V(20, 5, 60, 0.1)).incMonthlyHours).toBe(0.5);
  });

  it("gives one outlet's worth of hours when one outlet is added", () => {
    expect(compute(V(1, 1, 30, 4)).incMonthlyHours).toBe(2);
  });

  it("checks a second scenario by hand: 40 outlets, 12 more, 85 transactions, 4.5 minutes, 650 an hour", () => {
    const r = compute(V(40, 12, 85, 4.5, 650));
    expect([r.currentTx, r.projectedTx]).toEqual([3400, 4420]);
    expect([r.currentHours, r.projectedHours]).toEqual([255, 331.5]);
    expect([r.incMonthlyHours, r.incAnnualHours, r.incMonthlyCost]).toEqual([76.5, 918, 49725]);
  });
});

// Hand-worked audit cases. The expected numbers were calculated outside this code.
describe("audit cases", () => {
  it("A: 20 outlets, 5 planned, 60 transactions, 3 minutes, 500 an hour", () => {
    const r = compute(V(20, 5, 60, 3, 500));
    expect([r.currentTx, r.projectedTx, r.currentHours, r.projectedHours]).toEqual([1200, 1500, 60, 75]);
    expect([r.incMonthlyHours, r.incAnnualHours, r.incMonthlyCost]).toEqual([15, 180, 7500]);
  });

  it("B: no outlets planned and no hourly cost gives 60 and 60 hours, 0 added, and no cost figure", () => {
    const r = compute(V(20, 0, 60, 3));
    expect([r.currentHours, r.projectedHours, r.incMonthlyHours]).toEqual([60, 60, 0]);
    expect(r.incMonthlyCost).toBeNull();
    expect(barScale(r.currentHours, r.projectedHours)).toEqual({ today: 1, projected: 1 });
  });

  it("C: zero transactions gives zero for every workload output", () => {
    const r = compute(V(20, 5, 0, 3));
    expect([r.currentTx, r.projectedTx, r.currentHours, r.projectedHours, r.incMonthlyHours, r.incAnnualHours]).toEqual([0, 0, 0, 0, 0, 0]);
    expect(r.incMonthlyCost).toBeNull();
  });

  it("D: a blank hourly cost is never treated as 0", () => {
    const blank = parseAll({ current: "20", additional: "5", perOutlet: "60", minutes: "3", cost: "" });
    expect(blank.valid && blank.values.cost).toBeNull();
    const s = buildSummary(blank, {}, {});
    expect(s).toContain("Cost of one hour of finance time: not entered");
    expect(s).toContain("not worked out (no hourly cost entered)");
    expect(s).not.toContain("₹0");
  });

  it("D: every negative input is rejected, not clamped", () => {
    const p = parseAll({ current: "-20", additional: "-5", perOutlet: "-60", minutes: "-3", cost: "-500" });
    expect(p.valid).toBe(false);
    expect(Object.keys(p.errors).sort()).toEqual(["additional", "cost", "current", "minutes", "perOutlet"]);
  });

  it("E: all Yes makes no risk claim", () => {
    const r = recommend({ limits: "yes", approvals: "yes", receipts: "yes" });
    const text = [r.message, ...r.items.map((i) => i.action + " " + i.why)].join(" ");
    expect(text).not.toMatch(/risk|score|exposure|leak|danger/i);
    expect(r.items.every((i) => i.action === "No gap, going by your answer")).toBe(true);
  });

  it("F: 100 outlets, 30 planned, 80 transactions, 4 minutes", () => {
    const r = compute(V(100, 30, 80, 4));
    expect([r.currentTx, r.projectedTx]).toEqual([8000, 10400]);
    expect(r.currentHours).toBeCloseTo(533.3333, 3);
    expect(r.projectedHours).toBeCloseTo(693.3333, 3);
    expect(r.incMonthlyHours).toBe(160);
    expect(r.incAnnualHours).toBe(1920);
    expect([fmtHours(r.currentHours), fmtHours(r.projectedHours), fmtHours(r.incMonthlyHours)]).toEqual(["533.33", "693.33", "160"]);
  });
});

describe("edge cases", () => {
  it("adds nothing when no outlets are planned", () => {
    const r = compute(V(20, 0, 60, 3, 500));
    expect([r.incMonthlyHours, r.incAnnualHours, r.incMonthlyCost]).toEqual([0, 0, 0]);
  });

  it("returns zeros, not NaN, when there are no transactions", () => {
    const r = compute(V(20, 5, 0, 3, 500));
    expect([r.currentTx, r.projectedTx, r.currentHours, r.projectedHours, r.incMonthlyHours, r.incAnnualHours, r.incMonthlyCost]).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(barScale(r.currentHours, r.projectedHours)).toEqual({ today: 0, projected: 0 });
  });

  it("survives every input at zero without dividing by zero", () => {
    const r = compute(V(1, 0, 0, 0));
    expect(allFinite(r)).toBe(true);
    expect(barScale(r.currentHours, r.projectedHours)).toEqual({ today: 0, projected: 0 });
  });

  it("gives no hours when minutes are zero", () => {
    expect(compute(V(20, 5, 60, 0)).projectedHours).toBe(0);
  });

  it("stays finite at the maximum of every input", () => {
    const r = compute(V(1000, 1000, 10000, 120, 100000));
    expect(r.projectedHours).toBe(40000000); // 2000 x 10000 x 120 / 60
    expect(r.incMonthlyHours).toBe(20000000);
    expect(allFinite(r)).toBe(true);
  });

  it("scales the bars against the larger value", () => {
    expect(barScale(60, 75)).toEqual({ today: 0.8, projected: 1 });
  });
});

describe("input validation", () => {
  it("enforces 1 to 1,000 whole outlets today", () => {
    expect(rejected("current", "0")).toBe(true);
    expect(accepted("current", "1")).toBe(1);
    expect(accepted("current", "1000")).toBe(1000);
    expect(rejected("current", "1001")).toBe(true);
    expect(rejected("current", "")).toBe(true);
    expect(rejected("current", "20.5")).toBe(true);
  });

  it("rejects signs, exponents, commas, text and oversized numbers instead of guessing", () => {
    expect(rejected("current", "-5")).toBe(true);
    expect(rejected("current", "1e3")).toBe(true);
    expect(rejected("current", "1,000")).toBe(true);
    expect(rejected("current", "abc")).toBe(true);
    expect(rejected("current", "99999999999999999999999")).toBe(true);
    expect(rejected("minutes", "3 min")).toBe(true);
  });

  it("trims surrounding spaces", () => {
    expect(accepted("current", "  20  ")).toBe(20);
  });

  it("enforces 0 to 1,000 additional outlets", () => {
    expect(accepted("additional", "0")).toBe(0);
    expect(rejected("additional", "1001")).toBe(true);
  });

  it("enforces 0 to 10,000 transactions", () => {
    expect(accepted("perOutlet", "0")).toBe(0);
    expect(accepted("perOutlet", "10000")).toBe(10000);
    expect(rejected("perOutlet", "10001")).toBe(true);
  });

  it("enforces 0 to 120 minutes and allows decimals", () => {
    expect(accepted("minutes", "0.5")).toBe(0.5);
    expect(accepted("minutes", ".5")).toBe(0.5);
    expect(accepted("minutes", "120")).toBe(120);
    expect(rejected("minutes", "120.1")).toBe(true);
    expect(rejected("minutes", "")).toBe(true);
  });

  it("keeps staff cost optional", () => {
    expect(accepted("cost", "")).toBeNull();
    expect(accepted("cost", "750.50")).toBe(750.5);
    expect(rejected("cost", "-1")).toBe(true);
    expect(rejected("cost", "100001")).toBe(true);
  });

  it("marks the whole set invalid when one field is wrong, and names only that field", () => {
    const p = parseAll({ current: "0", additional: "5", perOutlet: "60", minutes: "3", cost: "" });
    expect(p.valid).toBe(false);
    expect(Object.keys(p.errors)).toEqual(["current"]);
  });
});

describe("control notes", () => {
  it("says Validate for every Unsure answer", () => {
    const r = recommend({ limits: "unsure", approvals: "unsure", receipts: "unsure" });
    expect(r.items.map((i) => i.action)).toEqual(["Find out", "Find out", "Find out"]);
    expect(r.allYes).toBe(false);
  });

  it("maps No to Review, Yes to no gap, Unsure to Validate", () => {
    const r = recommend({ limits: "no", approvals: "yes", receipts: "unsure" });
    expect(r.items.map((i) => i.action)).toEqual(["Review this", "No gap, going by your answer", "Find out"]);
  });

  it("shows the exact all-clear sentence when all three are Yes", () => {
    const r = recommend({ limits: "yes", approvals: "yes", receipts: "yes" });
    expect(r.message).toBe("No gaps, going by your answers. Test it with one real purchase to be sure.");
    expect(r.message).toBe(ALL_CLEAR);
  });

  it("treats a missing answer as Unsure, never as Yes or No", () => {
    expect(recommend({}).items.map((i) => i.answer)).toEqual(["Unsure", "Unsure", "Unsure"]);
  });

  it("never gives more than three notes", () => {
    expect(recommend({ limits: "no", approvals: "no", receipts: "no" }).items).toHaveLength(3);
  });
});

describe("labels, formatting and summary", () => {
  it("labels untouched inputs as an illustrative scenario", () => {
    expect(scenarioLine({})).toBe("Example numbers, not real customer data.");
  });

  it("changes the label once all four figures are edited", () => {
    expect(scenarioLine({ current: true, additional: true, perOutlet: true, minutes: true })).toBe("Based on the numbers you entered.");
  });

  it("names the defaults that are still in use when only some are edited", () => {
    expect(scenarioLine({ current: true, additional: true })).toContain("purchases per outlet, minutes per purchase");
  });

  it("formats hours and rupees for an Indian reader", () => {
    expect(fmtHours(0)).toBe("0");
    expect(fmtHours(0.004)).toBe("under 0.01");
    expect(fmtHours(62.5)).toBe("62.5");
    expect(fmtINR(1250000)).toBe("₹12,50,000");
  });

  it("shows the working for each formula", () => {
    const v = V(20, 5, 60, 3, 500);
    const steps = workedSteps(v, compute(v));
    expect(steps).toHaveLength(7);
    expect(steps[4]).toBe("= 75 − 60 = 15");
    expect(steps[6]).toBe("= 15 × ₹500 = ₹7,500");
  });

  it("builds a summary with inputs, outputs, controls and assumptions", () => {
    const parsed = parseAll({ current: "20", additional: "5", perOutlet: "60", minutes: "3", cost: "500" });
    const s = buildSummary(parsed, { cost: true }, { limits: "no", approvals: "yes", receipts: "unsure" });
    for (const heading of ["YOUR NUMBERS", "RESULTS", "YOUR ANSWERS", "WHAT THIS ASSUMES"]) expect(s).toContain(heading);
    expect(s).toContain("Outlets you run today: 20 (example number)");
    expect(s).toContain("₹7,500 (an estimate of extra work, not a saving)");
    expect(s).toContain("your own answers, not an audit");
  });

  it("gives no figures in the summary while an input is invalid", () => {
    const s = buildSummary(parseAll({ current: "", additional: "5", perOutlet: "60", minutes: "3", cost: "" }), {}, {});
    expect(s).toContain("No result yet");
    expect(s).not.toContain("RESULTS");
  });
});

// Static checks on the source itself: the app must not be able to send data anywhere.
describe("page safety", () => {
  const root = join(__dirname, "..");
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx|css|json)$/.test(name) && !name.endsWith(".test.ts")) files.push(p);
    }
  };
  walk(root);
  const source = files.map((f) => readFileSync(f, "utf8")).join("\n");

  it("links only to the two official Volopay references", () => {
    const allowed = links.map((l) => l.href).sort();
    // The component library's address appears once, inside a prompt quoted on the build page. It is text, not a link.
    const quotedOnly = ["https://uimaxx.ing/"];
    const found = [...new Set([...source.matchAll(/https?:\/\/[^\s"'`<>)]+/g)].map((m) => m[0].replace(/[.,]$/, "")))]
      .filter((u) => !quotedOnly.includes(u))
      .sort();
    expect(found).toEqual(allowed);
    expect(source).not.toMatch(/href=["'{]+https:\/\/uimaxx/);
    expect(allowed).toEqual([
      "https://help.volopay.co/en/articles/6466742-how-to-integrate-with-tally",
      "https://www.volopay.com/in/industries/food-and-beverage/",
    ]);
  });

  it("has no network, storage, cookie or analytics calls", () => {
    expect(source).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|document\.cookie|indexedDB/);
  });

  it("has a real page behind every navigation entry", () => {
    const nav = readFileSync(join(root, "content", "nav.ts"), "utf8");
    const routes = [...nav.matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(routes.length).toBeGreaterThanOrEqual(3);
    for (const r of routes) {
      const file = join(root, "app", r === "/" ? "" : r.slice(1), "page.tsx");
      expect(statSync(file).isFile(), r + " has no page").toBe(true);
    }
  });

  it("has no form that posts anywhere", () => {
    expect(source).not.toMatch(/\baction=|method=["']post/i);
  });
});
