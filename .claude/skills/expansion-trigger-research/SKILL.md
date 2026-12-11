---
name: expansion-trigger-research
description: Monthly research run that finds 10 to 15 Bengaluru-connected restaurant and café groups with a dated expansion or funding announcement in the last 120 days, verifies each trigger and buyer at its source, ranks them, and exports a CSV. Use when asked to refresh the prospect list, rerun the research for a new month, or find restaurant groups to share the Outlet Spend Readiness Check with.
---

# Expansion trigger research

A repeatable research run for the restaurant-chain growth plan. It produces a ranked, sourced list of groups that have a fresh reason to think about outlet-level spend. It is optional support for the Outlet Spend Readiness Check and does not change the tool.

## Hard rules

1. **Do not touch the tool's formulas.** Leave `src/lib/calc.ts` and its tests alone unless the request says otherwise.
2. **Verify at the source, never from a search snippet.** Open every page you cite. A row is only allowed if the page itself states the fact and you read the date on it.
3. **Never invent a person.** If no public source names the buyer and their role, leave the name blank and set `buyer_status` to `unverified`. A founder or CEO may be listed, but say they are a sponsor or referral path, not the finance owner.
4. **No private contact details.** No email addresses, phone numbers or personal profiles. Name and role from a public page only.
5. **Do not send anything.** No emails, messages, connection requests or form submissions. This run ends at a file.
6. **Customer status comes from a CRM only.** If no Volopay CRM is connected, write `unknown`. Do not guess from a website logo wall or a press mention.
7. **Pain is a hypothesis.** The `unverified_pain_hypothesis` column must start with `Hypothesis:`. Never state that a company has a spend problem.
8. **Do not pad.** If fewer than 10 groups pass, export the ones that pass and say how many were found and why the rest were dropped.

## Who qualifies

| Test | Rule |
|---|---|
| Sector | Restaurant, café, QSR, bakery or cloud-kitchen group that runs physical outlets. |
| Bengaluru-connected | Headquartered or founded in Bengaluru, or a material share of outlets there. Record which, with the evidence. |
| Size | Roughly 10 to 300 outlets. Record the count and where it came from. If the count is not stated anywhere, write `not stated` and lower the fit score. |
| Trigger | A dated funding round, acquisition, or stated outlet-expansion plan. The event date must fall within 120 days before the run date. |
| Control | Company-operated outlets or franchise spend controlled by HQ. A group that is fully franchised with decentralised spend is `excluded`. |

## Source preference

1. The company's own announcement or site.
2. The investor's announcement.
3. Credible reporting: national business press and established hospitality trade press.

Record `source_type` as `company`, `investor` or `news`. If two sources disagree on a number or a date, use the more primary one and note the conflict in `verified_fact`.

## Steps

1. **Set the window.** Run date minus 120 days. Write both dates at the top of the notes file.
2. **Start from last month.** Read the latest `research/YYYY-MM/prospects.csv`. Any group whose trigger is still inside the window stays a candidate, but re-open its sources. Any group whose trigger has aged out is dropped unless it has a new one.
3. **Search for new triggers.** Search by month and theme: funding, new outlets, new city, acquisition, each paired with Bengaluru and restaurant, café, QSR, bakery, cloud kitchen. Also check investor newsrooms that back food brands.
4. **Open and read each trigger page.** Capture the event date, the publication date printed on the page, the exact fact, and the direct URL. Prefer the article page over an aggregator or a search page.
5. **Find the buyer.** Look for a CFO, finance head or controller on the company's own team page, in a filing, or in reporting. Use a separate source URL from the trigger where one exists. If only a founder or CEO is public, list them and mark `buyer_is_finance_owner` as `no`.
6. **Run the three checks on every group.**
   - **Duplicate group:** is this brand owned by a parent already in the list, or listed twice under two brand names? Keep one row per legal group and name the brands in `brands`.
   - **Franchise control:** company-owned, franchised, or mixed, with the source. If unknown, write `not stated`.
   - **Existing customer:** CRM only, otherwise `unknown`.
7. **Set eligibility.** `eligible`, `eligible_with_caveat` (say the caveat), `hold` (needs a fact before any outreach) or `excluded`.
8. **Score and rank** with the rubric below. Write one sentence of reasoning per row.
9. **Export** to `research/YYYY-MM/prospects.csv`, and write `research/YYYY-MM/notes.md` with the window, what was dropped and why, and anything not verified.
10. **Draft the first touches.** Save them to `research/YYYY-MM/drafts.json` in the same shape as last month's file.
    - Draft only for a group that is `eligible` or `eligible_with_caveat` and has a verified named person. A group on hold gets no draft.
    - Address it to the verified person by name. Store a name and a channel (`email` or `linkedin`), never an email address or phone number.
    - If the owner has already written a draft for that company, keep their words exactly and set `origin` to `outreach document`. Put any doubt in `note` instead of editing their text.
    - A new draft opens with the trigger, asks one question about one workflow, offers the readiness check, and stays under 80 words. No greeting filler, no flattery, one ask. Set `origin` to `drafted in this research run`.
    - Keep one follow-up and one objection reply under `followUps`.
11. **Check the file:** `npm run research:check -- research/YYYY-MM/prospects.csv`. Fix every error it reports. Do not edit the checker to make a file pass.
12. **Show it.** The app's `/research` page reads the newest month when the app is built. Run `npm run build` and open the page to confirm the new run appears, then redeploy.

## Ranking rubric

Total is freshness plus fit, out of 10. Ties go to the more recent event.

**Freshness, 0 to 5, from days between the event and the run date**

| Days since event | Score |
|---|---|
| 0 to 30 | 5 |
| 31 to 60 | 4 |
| 61 to 90 | 3 |
| 91 to 120 | 2 |
| Over 120 | Not eligible |

**Fit, 0 to 5, one point for each that is verified at a source**

1. Outlet count is stated and falls between 10 and 300.
2. Headquartered in Bengaluru (presence alone earns no point).
3. The trigger explicitly commits to more outlets or new cities, not only to money raised.
4. Outlets are company-operated, or franchise spend is controlled by HQ.
5. A named finance leader (CFO, finance head or controller) is verified.

## CSV columns, in this order

`rank, company, brands, bengaluru_connection, outlet_count, outlet_count_source_url, event_type, event_date, publication_date, days_since_event, verified_trigger, trigger_source_url, source_type, buyer_name, buyer_role, buyer_is_finance_owner, buyer_status, buyer_source_url, verified_fact, unverified_pain_hypothesis, duplicate_group_check, franchise_control, existing_customer_status, eligibility, eligibility_reason, freshness_score, fit_score, total_score, ranking_reason, next_action, checked_on`

- Dates are `YYYY-MM-DD`.
- `event_type`: `funding`, `expansion`, `acquisition` or `funding+expansion`.
- `buyer_is_finance_owner`: `yes`, `no` or `unverified`.
- `buyer_status`: `verified` (name and role appear on `buyer_source_url`) or `unverified` (name and source left blank).
- `existing_customer_status`: `unknown`, `customer` or `not_customer`.
- `next_action` is a research or drafting step, such as "confirm who owns finance" or "draft a first touch for review". It is never "send".

## Reporting back

Give the count that passed, the top five with one line each, what was dropped and why, and every field that is unverified. If the checker failed, show its output.
