// Checks a monthly research CSV against the rules in
// .claude/skills/expansion-trigger-research/SKILL.md.
// Run from the project folder:  npm run research:check -- research/2026-12/prospects.csv

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const COLUMNS = [
  "rank", "company", "brands", "bengaluru_connection", "outlet_count", "outlet_count_source_url",
  "event_type", "event_date", "publication_date", "days_since_event", "verified_trigger",
  "trigger_source_url", "source_type", "buyer_name", "buyer_role", "buyer_is_finance_owner",
  "buyer_status", "buyer_source_url", "verified_fact", "unverified_pain_hypothesis",
  "duplicate_group_check", "franchise_control", "existing_customer_status", "eligibility",
  "eligibility_reason", "freshness_score", "fit_score", "total_score", "ranking_reason",
  "next_action", "checked_on",
];
const WINDOW_DAYS = 120;

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run research:check -- <path to prospects.csv>");
  process.exit(2);
}

// Minimal RFC 4180 parser: quoted fields, doubled quotes, commas and line breaks inside quotes.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

const errors = [];
const warnings = [];
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
const days = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
const isUrl = (s) => /^https:\/\/[^\s]+$/.test(s);
const freshness = (d) => (d <= 30 ? 5 : d <= 60 ? 4 : d <= 90 ? 3 : d <= 120 ? 2 : null);

const text = readFileSync(file, "utf8").replace(/^﻿/, "");
const [header, ...rows] = parseCsv(text);

if (!header || header.join(",") !== COLUMNS.join(",")) {
  errors.push("Header does not match the required columns, in order.\n    expected: " + COLUMNS.join(", ") + "\n    found:    " + (header ?? []).join(", "));
} else {
  if (rows.length > 15) errors.push("More than 15 rows (" + rows.length + "). Keep the best 15.");
  if (rows.length < 10) warnings.push("Only " + rows.length + " rows. The target is 10 to 15. Do not pad: say in notes.md why fewer passed.");

  const seenCompany = new Map();
  const seenTrigger = new Map();
  let prevTotal = Infinity;

  rows.forEach((cells, idx) => {
    const n = idx + 2; // line number in the file, counting the header
    const at = (msg) => errors.push("Row " + n + ": " + msg);
    if (cells.length !== COLUMNS.length) return at("has " + cells.length + " fields, expected " + COLUMNS.length + ".");
    const r = Object.fromEntries(COLUMNS.map((c, i) => [c, cells[i].trim()]));
    const who = r.company || "(no company)";

    for (const c of ["company", "bengaluru_connection", "outlet_count", "verified_trigger", "verified_fact", "duplicate_group_check", "franchise_control", "eligibility_reason", "ranking_reason", "next_action"]) {
      if (!r[c]) at(who + ": " + c + " is empty.");
    }
    if (Number(r.rank) !== idx + 1) at(who + ": rank should be " + (idx + 1) + ".");

    // Dates and the 120-day window
    for (const c of ["event_date", "publication_date", "checked_on"]) if (!isDate(r[c])) at(who + ": " + c + " must be YYYY-MM-DD.");
    if (isDate(r.event_date) && isDate(r.checked_on)) {
      const d = days(r.event_date, r.checked_on);
      if (d < 0) at(who + ": event_date is after checked_on.");
      if (d > WINDOW_DAYS && r.eligibility !== "excluded") at(who + ": event is " + d + " days old, outside the " + WINDOW_DAYS + "-day window.");
      if (String(d) !== r.days_since_event) at(who + ": days_since_event should be " + d + ".");
      const f = freshness(d);
      if (f !== null && String(f) !== r.freshness_score) at(who + ": freshness_score should be " + f + " for " + d + " days.");
    }
    if (isDate(r.event_date) && isDate(r.publication_date) && days(r.publication_date, r.event_date) > 7) {
      warnings.push("Row " + n + " " + who + ": published more than a week before the event date. Check both dates.");
    }

    // Sources
    if (!isUrl(r.trigger_source_url)) at(who + ": trigger_source_url must be a direct https link.");
    if (/google\.[a-z.]+\/search|bing\.com\/search|news\.google/.test(r.trigger_source_url)) at(who + ": trigger_source_url is a search page, not the source.");
    if (r.outlet_count_source_url && !isUrl(r.outlet_count_source_url)) at(who + ": outlet_count_source_url must be an https link or blank.");
    if (!["company", "investor", "news"].includes(r.source_type)) at(who + ": source_type must be company, investor or news.");
    if (!["funding", "expansion", "acquisition", "funding+expansion"].includes(r.event_type)) at(who + ": event_type is not one of the allowed values.");

    // Buyer: never an invented person
    if (!["verified", "unverified"].includes(r.buyer_status)) at(who + ": buyer_status must be verified or unverified.");
    if (r.buyer_status === "verified") {
      if (!r.buyer_name || !r.buyer_role) at(who + ": a verified buyer needs a name and a role.");
      if (!isUrl(r.buyer_source_url)) at(who + ": a verified buyer needs its own https source link.");
    }
    if (r.buyer_status === "unverified" && (r.buyer_name || r.buyer_source_url)) at(who + ": an unverified buyer must have a blank name and blank source.");
    if (!["yes", "no", "unverified"].includes(r.buyer_is_finance_owner)) at(who + ": buyer_is_finance_owner must be yes, no or unverified.");
    if (r.buyer_status === "unverified" && r.buyer_is_finance_owner !== "unverified") at(who + ": with no verified buyer, buyer_is_finance_owner must be unverified.");

    // Labels that keep claims honest
    if (!/^Hypothesis:/.test(r.unverified_pain_hypothesis)) at(who + ": unverified_pain_hypothesis must start with \"Hypothesis:\".");
    if (!["unknown", "customer", "not_customer"].includes(r.existing_customer_status)) at(who + ": existing_customer_status must be unknown, customer or not_customer.");
    if (!["eligible", "eligible_with_caveat", "hold", "excluded"].includes(r.eligibility)) at(who + ": eligibility is not one of the allowed values.");
    if (r.existing_customer_status === "customer" && r.eligibility !== "excluded") at(who + ": an existing customer must be excluded.");
    if (/\bsend\b/i.test(r.next_action)) at(who + ": next_action must not be to send anything.");

    // Scores and order
    const fit = Number(r.fit_score), fresh = Number(r.freshness_score), total = Number(r.total_score);
    if (!Number.isInteger(fit) || fit < 0 || fit > 5) at(who + ": fit_score must be a whole number from 0 to 5.");
    if (fit + fresh !== total) at(who + ": total_score should be " + (fit + fresh) + ".");
    if (total > prevTotal) at(who + ": rows are not in rank order (total_score rises here).");
    prevTotal = total;
    if (fit === 5 && r.buyer_is_finance_owner !== "yes") at(who + ": fit_score of 5 needs a verified finance leader.");

    // No private contact details anywhere in the row
    const joined = cells.join(" ");
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(joined)) at(who + ": contains an email address. Remove it.");
    if (/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/.test(joined.replace(/https?:\/\/\S+/g, ""))) at(who + ": contains what looks like a phone number. Remove it.");

    // Duplicates
    const key = r.company.toLowerCase();
    if (seenCompany.has(key)) at(who + ": listed twice (also row " + seenCompany.get(key) + ").");
    seenCompany.set(key, n);
    if (seenTrigger.has(r.trigger_source_url)) warnings.push("Row " + n + " " + who + ": shares a trigger source with row " + seenTrigger.get(r.trigger_source_url) + ". Check they are separate groups.");
    seenTrigger.set(r.trigger_source_url, n);
  });
}

