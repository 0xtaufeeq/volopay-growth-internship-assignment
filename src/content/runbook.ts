// Wording for the "How this was built" page. Edit here, not in the page component.

/** The prompts given to Claude Code, word for word. */
export const PROMPTS: { title: string; note: string; text: string }[] = [
  {
    title: "Prompt 1: build the check",
    note: "Given with the assignment PDF, the Task 1 plan and the outreach drafts attached.",
    text: `You are a senior product engineer and growth operator. Build a working, responsive, interactive React Artifact (or a single offline HTML file if Artifacts are unavailable) called “Outlet Spend Readiness Check”. Audience: CFOs and controllers of Indian restaurant and café groups opening more outlets. Design: restrained, clean, trustworthy; no claim that this is an official Volopay product. This is a private growth-assignment prototype.

Goal: in 3 minutes help a finance leader estimate the administrative workload created by outlet-level spending and identify a workflow worth reviewing. Do not invent industry averages, leakage percentages, actual prospect metrics, savings guarantees or accounting advice. All inputs are hypothetical or user-supplied.

Inputs: current centrally managed outlets (integer 1–1000, default 20); planned additional outlets (integer 0–1000, default 5); monthly out-of-POS spend transactions per outlet (integer 0–10000, default 60); manual reconciliation minutes per transaction (number 0–120, default 3); fully loaded finance staff cost in INR/hour (optional, blank default). Show explicit assumptions beside outputs. Label defaults “Illustrative scenario, not customer data”. Add three optional Yes/No/Unsure questions: Are outlet-specific spend limits in place? Are nonroutine purchases approved before payment? Are receipts linked to transactions promptly? Defaults Unsure. Never infer missing answers.

Outputs: current monthly transactions = current outlets × transactions/outlet; projected monthly transactions = (current + additional outlets) × transactions/outlet; current monthly reconciliation hours = current transactions × minutes / 60; projected hours = projected transactions × minutes / 60; incremental monthly hours = projected minus current; incremental annual hours = incremental monthly hours × 12. If staff cost is provided, display incremental monthly admin labor cost = incremental hours × staff hourly cost. This is an estimated workload cost under fixed assumptions, not savings. Show current vs projected hours in a simple accessible bar chart with numeric labels. Show up to three control recommendations based only on the three answers: No = review that control, Unsure = validate it, Yes = no gap indicated by this answer. Make explicit that answers are self-reported and do not constitute an audit. If all Yes, say “No gaps indicated by these answers; validate with a sample workflow.” If all zero, avoid divide-by-zero. No invented benchmark or risk score.

Provide a clear reset button and a copyable summary with inputs, outputs and assumptions. Optional call to action: “Discuss one workflow with Volopay” opens a local informational panel only, with no collection or transmission of data and no broken external link. Do not require login, external dependencies beyond Artifact runtime, APIs, personal data, email or bank details. Do not add analytics or sending. Show the product fit as potential: spend limits, approvals and expense visibility; link to official product references only: https://www.volopay.com/in/industries/food-and-beverage/ and https://help.volopay.co/en/articles/6466742-how-to-integrate-with-tally. Do not claim every payment rail or integration is available for every customer.

Before finalizing, implement input validation, keyboard accessibility, labels, mobile layout and a short “How calculations work” expandable section. Produce a private preview. Then report formulas and tests, including any limitations.`,
  },
  {
    title: "Prompt 2: rebuild it as an app and check it against the brief",
    note: "Given after the first version, which was a single HTML file.",
    text: "use next.js to make it, read the main assignment doc and make sure everything in task 2 is covered",
  },
  {
    title: "Prompt 3: audit it against cases worked by hand",
    note: "Given after the Next.js version. It found two display faults, listed further down.",
    text: `Audit the artifact you just built. Recalculate these expected cases without relying on the rendered UI, then compare the UI outputs. Case A: 20 outlets, 5 planned, 60 transactions/outlet/month, 3 minutes each, INR 500/hour. Current transactions 1200, projected 1500, hours 60 and 75, incremental 15 hours/month, 180 hours/year, INR 7500/month estimated incremental workload cost. Case B: 20 outlets, 0 planned, 60 transactions, 3 minutes, no hourly cost: current/projected hours 60, incremental 0, no labor-cost output. Case C: 20 outlets, 5 planned, 0 transactions, 3 minutes: all workload outputs 0, no division errors. Case D: negative inputs should be rejected or visibly clamped; missing hourly cost must not silently mean INR 0. Case E: all control answers Yes should not produce a risk claim. Case F: change current outlets to 100 and additional to 30, 80 transactions, 4 minutes. Current 533.33 hours, projected 693.33 hours, incremental 160 hours/month. Check copy summary, reset, narrow mobile screen, and keyboard navigation. Fix actual observed mismatches, state what changed, and rerun tests. Do not invent a bug if no mismatch exists.`,
  },
  {
    title: "Prompt 4: the monthly research workflow",
    note: "This produced the research skill, its checker and the first run on the research page.",
    text: `Create a reusable workflow for next month. Keep the input formulas unchanged unless requested. Research 10–15 Bengaluru-connected restaurant/café groups with roughly 10–300 outlets and a dated expansion/funding announcement in the previous 120 days. For each capture company, event date, publication date, verified trigger, direct source URL, buyer name and role with separate source URL, verified fact, unverified pain hypothesis, eligibility, and next action. Prefer company/investor announcements and credible reporting. Do not invent missing people; mark unverified. Check potential duplicate groups, franchise control and existing customer status (CRM only, if available; otherwise unknown). Rank trigger freshness and fit with explicit reasoning. Do not scrape private contact details or send messages. Export as CSV if supported; otherwise markdown table. This is an optional repeatable research skill, not required for the tool-first submission.`,
  },
  {
    title: "Prompt 5: show the research in the app",
    note: "Given straight after the research run.",
    text: "add that in front end",
  },
  {
    title: "Prompt 6: links, components and copy",
    note: "Given with a list of 20 design rules. It led to the shared navigation, the shadcn and uimaxx.ing components, the rewritten copy and the dead-link check.",
    text: `Never have dead links. Make sure all the links are accessible on the homepage. Use /emil-design-eng:emil-design-eng and /emil-design-eng:emil-design-eng /the-humanizer:the-humanizer for the content on the website

use coponents from shadcn and https://uimaxx.ing/`,
  },
  {
    title: "Prompt 7: review it as a product, then make it move",
    note: "Given after the redesign. It led to the three-step homepage, the sliders, and the scroll and load motion.",
    text: `this looks like a vibecoded project than an acutaul product, can do a review like a senior product manager and fix this?

also make this super interesting, add scroll animations, etc`,
  },
  {
    title: "Prompt 8: contacts and drafts on the research page",
    note: "Given while the redesign was being checked.",
    text: "add contact and draft messsages in the research tab",
  },
  {
    title: "Prompt 9: fewer words, plainer words",
    note: "Given while the research page was being checked.",
    text: `remove any other kicker text

also make the entire experience so easy that even a layman can understand the tools and product`,
  },
];

