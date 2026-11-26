// Weekly policy watcher. Run by GitHub Actions (see .github/workflows/policy-watch.yml).
// Fetches each linked PARS page, fingerprints the text, and compares with the last approved fingerprint.
// Changed pages flag their cards in policy-status.json, which the app reads to show a "Policy revised" banner.
//
// To approve after you've reviewed and updated the cards:  node watch/check-policies.mjs --approve
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const sources = JSON.parse(await readFile(new URL("watch/policy-sources.json", root), "utf8"));
const baselinePath = new URL("watch/baseline.json", root);
const statusPath = new URL("policy-status.json", root);
const approve = process.argv.includes("--approve");

let baseline = {};
try { baseline = JSON.parse(await readFile(baselinePath, "utf8")); } catch {}

function normalize(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/Printed:\s*\S+/gi, " ")          // ignore print-date stamps
    .replace(/\s+/g, " ")
    .trim();
}

const changed = new Set();
const details = [];
const next = { ...baseline };

for (const s of sources) {
  let hash = null, error = null;
  try {
    const res = await fetch(s.url, { headers: { "User-Agent": "WWASD-policy-watch" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    hash = createHash("sha256").update(normalize(await res.text())).digest("hex");
  } catch (e) { error = String(e.message || e); }

  const prev = baseline[s.url];
  if (error) {
    details.push({ section: s.section, url: s.url, result: "unreachable", error });
    continue; // a fetch failure alone doesn't flag cards
  }
  if (!prev || approve) {
    next[s.url] = hash;
    details.push({ section: s.section, url: s.url, result: prev ? "approved" : "baseline" });
  } else if (prev !== hash) {
    s.cards.forEach((c) => changed.add(c));
    details.push({ section: s.section, url: s.url, result: "CHANGED", cards: s.cards });
  } else {
    details.push({ section: s.section, url: s.url, result: "unchanged" });
  }
}

await writeFile(baselinePath, JSON.stringify(next, null, 2) + "\n");
await writeFile(statusPath, JSON.stringify({ checked: new Date().toISOString(), changed: [...changed], details }, null, 2) + "\n");

const flagged = details.filter((d) => d.result === "CHANGED");
console.log(details.map((d) => `${d.result.padEnd(11)} ${d.section}`).join("\n"));
if (flagged.length) {
  // Exposed to the workflow so it can open an issue.
  const body = flagged.map((d) => `- **${d.section}** changed. Cards: ${d.cards.join(", ")}\n  ${d.url}`).join("\n");
  await writeFile(new URL("watch/changes.md", root), `The weekly check found policy changes:\n\n${body}\n\nReview the cards, update data.js, then run \`node watch/check-policies.mjs --approve\` and commit.\n`);
}
