// All numbers, rules and wording that drive the Outlet Spend Readiness Check.
// No React and no browser APIs in this file, so every line is covered by calc.test.ts.

export type FieldId = "current" | "additional" | "perOutlet" | "minutes" | "cost";
export type ControlId = "limits" | "approvals" | "receipts";
export type Answer = "yes" | "no" | "unsure";

export interface FieldSpec {
  id: FieldId;
  label: string;
  /** Helper text under the label. */
  hint: string;
  /** Short name used in sentences. */
  short: string;
  min: number;
  max: number;
  integer: boolean;
  required: boolean;
  /** Illustrative default, as typed text. Empty means blank. */
  def: string;
}

// To add, remove or re-range an input, edit this list and `compute` below.
export const FIELDS: FieldSpec[] = [
  {
    id: "current",
    label: "Outlets you run today",
    hint: "",
    short: "outlets today",
    min: 1,
    max: 1000,
    integer: true,
    required: true,
    def: "20",
  },
  {
    id: "additional",
    label: "New outlets you plan to open",
    hint: "",
    short: "new outlets",
    min: 0,
    max: 1000,
    integer: true,
    required: true,
    def: "5",
  },
  {
    id: "perOutlet",
    label: "Purchases each outlet makes in a month",
    hint: "Things paid for outside the till, like repairs, supplies and urgent buys.",
    short: "purchases per outlet",
    min: 0,
    max: 10000,
    integer: true,
    required: true,
    def: "60",
  },
  {
    id: "minutes",
    label: "Minutes to check one purchase",
    hint: "The time finance spends matching a purchase to its receipt and recording it.",
    short: "minutes per purchase",
    min: 0,
    max: 120,
    integer: false,
    required: true,
    def: "3",
  },
  {
    id: "cost",
    label: "Cost of one hour of finance time (optional)",
    hint: "Leave it blank to see hours only.",
    short: "hourly cost",
    min: 0,
    max: 100000,
    integer: false,
    required: false,
    def: "",
  },
];

export interface ControlSpec {
  id: ControlId;
  question: string;
  name: string;
}

// The three self-reported control questions. Each starts at "unsure".
export const CONTROLS: ControlSpec[] = [
  {
    id: "limits",
    question: "Does each outlet have a spending limit?",
    name: "A spending limit for each outlet",
  },
  {
    id: "approvals",
    question: "Are unusual purchases approved before they are paid?",
    name: "Approval before unusual purchases are paid",
  },
  {
    id: "receipts",
    question: "Do receipts reach finance soon after a purchase?",
    name: "Receipts reaching finance quickly",
  },
];

export const ALL_CLEAR = "No gaps, going by your answers. Test it with one real purchase to be sure.";
export const SCENARIO_LABEL = "Example numbers, not real customer data";

export type Raws = Record<FieldId, string>;
export type Values = Record<Exclude<FieldId, "cost">, number> & { cost: number | null };
export type Answers = Record<ControlId, Answer>;
export type Touched = Partial<Record<FieldId, boolean>>;

export const DEFAULT_RAWS: Raws = Object.fromEntries(FIELDS.map((f) => [f.id, f.def])) as Raws;
export const DEFAULT_ANSWERS: Answers = { limits: "unsure", approvals: "unsure", receipts: "unsure" };

// ---------- formatting ----------

const nf0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function fmtInt(n: number): string {
  return nf0.format(n);
}
export function fmtNum(n: number): string {
  return nf2.format(n);
}
export function fmtHours(h: number): string {
  if (!(h > 0)) return "0";
  if (h < 0.01) return "under 0.01";
  // Two decimals at every size, so 533.33 is not shortened to 533.3.
  return nf2.format(h);
}
export function fmtINR(x: number): string {
  if (!(x > 0)) return "₹0";
  if (x < 1) return "under ₹1";
  return "₹" + nf0.format(x);
}
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

// ---------- validation ----------

function rangeMessage(spec: FieldSpec): string {
  const range = fmtInt(spec.min) + " to " + fmtInt(spec.max);
  if (spec.integer) return "Enter a whole number from " + range + ".";
  if (!spec.required) return "Enter a number from " + range + ", or leave it blank.";
  return "Enter a number from " + range + ".";
}

export interface ParsedField {
  ok: boolean;
  value: number | null;
  error: string;
}

// Strict parsing: digits (and one decimal point where allowed) only.
// No signs, exponents, commas or units, so nothing is silently reinterpreted.
export function parseField(raw: string | null | undefined, spec: FieldSpec): ParsedField {
  const s = String(raw ?? "").trim();
  if (s === "") {
    return spec.required
      ? { ok: false, value: null, error: rangeMessage(spec) }
      : { ok: true, value: null, error: "" };
  }
  const pattern = spec.integer ? /^\d+$/ : /^(\d+(\.\d*)?|\.\d+)$/;
  if (!pattern.test(s)) return { ok: false, value: null, error: rangeMessage(spec) };
  const n = Number(s);
  if (!Number.isFinite(n) || n < spec.min || n > spec.max) {
    return { ok: false, value: null, error: rangeMessage(spec) };
  }
  return { ok: true, value: n, error: "" };
}