// Draft messages, if the month has any. A draft may only exist for a group that passed,
// addressed to the person the research verified, and it must carry no contact details.
const draftsFile = join(dirname(file), "drafts.json");
let draftCount = 0;
if (existsSync(draftsFile) && header && header.join(",") === COLUMNS.join(",")) {
  const byCompany = new Map(rows.map((cells) => [cells[COLUMNS.indexOf("company")].trim(), Object.fromEntries(COLUMNS.map((c, i) => [c, cells[i].trim()]))]));
  let drafts;
  try {
    drafts = JSON.parse(readFileSync(draftsFile, "utf8"));
  } catch (e) {
    errors.push("drafts.json is not valid JSON: " + e.message);
  }
  const seen = new Set();
  for (const d of drafts?.firstTouches ?? []) {
    draftCount++;
    const at = (msg) => errors.push("Draft for " + (d.company || "(no company)") + ": " + msg);
    const row = byCompany.get(d.company);
    if (!row) { at("no such company in prospects.csv."); continue; }
    if (seen.has(d.company)) at("more than one first touch.");
    seen.add(d.company);
    if (!["eligible", "eligible_with_caveat"].includes(row.eligibility)) at("the group is " + row.eligibility + ". Only eligible groups get a draft.");
    if (row.buyer_status !== "verified") at("the buyer is not verified, so there is nobody to address.");
    if (d.to !== row.buyer_name) at("addressed to " + JSON.stringify(d.to) + " but the verified buyer is " + JSON.stringify(row.buyer_name) + ".");
    if (!["email", "linkedin"].includes(d.channel)) at("channel must be email or linkedin.");
    if (d.channel === "email" && !d.subject) at("an email needs a subject line.");
    if (!d.body || d.body.length < 60) at("the message is missing or too short.");
    if (!d.origin) at("origin is missing. Say where the wording came from.");
  }
  const all = JSON.stringify(drafts ?? {});
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(all)) errors.push("drafts.json contains an email address. Remove it.");
  if (/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/.test(all)) errors.push("drafts.json contains what looks like a phone number. Remove it.");
  for (const [company, row] of byCompany) {
    if (["eligible", "eligible_with_caveat"].includes(row.eligibility) && row.buyer_status === "verified" && !seen.has(company)) {
      warnings.push(company + " is eligible with a verified buyer but has no draft.");
    }
  }
}

for (const w of warnings) console.log("  warn  " + w);
for (const e of errors) console.log("  FAIL  " + e);
console.log("\n" + rows.length + " rows, " + draftCount + " drafts, " + errors.length + " errors, " + warnings.length + " warnings.");
process.exit(errors.length ? 1 : 0);
