// Weekly policy watcher. Run by GitHub Actions (see .github/workflows/policy-watch.yml).
//
// 1. Fetches each linked PARS page and fingerprints it.
// 2. Saves the current page text to policy-live.json (shown in the app as "Current text from PARS").
//    This part is automatic.
// 3. If a page changed since the approved baseline, its cards get the "Policy revised" banner
//    (policy-status.json).
// 4. If an ANTHROPIC_API_KEY is set, Claude drafts updated wording for the affected cards. The draft goes into a
//    pull request (card-updates.js + new baseline). Merging the pull request approves it: the cards update and
//    the banner clears. Closing it rejects the draft; the banner stays until you approve manually.
//
// Manual approval (cards already reviewed):  node watch/check-policies.mjs --approve
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const P = (p) => new URL(p, root);
const readJSON = async (p, d) => { try { return JSON.parse(await readFile(P(p), "utf8")); } catch { return d; } };
const sources = await readJSON("watch/policy-sources.json", []);
const baseline = await readJSON("watch/baseline.json", {});
const live = await readJSON("policy-live.json", { updated: null, pages: {} });
const approve = process.argv.includes("--approve");
const KEY = process.env.ANTHROPIC_API_KEY || "";
const MODEL = process.env.WWASD_MODEL || "claude-sonnet-5-5";