export type Parsed =
  | { valid: true; values: Values; errors: Partial<Record<FieldId, string>> }
  | { valid: false; values: null; errors: Partial<Record<FieldId, string>> };

export function parseAll(raws: Partial<Raws>): Parsed {
  const out: Partial<Record<FieldId, number | null>> = {};
  const errors: Partial<Record<FieldId, string>> = {};
  for (const spec of FIELDS) {
    const r = parseField(raws[spec.id], spec);
    out[spec.id] = r.value;
    if (!r.ok) errors[spec.id] = r.error;
  }
  if (Object.keys(errors).length > 0) return { valid: false, values: null, errors };
  return { valid: true, values: out as Values, errors };
}

// ---------- the model ----------

export interface Results {
  projectedOutlets: number;
  currentTx: number;
  projectedTx: number;
  currentHours: number;
  projectedHours: number;
  incMonthlyHours: number;
  incAnnualHours: number;
  /** null when no staff cost was entered. */
  incMonthlyCost: number | null;
}

// Trims binary floating-point noise (0.1 + 0.2 style) without changing any real figure.
function tidy(x: number): number {
  return Math.round(x * 1e9) / 1e9;
}

export function compute(v: Values): Results {
  const projectedOutlets = v.current + v.additional;
  const currentTx = v.current * v.perOutlet;
  const projectedTx = projectedOutlets * v.perOutlet;
  const currentHours = tidy((currentTx * v.minutes) / 60);
  const projectedHours = tidy((projectedTx * v.minutes) / 60);
  const incMonthlyHours = tidy(projectedHours - currentHours);
  const incAnnualHours = tidy(incMonthlyHours * 12);
  const incMonthlyCost = v.cost === null ? null : tidy(incMonthlyHours * v.cost);
  return {
    projectedOutlets,
    currentTx,
    projectedTx,
    currentHours,
    projectedHours,
    incMonthlyHours,
    incAnnualHours,
    incMonthlyCost,
  };
}

// Bar lengths as a share of the larger value.
// Zero hours gives zero-length bars, never a division by zero.
export function barScale(currentHours: number, projectedHours: number): { today: number; projected: number } {
  const max = Math.max(currentHours, projectedHours);
  if (!(max > 0)) return { today: 0, projected: 0 };
  return { today: currentHours / max, projected: projectedHours / max };
}

// ---------- control notes ----------

export interface Recommendation {
  id: ControlId;
  name: string;
  question: string;
  answer: "Yes" | "No" | "Unsure";
  action: string;
  why: string;
}

// Based only on the three answers. A missing answer is treated as Unsure, never guessed.
export function recommend(answers: Partial<Answers>): { items: Recommendation[]; allYes: boolean; message: string } {
  const items = CONTROLS.map((c): Recommendation => {
    const a = answers[c.id];
    const base = { id: c.id, name: c.name, question: c.question };
    if (a === "no") {
      return { ...base, answer: "No", action: "Review this", why: "You said No. Sort this out before you open more outlets." };
    }
    if (a === "yes") {
      return { ...base, answer: "Yes", action: "No gap, going by your answer", why: "You said Yes." };
    }
    return { ...base, answer: "Unsure", action: "Find out", why: "You said Unsure. Ask whoever handles outlet spending whether this is in place." };
  });
  const allYes = items.every((i) => i.answer === "Yes");
  return { items, allYes, message: allYes ? ALL_CLEAR : "" };
}

// ---------- sentences shown beside the numbers ----------

export function scenarioLine(touched: Touched): string {
  const required = FIELDS.filter((f) => f.required);
  const defaults = required.filter((f) => !touched[f.id]);
  if (defaults.length === required.length) return SCENARIO_LABEL + ".";
  if (defaults.length === 0) return "Based on the numbers you entered.";
  return (
    "Your numbers, plus example numbers for " +
    defaults.map((f) => f.short).join(", ") +
    "."
  );
}

export function assumptions(v: Values, r: Results): string[] {
  const list = [
    "Every outlet, old and new, makes the same " + fmtInt(v.perOutlet) + " " + plural(v.perOutlet, "purchase", "purchases") + " a month.",
    "Each purchase takes " + fmtNum(v.minutes) + " " + plural(v.minutes, "minute", "minutes") + " to check, however many outlets there are.",
    "All " + fmtInt(v.additional) + " new " + plural(v.additional, "outlet is", "outlets are") + " open.",
    "Every month is the same, with no busy season and no slow start.",
  ];
  if (r.incMonthlyCost !== null && v.cost !== null) {
    list.push("An hour of finance time costs " + fmtINR(v.cost) + ", counted only for the extra hours.");
  }
  list.push("Every figure comes from the numbers on this page. No industry average is used.");
  return list;
}

