# Outlet Spend Readiness Check

Task 2 of the Volopay growth assignment: the first step of the plan, built with Claude Code.

A private, three-minute check for CFOs and controllers of Indian restaurant and café groups that are opening more outlets. It estimates the finance admin workload that outlet-level spending adds, from the user's own inputs, and points to a control worth reviewing. It is a prototype for a growth assignment and not an official Volopay product.

## Three pages

| Page | What it is |
|---|---|
| `/` | The working tool. |
| `/how-it-was-built` | How Claude was made to build it, both prompts word for word, the steps to run it again, where Claude got it wrong, and the limitations. |
| `/research` | The latest monthly prospect research, read from `research/YYYY-MM/prospects.csv`. Internal, not for prospects. |

## Run it

Needs Node 20 or newer.

```
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
|---|---|
| `npm run check` | Lint, type checks and all 58 tests. Run after every change. |
| `npm run check:links` | Builds the app, opens every page and follows every link. Fails on a dead link, on a page the homepage does not link to, and on an in-page link with no target. |
| `npm run research:check -- <csv>` | Checks a month's research file against the research rules. |
| `npm run build` | Production build. |
| `npm start` | Serves the production build. |

## Get a link to share

The assignment asks for a link that opens. This app is not hosted yet. The shortest route:

1. Create a free Vercel account.
2. From this folder run `npx vercel`, accept the defaults, then `npx vercel --prod`.
3. Share the address it prints. Every page tells search engines not to index it, so the link stays unlisted.

Any host that runs Next.js works the same way.

## Change it with Claude

Open Claude Code in this folder and say what you want in plain words. The skill at `.claude/skills/outlet-spend-check/SKILL.md` gives Claude the rules: no invented benchmarks, no savings claims, test after every change, check it in a browser.

| To change | Edit |
|---|---|
| A default, range, label or formula | `src/lib/calc.ts` |
| The tests | `src/lib/calc.test.ts`, `src/lib/research.test.ts` |
| The homepage hero | `src/app/page.tsx` |
| The three steps of the tool | `src/components/ReadinessCheck.tsx` |
| The list of pages in the header | `src/content/nav.ts` |
| The header and footer | `src/components/site/` |
| The reference links | `src/content/links.json` |
| The "how it was built" page | `src/content/runbook.ts` |
| Colours, radius and motion | `src/app/globals.css` |
| Privacy headers | `next.config.ts` |

## Optional: monthly prospect research

Separate from the tool, and not needed to run it. The skill at `.claude/skills/expansion-trigger-research/SKILL.md` finds Bengaluru-connected restaurant and café groups with a dated expansion or funding announcement in the last 120 days, verifies each one at its source, ranks them and exports a CSV. It sends nothing and collects no contact details.

1. Open Claude Code in this folder and say "run the expansion trigger research for this month".
2. The result lands in `research/YYYY-MM/prospects.csv`, with the draft messages in `drafts.json` and what was dropped or unverified in `notes.md` beside it.
3. Check the file: `npm run research:check -- research/YYYY-MM/prospects.csv`.

The first run is in `research/2026-12/`.

## What the screens are made of

- **shadcn/ui** (in `src/components/ui/`): buttons, inputs, sliders, labels, cards, tables, the Yes / No / Unsure control, the expanding sections, the panel and the loading placeholders. Add another with `npx shadcn@latest add <name>`.
- **uimaxx.ing** (in `src/components/uimaxxing/`): Ticker Text for the headline figure, Tabs for the header, and Back / Next Pills at the foot of each page. The library ships with a dark theme and its own large stylesheet, so these three are adapted to this app's light theme. They keep their licence notice.
- **Tailwind CSS 4** for layout. The theme tokens are at the top of `src/app/globals.css`.

The font (Geist) is downloaded once when the app is built and served from the app itself, so a build needs an internet connection but a visitor's browser never calls a font service.

This is Next.js 16. Its conventions differ from older versions, so read the guide in `node_modules/next/dist/docs/` before changing routing, caching or config.

## Formulas

| Output | Formula |
|---|---|
| Current monthly transactions | current outlets × transactions per outlet |
| Projected monthly transactions | (current outlets + additional outlets) × transactions per outlet |
| Current monthly reconciliation hours | current transactions × minutes per transaction ÷ 60 |
| Projected monthly reconciliation hours | projected transactions × minutes per transaction ÷ 60 |
| Incremental monthly hours | projected hours − current hours |
| Incremental annual hours | incremental monthly hours × 12 |
| Incremental monthly admin labour cost | incremental monthly hours × staff cost per hour, only when a staff cost is entered |

With the illustrative defaults (20 outlets, 5 more, 60 transactions, 3 minutes): 1,200 and 1,500 transactions, 60 and 75 hours, 15 incremental hours a month, 180 a year.

Tests, input rules and limitations are listed on the `/how-it-was-built` page, which reads them from the same code the tool runs.