/** How the build went, in order. */
export const BUILD_STEPS: string[] = [
  "Claude Code was given three files (the assignment PDF, the Task 1 plan and the outreach drafts) and Prompt 1.",
  "Claude read all three, then loaded both Volopay reference pages to confirm they are live and that they say what the tool claims: spend limits, approvals, expense visibility and a Tally integration.",
  "Claude wrote the calculation rules as one small file with no screen code in it, then wrote tests against that file: every formula, zero and maximum inputs, and every validation boundary.",
  "Claude built the screen on top of those rules, opened it in a browser at desktop and phone widths, and used it with the keyboard only. That pass found the layout and focus faults listed below.",
  "Prompt 2 asked for a Next.js app and a check against Task 2. Claude re-read the assignment, moved the same rules and tests into this app, and added this page, the skill and the link check, which the first version did not have.",
  "Prompt 3 was an audit. Claude worked six cases out with plain arithmetic, separately from the app's code, then compared them with the screen and fixed the two places where they differed.",
  "Prompts 4 and 5 added the monthly research. Claude opened every source page before writing a row, dropped 17 candidates that failed a test, and left the list at 10 instead of padding it.",
  "Prompt 6 put every page in a shared header, moved the screens onto shadcn and uimaxx.ing components, rewrote the copy, and added a check that follows every link.",
  "Prompt 7 asked for a product review. Claude listed what made the app read as a project and rebuilt the homepage as three steps, with the result beside the inputs, each control answered and explained in one place, and a single next step at the end.",
  "Prompt 8 put a contact and a draft message on each research card. The five drafts from the outreach document are shown word for word, one new draft was written for the one eligible group that had none, and the four groups on hold get no draft.",
  "Prompt 9 asked for plain language. Claude replaced the finance terms with everyday ones (purchases, checking, extra hours), cut the supporting lines under headings, and moved the working behind one “How this is worked out” toggle. The sums did not change.",
];

