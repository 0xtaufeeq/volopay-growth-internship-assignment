---
name: outlet-spend-check
description: Change, refresh or re-verify the Outlet Spend Readiness Check (the Next.js growth-assignment prototype for restaurant and café finance leaders). Use for any request to edit its inputs, formulas, control questions, wording or links, for the monthly refresh, or to confirm it still works.
---

# Outlet Spend Readiness Check

A private three-minute check for CFOs and controllers of Indian restaurant and café groups opening more outlets. It estimates the finance admin workload that outlet-level spending adds, from the user's own inputs. It is a growth-assignment prototype and not an official Volopay product.

## Rules that do not bend

1. No invented numbers. No industry averages, leakage percentages, prospect metrics or savings claims. Every figure on screen comes from an input on the page.
2. Defaults stay labelled "Example numbers, not real customer data".
3. The cost output is "an estimate of extra work, not a saving". Keep that meaning wherever the cost appears.
4. The notes on the three questions depend only on the answers: No = "Review this", Unsure = "Find out", Yes = "No gap, going by your answer". A missing answer is Unsure. No score, no benchmark.
5. Say the answers are self-reported and that this is not an audit.
6. Nothing is collected, stored or sent. No analytics, no login, no forms that post, no storage. The panel behind "Discuss one workflow with Volopay" is information only.
7. On the tool, external links are limited to the entries in `src/content/links.json`, which must be official Volopay pages. The `/research` page is the one exception: it links to the sources cited in the research CSV. Do not claim a payment method or integration is available to every customer.
8. Never say or imply the tool is made or endorsed by Volopay.

## Where things live

| What | File |
|---|---|
| Inputs, ranges, defaults, formulas, control notes, summary text | `src/lib/calc.ts` |
| Tests for all of the above, plus page-safety checks | `src/lib/calc.test.ts` |
| The interactive screen | `src/components/ReadinessCheck.tsx` |
| Theme tokens, radius and motion (one accent colour) | `src/app/globals.css` |
| shadcn/ui components | `src/components/ui/` |
| Adapted uimaxx.ing components (keep their licence header) | `src/components/uimaxxing/` |
| Header, footer and shared page blocks | `src/components/site/` |
| The list of pages shown in the header | `src/content/nav.ts` |
| Reference links | `src/content/links.json` |
| "How it was built" page wording, prompts, corrections, limitations | `src/content/runbook.ts` |
| Research page (reads the newest `research/YYYY-MM/prospects.csv`) | `src/app/research/page.tsx`, `src/lib/research.ts` |
| Privacy headers and content security policy | `next.config.ts` |

This project uses Next.js 16. Before changing routing, caching or config, read the matching guide in `node_modules/next/dist/docs/`.

## Interface rules

1. Build from the shadcn/ui components in `src/components/ui/` before writing a new one. Add more with `npx shadcn@latest add <name>`.
2. Every page must be in `src/content/nav.ts`, which puts it in the header on every page. No page may be reachable only from another inner page.
3. No dead links. Run `npm run check:links` after adding or changing any link or page.
4. Motion: animate `transform` and `opacity` only, name the properties (never `transition: all`), keep interface motion under 300ms, use the easing variables in `globals.css`, and keep the reduced-motion rules working.
5. No decorative badges or pills, one accent colour, tabular figures for numbers that change, and tap targets at least 44px tall.
6. Copy is plain statements in the second person, in words a person with no finance background would use: "purchases" not "transactions", "checking" not "reconciliation", "extra" not "incremental". No small supporting lines under headings unless they carry something the reader must know. No em dashes, no "X, not Y" slogans, no rhetorical questions, no marketing words.

## Making a change

1. Change the rule in `src/lib/calc.ts` first. Keep it free of React and browser APIs.
2. Add or update a test in `src/lib/calc.test.ts` that states the expected number, worked by hand.
3. Update the screen only if the change needs something new drawn.
4. Run `npm run check`, then `npm run check:links`. Lint, type checks, every test and every link must pass.
5. Start the app with `npm run dev` and look at it in a browser at about 1280 px and 375 px wide. Check: keyboard-only entry, no sideways scrolling, no console errors, tap targets at least 44 px tall.
6. If the change adds an assumption or a limit that was not in the brief, add a line to `LIMITATIONS` in `src/content/runbook.ts`.
7. If something Claude produced was wrong and had to be fixed, add it to `CORRECTIONS` in the same file. Record what was actually found, not a tidy story.

## Monthly refresh

1. `npm run check:links`. If a page moved, update `src/content/links.json`.
2. Read the two Volopay pages. If they no longer describe spend limits, approvals or expense visibility, change the "Where Volopay could fit" wording to match what they say now.
3. Review the illustrative defaults against what real conversations have shown. Do not use a customer's figures without their agreement.
4. `npm run check`, then the browser pass in step 5 above.
5. `npm run build`, redeploy, and share the same unlisted link.

## Reporting back

Say what changed, give the test result with the count, and list anything not verified. If a check failed, show the output.