function normalize(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/Printed:\s*\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function pageText(html) {
  const ent = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", sect: "§" };
  return html
    .replace(/<(script|style|nav|header|footer|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\s*(br|\/p|\/li|\/h\d|\/div|\/tr|\/td|\/th|\/ul|\/ol|\/table)\b[^>]*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ent[e.toLowerCase()] ?? m)
    .split("\n").map((l) => l.replace(/[ \t\r\f\v]+/g, " ").trim()).filter(Boolean)
    .filter((l) => !/^Printed:/i.test(l))
    .join("\n").slice(0, 40000);
}

// Load the cards the same way the app does (data.js + any approved card-updates.js)
async function loadCards() {
  const ctx = { window: {}, console };
  vm.createContext(ctx);
  vm.runInContext((await readFile(P("data.js"), "utf8")) + "\n;this.CARDS = CARDS;", ctx);
  let upd = {};
  try { vm.runInContext((await readFile(P("card-updates.js"), "utf8")) + "\n;this.CARD_UPDATES = CARD_UPDATES;", ctx); upd = ctx.CARD_UPDATES || {}; } catch {}
  const cards = {};
  ctx.CARDS.forEach((c) => { cards[c.id] = { ...c, ...(upd[c.id] ? upd[c.id].fields : {}) }; });
  return { cards, upd };
}

const changed = new Set(), details = [], next = { ...baseline }, changedPages = [];
for (const s of sources) {
  let html = null, error = null;
  try {
    const res = await fetch(s.url, { headers: { "User-Agent": "WWASD-policy-watch" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    html = await res.text();
  } catch (e) { error = String(e.message || e); }
  if (error) { details.push({ section: s.section, url: s.url, result: "unreachable", error }); continue; }

  const hash = createHash("sha256").update(normalize(html)).digest("hex");
  const text = pageText(html);
  const prevText = live.pages[s.url] ? live.pages[s.url].text : null;
  // automatic: keep the current policy text in the app
  if (!live.pages[s.url] || live.pages[s.url].hash !== hash) live.pages[s.url] = { section: s.section, cards: s.cards, hash, text, fetched: new Date().toISOString() };
  else live.pages[s.url].cards = s.cards;

  const prev = baseline[s.url];
  if (!prev || approve) { next[s.url] = hash; details.push({ section: s.section, url: s.url, result: prev ? "approved" : "baseline" }); }
  else if (prev !== hash) {
    s.cards.forEach((c) => changed.add(c));
    details.push({ section: s.section, url: s.url, result: "CHANGED", cards: s.cards });
    changedPages.push({ ...s, hash, text, prevText });
  } else details.push({ section: s.section, url: s.url, result: "unchanged" });
}
live.updated = new Date().toISOString();

await writeFile(P("watch/baseline.json"), JSON.stringify(next, null, 2) + "\n");
await writeFile(P("policy-live.json"), JSON.stringify(live, null, 1) + "\n");
await writeFile(P("policy-status.json"), JSON.stringify({ checked: new Date().toISOString(), changed: [...changed], details }, null, 2) + "\n");
console.log(details.map((d) => `${d.result.padEnd(11)} ${d.section}`).join("\n"));

await rm(P("watch/proposal"), { recursive: true, force: true });
await rm(P("watch/changes.md"), { force: true });
if (!changedPages.length) process.exit(0);

const list = changedPages.map((d) => `- **${d.section}** changed. Cards: ${d.cards.join(", ")}\n  ${d.url}`).join("\n");
if (!KEY) {
  await writeFile(P("watch/changes.md"), `The weekly check found policy changes. The policy text in the app has already been updated.\n\n${list}\n\nReview the cards, update data.js, then run the workflow with **approve** checked.\n\n(Add an ANTHROPIC_API_KEY secret to have card changes drafted automatically.)\n`);
  process.exit(0);
}

/* ---------- draft card changes with Claude ---------- */
const { cards, upd } = await loadCards();
const affected = [...changed].filter((id) => cards[id]);
const strip = (c) => ({ id: c.id, title: c.title, sub: c.sub, blocks: c.blocks, print: c.print });
const prompt = `You maintain "WWASD?", a quick-reference app for Los Angeles County Sheriff's Department custody sergeants and lieutenants. Each card is a short, plain-language summary of policy, written for supervisors in the field. Some policy pages the cards are built from have changed.

For each changed page you get the previous text (if known) and the current text. Then you get the affected cards as JSON.

Decide what, if anything, on each card must change so the card agrees with the CURRENT policy text. Rules:
- Change only what the policy change requires. Keep the existing wording, tone, structure, and length everywhere else.
- Never invent requirements. If the current text is unclear or the page looks like navigation or an error page, change nothing and say so.
- Keep every block of type "tool" exactly as it is, in the same position.
- Block types allowed: text, list, check, warn, note, table, kv, big, tool. Keep the same field names the existing blocks use.
- "print" holds the 3x5 pocket card HTML (front/back). Update it only if its content is now wrong, and keep it about the same length.
- Use plain words a sergeant would use. No em dashes.

Reply with JSON only, no other text:
{"updates":[{"id":"card id","reason":"one or two sentences: what changed in policy and what you changed on the card","fields":{ only the fields you changed, each given in full: "title","sub","blocks","print" }}],"no_change":[{"id":"card id","reason":"why no change is needed"}],"notes":"anything a human reviewer should check"}

${changedPages.map((d) => `=== CHANGED PAGE: ${d.section} (${d.url})\n--- PREVIOUS TEXT ---\n${d.prevText || "(not saved; this is the first saved copy)"}\n--- CURRENT TEXT ---\n${d.text}`).join("\n\n")}

=== AFFECTED CARDS ===
${JSON.stringify(affected.map((id) => strip(cards[id])), null, 1)}`;

let out = null, err = null;
try {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: 16000, messages: [{ role: "user", content: prompt }] })
  });
  const j = await res.json();
  if (!res.ok) throw new Error((j.error && j.error.message) || "HTTP " + res.status);
  const txt = j.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  out = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
} catch (e) { err = String(e.message || e); }

// validate
const okTypes = new Set(["text", "list", "check", "warn", "note", "table", "kv", "big", "tool"]);
const accepted = [], rejected = [];
for (const u of (out && out.updates) || []) {
  const c = cards[u.id], f = u.fields || {};
  let why = null;
  if (!c || !affected.includes(u.id)) why = "not an affected card";
  else if (f.blocks) {
    if (!Array.isArray(f.blocks) || f.blocks.some((b) => !b || !okTypes.has(b.type))) why = "invalid blocks";
    else {
      const tools = (x) => x.filter((b) => b.type === "tool").map((b) => JSON.stringify(b)).join("|");
      if (tools(f.blocks) !== tools(c.blocks || [])) why = "changed an interactive tool block";
    }
  }
  if (Object.keys(f).some((k) => !["title", "sub", "blocks", "print"].includes(k))) why = "changed a field it may not change";
  (why ? rejected : accepted).push({ ...u, why });
}

if (err) {
  await writeFile(P("watch/changes.md"), `The weekly check found policy changes. The policy text in the app has already been updated.\n\n${list}\n\nDrafting card changes failed: ${err}\n\nReview the cards by hand, then run the workflow with **approve** checked.\n`);
  console.log("Draft failed: " + err);
  process.exit(0);
}
await mkdir(P("watch/proposal"), { recursive: true });
const pages = changedPages.map((d) => `- [${d.section}](${d.url})`).join("\n");
let body = `## Weekly policy check: drafted card changes\n\nThese policy pages changed:\n${pages}\n\nThe policy text in the app (\"Current text from PARS\") has already been updated.\n\n`;
if (accepted.length) {
  const nextUpd = { ...upd };
  accepted.forEach((u) => { nextUpd[u.id] = { fields: { ...((upd[u.id] || {}).fields || {}), ...u.fields }, reason: u.reason, drafted: new Date().toISOString(), pages: changedPages.filter((d) => d.cards.includes(u.id)).map((d) => d.section) }; });
  await writeFile(P("watch/proposal/card-updates.js"), `/* Card changes drafted by the weekly policy check and approved by merging the pull request.\n   Each entry replaces those fields of the card in data.js. Delete an entry to go back to data.js. */\nconst CARD_UPDATES = ${JSON.stringify(nextUpd, null, 1)};\n`);
  body += `### Proposed changes\n\n` + accepted.map((u) => {
    const c = cards[u.id], f = u.fields;
    let s = `#### ${c.title} (\`${u.id}\`)\n${u.reason}\n`;
    for (const k of Object.keys(f)) {
      s += `\n<details><summary>${k}: before / after</summary>\n\n**Before**\n\`\`\`json\n${JSON.stringify(c[k], null, 1)}\n\`\`\`\n**After**\n\`\`\`json\n${JSON.stringify(f[k], null, 1)}\n\`\`\`\n</details>\n`;
    }
    return s;
  }).join("\n");
}
if (out && out.no_change && out.no_change.length) body += `\n### No change needed\n` + out.no_change.map((n) => `- \`${n.id}\`: ${n.reason}`).join("\n") + "\n";
if (rejected.length) body += `\n### Drafts set aside (failed checks)\n` + rejected.map((r) => `- \`${r.id}\`: ${r.why}`).join("\n") + "\n";
if (out && out.notes) body += `\n### Notes for the reviewer\n${out.notes}\n`;
body += `\n---\n**To approve:** check the changes above against the policy pages, then merge this pull request. The cards update and the \"Policy revised\" banner clears.\n**To reject:** close this pull request and update the cards by hand, then run the workflow with **approve** checked.\n`;
// what main should look like after approval: baseline accepts the new pages, banner cleared for them
const approvedBase = { ...next }; changedPages.forEach((d) => { approvedBase[d.url] = d.hash; });
await writeFile(P("watch/proposal/baseline.json"), JSON.stringify(approvedBase, null, 2) + "\n");
await writeFile(P("watch/proposal/policy-status.json"), JSON.stringify({ checked: new Date().toISOString(), changed: [], details: details.map((d) => (d.result === "CHANGED" ? { ...d, result: "approved" } : d)) }, null, 2) + "\n");
await writeFile(P("watch/pr-body.md"), body);
console.log(`Drafted ${accepted.length} card update(s); ${rejected.length} set aside${err ? "; error: " + err : ""}.`);