/** Commands to run it again. */
export const COMMANDS: { cmd: string; what: string }[] = [
  { cmd: "npm install", what: "Once, after copying the folder. Needs Node 20 or newer." },
  { cmd: "npm run dev", what: "Starts the app on your machine and prints the address to open." },
  { cmd: "npm run check", what: "Lint, type checks and all tests. Run it after every change." },
  {
    cmd: "npm run check:links",
    what: "Builds the app, opens every page, and follows every link on it. It fails on a dead link, on a page the homepage does not link to, and on an in-page link with no target.",
  },
  { cmd: "npm run research:check -- <csv>", what: "Checks a month's research file against the research rules." },
  { cmd: "npm run build", what: "Production build. This is what a host such as Vercel runs." },
];

export const MONTHLY: string[] = [
  "Run the link check. If a Volopay page has moved, update src/content/links.json. If a research source has gone, replace it in that month's CSV or drop the row.",
  "Re-read the two Volopay pages. If they no longer describe spend limits, approvals or visibility, change the “Where Volopay could fit” wording to match.",
  "Review the illustrative defaults with anything learned from real conversations. Keep them labelled as illustrative unless a customer has agreed to their figures being used.",
  "Run the full check, then open the page on a phone and on a laptop.",
  "Redeploy, and send the same unlisted link.",
];

/** Where to make the usual small changes. */
export const CHANGES: { want: string; where: string }[] = [
  { want: "Change a default, a range or a label", where: "FIELDS in src/lib/calc.ts" },
  { want: "Add or remove an input", where: "FIELDS and compute in src/lib/calc.ts, then a test in src/lib/calc.test.ts" },
  { want: "Change a control question or its note", where: "CONTROLS and recommend in src/lib/calc.ts" },
  { want: "Change what the copied summary says", where: "buildSummary in src/lib/calc.ts" },
  { want: "Change the reference links", where: "src/content/links.json" },
  { want: "Change the panel or product-fit wording", where: "src/components/ReadinessCheck.tsx" },
  { want: "Add a page", where: "src/content/nav.ts, then a folder under src/app" },
  { want: "Change this page", where: "src/content/runbook.ts" },
];

export const EXAMPLE_REQUESTS: string[] = [
  "Add an input for petty cash transactions per outlet each month and include it in the transaction totals. Update the tests.",
  "Change the default to 12 outlets today and 8 planned.",
  "Add a fourth control question about who can add a new vendor.",
];

/** Faults found in Claude's work during the build, and what was done. */
export const CORRECTIONS: { wrong: string; fix: string }[] = [
  {
    wrong: "On a phone, the table headers ran together and read “TodayProjected”.",
    fix: "Found in the 375 px browser check. Spacing added between the header cells.",
  },
  {
    wrong: "The “How calculations work” toggle was 31 px tall, too small to tap reliably.",
    fix: "Found by measuring every control in the browser. Raised to 45 px.",
  },
  {
    wrong: "Opening the “Discuss one workflow” panel put keyboard focus on the first link, so a screen reader skipped the explanation above it.",
    fix: "Focus now lands on the panel heading.",
  },
  {
    wrong: "With zero hours, the chart left an empty gap where the bars had been.",
    fix: "Bars are removed at zero and the value sits at the baseline.",
  },
  {
    wrong: "Hours of 10 or more were rounded to one decimal, so 533.33 showed as 533.3.",
    fix: "Found by an audit against six cases worked by hand. Hours now show two decimals at every size, and the six cases are in the tests.",
  },
  {
    wrong: "The headline number and its unit had no space between them in the page text, so it read “+15hours” to a screen reader or when copied.",
    fix: "Found in the same audit. A real space was added.",
  },
  {
    wrong: "The homepage was a stack of eight equal cards with no order to them, the same disclaimer three times, a large text box nobody needed, and project notes in the main navigation. It read as a project, not a product.",
    fix: "Rebuilt as three numbered steps with one headline, one primary action and one next step. The text box became a copy button, and the team pages sit apart in the header.",
  },
  {
    wrong: "The inputs described what the validator accepts (“Whole number, 1 to 1,000”) instead of what the number means.",
    fix: "Each input now has a slider and a unit, and a hint only where the meaning needs explaining. The range appears only when a value breaks it.",
  },
  {
    wrong: "The research page could only be reached from this page, so nobody starting at the homepage would find it.",
    fix: "Every page now sits in one list that feeds the header and the link check. A page missing from the homepage fails the check.",
  },
  {
    wrong: "The chart bars animated their width, which makes the browser lay the row out again on every frame.",
    fix: "The bars now move with a transform, and buttons name the properties they animate instead of animating everything.",
  },
  {
    wrong: "Some of the first copy read as machine-written. One card opened with “A potential fit, not a promise.” and the homepage opened with a question it then answered.",
    fix: "The copy was reviewed against a list of those patterns and rewritten as plain statements.",
  },
  {
    wrong: "Claude capped staff cost at ₹1,00,000 an hour. The brief gave no range for that field.",
    fix: "Kept as a sanity limit, and listed under limitations as an addition so nobody reads it as part of the brief.",
  },
  {
    wrong: "The first version was a single HTML file with no record of how it was made, so Task 2's “run it again next month” was not covered.",
    fix: "Rebuilt as this app with the prompts, the rerun steps, a skill and a link check.",
  },
];

