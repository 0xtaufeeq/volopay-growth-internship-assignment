// Reads the latest monthly research file (research/YYYY-MM/prospects.csv) for the /research page.
// Server-side only: it runs when the page is built, never in the browser.
// The file's rules are checked separately by scripts/check-research.mjs.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const WINDOW_DAYS = 120;

export interface Prospect {
  rank: string;
  company: string;
  brands: string;
  bengaluru_connection: string;
  outlet_count: string;
  outlet_count_source_url: string;
  event_type: string;
  event_date: string;
  publication_date: string;
  days_since_event: string;
  verified_trigger: string;
  trigger_source_url: string;
  source_type: string;
  buyer_name: string;
  buyer_role: string;
  buyer_is_finance_owner: string;
  buyer_status: string;
  buyer_source_url: string;
  verified_fact: string;
  unverified_pain_hypothesis: string;
  duplicate_group_check: string;
  franchise_control: string;
  existing_customer_status: string;
  eligibility: string;
  eligibility_reason: string;
  freshness_score: string;
  fit_score: string;
  total_score: string;
  ranking_reason: string;
  next_action: string;
  checked_on: string;
}

export interface Draft {
  company: string;
  /** "email" or "linkedin". */
  channel: string;
  /** The named person, exactly as in the research file. Never an address. */
  to: string;
  subject: string;
  body: string;
  /** Where the wording came from. */
  origin: string;
  /** Something to check before the draft is used. */
  note: string;
}

export interface FollowUp {
  title: string;
  context: string;
  channel: string;
  to: string;
  body: string;
  origin: string;
}

export interface DraftSet {
  note: string;
  firstTouches: Draft[];
  followUps: FollowUp[];
}

export interface ResearchRun {
  /** Folder name, such as "2026-12". */
  month: string;
  /** Run date from the file, YYYY-MM-DD. */
  checkedOn: string;
  /** First day of the 120-day window, YYYY-MM-DD. */
  windowStart: string;
  rows: Prospect[];
  /** Draft messages saved beside the research file, or null if there are none. */
  drafts: DraftSet | null;
}

// Minimal RFC 4180 parser: quoted fields, doubled quotes, commas and line breaks inside quotes.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

export function toProspects(text: string): Prospect[] {
  const [header, ...lines] = parseCsv(text);
  if (!header) return [];
  return lines.map((cells) => Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? "").trim()])) as unknown as Prospect);
}

export function daysBefore(date: string, days: number): string {
  const t = Date.parse(date + "T00:00:00Z") - days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

/** "2026-11-19" becomes "19 Nov 2026". */
export function formatDate(date: string): string {
  const t = Date.parse(date + "T00:00:00Z");
  if (Number.isNaN(t)) return date;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(t);
}

/** "2026-12" becomes "December 2026". */
export function formatMonth(month: string): string {
  const t = Date.parse(month + "-01T00:00:00Z");
  if (Number.isNaN(t)) return month;
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(t);
}

export const CHANNEL: Record<string, string> = { email: "Email", linkedin: "LinkedIn message", reply: "Reply" };

/** The text a person would paste: the subject line first when there is one. */
export function draftText(d: { subject?: string; body: string }): string {
  return (d.subject ? "Subject: " + d.subject + "\n\n" : "") + d.body;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The newest research/YYYY-MM folder that holds a prospects.csv, or null if there is none. */
export function loadLatestResearch(root: string = process.cwd()): ResearchRun | null {
  const dir = join(root, "research");
  if (!existsSync(dir)) return null;
  const months = readdirSync(dir)
    .filter((name) => /^\d{4}-\d{2}$/.test(name) && existsSync(join(dir, name, "prospects.csv")))
    .sort()
    .reverse();
  if (months.length === 0) return null;
  const month = months[0];
  const rows = toProspects(readFileSync(join(dir, month, "prospects.csv"), "utf8"));
  const checkedOn = rows[0]?.checked_on ?? "";
  const draftsFile = join(dir, month, "drafts.json");
  const drafts = existsSync(draftsFile) ? (JSON.parse(readFileSync(draftsFile, "utf8")) as DraftSet) : null;
  return { month, checkedOn, windowStart: checkedOn ? daysBefore(checkedOn, WINDOW_DAYS) : "", rows, drafts };
}