/** The worked example shown under each formula in "How calculations work". */
export function workedSteps(v: Values, r: Results): string[] {
  return [
    "= " + fmtInt(v.current) + " × " + fmtInt(v.perOutlet) + " = " + fmtInt(r.currentTx),
    "= (" + fmtInt(v.current) + " + " + fmtInt(v.additional) + ") × " + fmtInt(v.perOutlet) + " = " + fmtInt(r.projectedTx),
    "= " + fmtInt(r.currentTx) + " × " + fmtNum(v.minutes) + " ÷ 60 = " + fmtHours(r.currentHours),
    "= " + fmtInt(r.projectedTx) + " × " + fmtNum(v.minutes) + " ÷ 60 = " + fmtHours(r.projectedHours),
    "= " + fmtHours(r.projectedHours) + " − " + fmtHours(r.currentHours) + " = " + fmtHours(r.incMonthlyHours),
    "= " + fmtHours(r.incMonthlyHours) + " × 12 = " + fmtHours(r.incAnnualHours),
    r.incMonthlyCost === null || v.cost === null
      ? "No hourly cost entered."
      : "= " + fmtHours(r.incMonthlyHours) + " × " + fmtINR(v.cost) + " = " + fmtINR(r.incMonthlyCost),
  ];
}

export const FORMULAS: string[] = [
  "Purchases today = outlets today × purchases per outlet",
  "Purchases after opening = (outlets today + new outlets) × purchases per outlet",
  "Hours today = purchases today × minutes per purchase ÷ 60",
  "Hours after opening = purchases after opening × minutes per purchase ÷ 60",
  "Extra hours a month = hours after opening − hours today",
  "Extra hours a year = extra hours a month × 12",
  "Extra cost a month = extra hours a month × cost of one hour. Shown only when you enter a cost.",
];

// ---------- copyable summary ----------

export function buildSummary(parsed: Parsed, touched: Touched, answers: Partial<Answers>): string {
  const L: string[] = [];
  L.push("OUTLET SPEND CHECK");
  L.push("An independent prototype, not an official Volopay product. An estimate only, not accounting advice.");
  L.push("");
  if (!parsed.valid) {
    L.push("No result yet. Fix these numbers first:");
    for (const f of FIELDS) {
      const err = parsed.errors[f.id];
      if (err) L.push("- " + f.label + ": " + err);
    }
    return L.join("\n");
  }
  const v = parsed.values;
  const r = compute(v);
  const src = (id: FieldId) => (touched[id] ? "your number" : "example number");
  L.push("YOUR NUMBERS");
  L.push("- Outlets you run today: " + fmtInt(v.current) + " (" + src("current") + ")");
  L.push("- New outlets you plan to open: " + fmtInt(v.additional) + " (" + src("additional") + ")");
  L.push("- Purchases each outlet makes in a month: " + fmtInt(v.perOutlet) + " (" + src("perOutlet") + ")");
  L.push("- Minutes to check one purchase: " + fmtNum(v.minutes) + " (" + src("minutes") + ")");
  L.push("- Cost of one hour of finance time: " + (v.cost === null ? "not entered" : fmtINR(v.cost) + " (your number)"));
  L.push("");
  L.push("RESULTS");
  L.push("- Purchases to check each month: " + fmtInt(r.currentTx) + " today, " + fmtInt(r.projectedTx) + " after opening");
  L.push("- Hours spent checking each month: " + fmtHours(r.currentHours) + " today, " + fmtHours(r.projectedHours) + " after opening");
  L.push("- Extra hours each month: " + fmtHours(r.incMonthlyHours));
  L.push("- Extra hours each year: " + fmtHours(r.incAnnualHours));
  L.push(
    "- Extra cost each month: " +
      (r.incMonthlyCost === null ? "not worked out (no hourly cost entered)" : fmtINR(r.incMonthlyCost) + " (an estimate of extra work, not a saving)"),
  );
  L.push("");
  L.push("YOUR ANSWERS (your own answers, not an audit)");
  const rec = recommend(answers);
  for (const i of rec.items) L.push("- " + i.question + " " + i.answer + ". " + i.action + ".");
  if (rec.allYes) L.push(rec.message);
  L.push("");
  L.push("WHAT THIS ASSUMES");
  for (const a of assumptions(v, r)) L.push("- " + a);
  L.push("- Figures are rounded.");
  return L.join("\n");
}