export const LIMITATIONS: string[] = [
  "The model is linear. Every outlet is assumed to have the same transaction count and the same minutes per transaction, with no seasonality, ramp-up or economies of scale.",
  "The defaults are an illustrative scenario. They are not customer data and not an industry average.",
  "The cost figure is an estimated workload cost under fixed assumptions. It is not a saving and not a forecast.",
  "The control notes repeat self-reported answers. They are not an audit, and there is no risk score.",
  "The ₹1,00,000 an hour ceiling on staff cost was added in the build. It is not in the brief.",
  "Figures on screen are rounded, so a displayed difference can be off by the last digit.",
  "Nothing is saved. Reloading the page clears what was entered.",
  "“Discuss one workflow with Volopay” opens information only. It contacts nobody.",
  "Not tested with a screen reader by a person, on Safari, or on a physical phone. Light theme only.",
  "The pages this app links to belong to other people and can change. The link check catches a dead link, but it cannot tell when the wording on a page has changed.",
  "Some news sites refuse automated visits. The link check reports those as blocked instead of dead, and they need opening by hand.",
];

/** Where the interface pieces come from. */
export const COMPONENTS: { source: string; use: string }[] = [
  {
    source: "shadcn/ui",
    use: "Buttons, inputs, sliders, labels, cards, tables, the Yes / No / Unsure control, the expanding sections, the panel behind “Discuss one workflow”, and the loading placeholders.",
  },
  {
    source: "uimaxx.ing: Ticker Text",
    use: "The headline figure. Each digit rolls in when the number changes, so a new result is noticed without a flash.",
  },
  {
    source: "uimaxx.ing: Tabs",
    use: "The page links in the header. Adapted so each tab is a link and the current page is marked.",
  },
  {
    source: "uimaxx.ing: Back / Next Pills",
    use: "The previous and next page links at the foot of every page. Adapted so each pill is a link with the page's name.",
  },
  {
    source: "Motion",
    use: "Sections rise into place once as they are scrolled to, the bars grow when first seen, and a hairline under the header fills as the page scrolls. Only position and opacity are animated, nothing replays, and all of it is switched off for anyone who asks their device for reduced motion.",
  },
  {
    source: "Why the uimaxx.ing pieces are adapted",
    use: "The library ships with a dark theme and its own stylesheet. The three components keep their licence notice and their motion, and take this app's light colours.",
  },
];

/** What was tested, and how. */
export const TESTED: { what: string; how: string }[] = [
  { what: "Formulas", how: "Every output at the defaults, with a staff cost, with decimal minutes, and six audit cases worked by hand." },
  { what: "Edge cases", how: "No additional outlets, zero transactions, zero minutes, everything at zero (no division by zero), and every input at its maximum." },
  { what: "Validation", how: "Both ends of every range, blanks, decimals in whole-number fields, negatives, exponents, commas, text and oversized numbers." },
  { what: "Control notes", how: "All Unsure, mixed, all Yes, and missing answers, which count as Unsure and are never guessed." },
  { what: "Research file", how: "It loads, stays in rank order, names no unverified person, labels every pain as a hypothesis and holds no email address." },
  { what: "Links", how: "Every page is opened and every link on it followed. Internal links must land on a real page, in-page links must have a target, and every page must be linked from the homepage." },
  { what: "Page safety", how: "The tool links only to the two official Volopay pages, makes no network or storage calls, and has no form that posts anywhere. The research page links only to the sources in its CSV." },
  { what: "In a browser", how: "Desktop and phone widths, keyboard-only entry, the panel opening and closing with focus returned, copy, reset, and no sideways scrolling." },
];
