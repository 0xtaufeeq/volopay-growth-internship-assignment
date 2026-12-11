// Dead-link check. Serves the built app, opens every page starting from the homepage,
// and follows every link it finds.
//
// It fails when:
//   - an internal link does not land on a real page
//   - an in-page link (#something) has no element with that id on its page
//   - a page listed in src/content/nav.ts is not linked from the homepage
//   - an external link is gone (404, 410, a server error, or no answer)
// It warns when a site refuses automated visits, because that is not the same as dead.
//
// Run from the project folder:  npm run check:links   (this builds the app first)

import { spawn, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { devNull } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5391;
const ORIGIN = "http://127.0.0.1:" + PORT;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

const failures = [];
const warnings = [];
let checkedExternal = 0;

// Pages the app says it has. Read as text so this script needs no build step of its own.
const navPages = [...readFileSync(join(root, "src", "content", "nav.ts"), "utf8").matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1]);

function hrefsOf(html) {
  return [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
}
function idsOf(html) {
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(ORIGIN + "/", { signal: AbortSignal.timeout(2000) });
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

// One visit. Some sites answer a script differently from a browser, so a refusal is asked again with curl.
async function visit(url) {
  let status = 0;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "en-IN,en;q=0.9" },
      signal: AbortSignal.timeout(30000),
    });
    status = res.status;
  } catch {
    status = 0;
  }
  if (status === 200) return status;
  try {
    const out = execFileSync("curl", ["-sL", "--max-time", "40", "-A", UA, "-o", devNull, "-w", "%{http_code}", url], { encoding: "utf8" });
    const viaCurl = Number(out.trim());
    if (viaCurl) return viaCurl;
  } catch {
    // curl missing or failed; keep the first answer
  }
  return status;
}

// A link is only called dead after three tries, with a pause between them.
// A slow or briefly overloaded site is not a dead link.
async function externalStatus(url) {
  let status = 0;
  for (let attempt = 1; attempt <= 3; attempt++) {
    status = await visit(url);
    if (status === 200 || [401, 403, 404, 406, 410, 429].includes(status)) return status;
    if (attempt < 3) await new Promise((r) => setTimeout(r, 3000 * attempt));
  }
  return status;
}

const server = spawn(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "start", root, "--port", String(PORT)], {
  stdio: "ignore",
});

try {
  if (!(await waitForServer())) {
    console.log("  FAIL  The built app did not start. Run `npm run build` and try again.");
    process.exitCode = 1;
  } else {
    // Walk the site from the homepage.
    const pages = new Map(); // path -> html
    const queue = ["/"];
    const linkedFrom = new Map(); // path -> first page that links to it
    const external = new Map(); // url -> page it was found on

    while (queue.length) {
      const path = queue.shift();
      if (pages.has(path)) continue;
      const res = await fetch(ORIGIN + path, { redirect: "manual" });
      if (res.status !== 200) {
        failures.push("Internal link " + path + " returns " + res.status + " (linked from " + (linkedFrom.get(path) ?? "nowhere") + ").");
        pages.set(path, "");
        continue;
      }
      const html = await res.text();
      pages.set(path, html);
      const ids = idsOf(html);

      for (const href of hrefsOf(html)) {
        if (href === "" || href === "#") {
          failures.push("Empty link on " + path + ".");
        } else if (href.startsWith("#")) {
          if (!ids.has(href.slice(1))) failures.push("In-page link " + href + " on " + path + " has no target.");
        } else if (/^https?:\/\//.test(href)) {
          if (!external.has(href)) external.set(href, path);
        } else if (href.startsWith("/")) {
          const [target, hash] = href.split("#");
          if (!linkedFrom.has(target)) linkedFrom.set(target, path);
          if (!pages.has(target) && !queue.includes(target)) queue.push(target);
          if (hash) linkedFrom.set(target + "#" + hash, path);
        } else {
          failures.push("Unexpected link form " + JSON.stringify(href) + " on " + path + ".");
        }
      }
    }

    // Links to an id on another page.
    for (const [key, from] of linkedFrom) {
      if (!key.includes("#")) continue;
      const [target, hash] = key.split("#");
      if (pages.get(target) && !idsOf(pages.get(target)).has(hash)) failures.push("Link " + key + " on " + from + " has no target.");
    }

    // Every page must be one click from the homepage.
    const home = new Set(hrefsOf(pages.get("/") ?? ""));
    for (const p of navPages) {
      if (!home.has(p)) failures.push("The homepage does not link to " + p + ".");
      if (!pages.get(p)) failures.push("The page " + p + " is listed in the navigation but does not load.");
    }
    // And every official reference must be on the homepage too.
    const official = JSON.parse(readFileSync(join(root, "src", "content", "links.json"), "utf8")).map((l) => l.href);
    for (const url of official) if (!home.has(url)) failures.push("The homepage does not link to " + url + ".");

    // A made-up address should give a proper not-found page with a way back, not a dead end.
    const missing = await fetch(ORIGIN + "/this-page-does-not-exist");
    const missingHtml = await missing.text();
    if (missing.status !== 404) failures.push("A made-up address returned " + missing.status + " instead of 404.");
    if (!hrefsOf(missingHtml).includes("/")) failures.push("The not-found page has no link back to the homepage.");

    for (const p of [...pages.keys()].sort()) console.log("  page  " + p + "  (" + hrefsOf(pages.get(p)).length + " links)");

    // External links. Different sites are checked side by side, but each site gets one request
    // at a time, because several at once make some sites drop the connection.
    const byHost = new Map();
    for (const url of external.keys()) {
      const host = new URL(url).host;
      byHost.set(host, [...(byHost.get(host) ?? []), url]);
    }
    await Promise.all(
      [...byHost.values()].map(async (urls) => {
        for (const url of urls) {
          const status = await externalStatus(url);
          checkedExternal++;
          if (status === 200) console.log("  ok    200  " + url);
          else if ([401, 403, 406, 429].includes(status)) {
            warnings.push(url + " answered " + status + " to the checker (found on " + external.get(url) + "). Open it by hand.");
            console.log("  warn  " + status + "  " + url);
          } else {
            failures.push("External link " + url + " returned " + (status || "no answer after three tries") + " (found on " + external.get(url) + ").");
            console.log("  FAIL  " + (status || "---") + "  " + url);
          }
          await new Promise((r) => setTimeout(r, 400));
        }
      }),
    );

    console.log("");
    for (const w of warnings) console.log("  warn  " + w);
    for (const f of failures) console.log("  FAIL  " + f);
    console.log("\n" + pages.size + " pages, " + checkedExternal + " external links, " + failures.length + " dead or broken, " + warnings.length + " blocked.");
    process.exitCode = failures.length ? 1 : 0;
  }
} finally {
  server.kill();
}
