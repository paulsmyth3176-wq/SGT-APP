/* WWASD? app logic. Content lives in data.js and policytext.js. */
(function () {
  "use strict";

  /* ================= basics ================= */
  const KEY = "wwasd:";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(KEY + k); } catch (e) {} }
  };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const strip = (h) => String(h).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));
  const catName = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
  const main = $("#main");
  let policyStatus = { changed: [] };
  let policyLive = { pages: {} };
  if (typeof CARD_UPDATES !== "undefined") CARDS.forEach((c) => { const u = CARD_UPDATES[c.id]; if (u && u.fields) Object.assign(c, u.fields); });
  const pad = (n) => String(n).padStart(2, "0");
  const fmtTime = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
  const fmtDT = (d) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()} ${fmtTime(d)}`;
  const longDate = (d) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const hrs = (d) => pad(d.getHours()) + pad(d.getMinutes());
  const isDesktop = () => window.matchMedia("(min-width: 900px)").matches;

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Copied"); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Copied"); } catch (e2) { toast("Copy not available here"); }
      ta.remove();
    }
  }
  // two-tap confirm on a button
  function armed(btn, label) {
    const now = Date.now();
    if (btn._armedAt && now - btn._armedAt < 4000) { btn._armedAt = 0; return true; }
    btn._armedAt = now; btn.dataset.orig = btn.dataset.orig || btn.textContent; btn.textContent = label;
    setTimeout(() => { if (btn._armedAt && Date.now() - btn._armedAt >= 3900) { btn._armedAt = 0; btn.textContent = btn.dataset.orig; } }, 4000);
    return false;
  }

  /* ================= My Info ================= */
  const me = () => store.get("me", { rank: "Sergeant", last: "", emp: "", facility: "" });
  const meIntro = () => { const m = me(); return m.last && m.emp ? `${m.rank} ${m.last} #${m.emp}` : null; };

  /* ================= voice / alerts ================= */
  const voiceCfg = () => store.get("voice", { mode: "voice", uri: "", rate: 1 });
  let beepCtx = null;
  function beep() {
    try {
      beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = beepCtx.createOscillator(), g = beepCtx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(beepCtx.destination);
      g.gain.setValueAtTime(0.18, beepCtx.currentTime); o.start(); o.stop(beepCtx.currentTime + 0.35);
    } catch (e) {}
  }
  function vibrate() { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} }
  function speak(text, force) {
    const c = voiceCfg();
    if (!force && Date.now() < store.get("muteUntil", 0)) return;
    if (c.mode === "silent" && !force) return;
    if (c.mode !== "silent") vibrate();
    if (c.mode === "vibrate" && !force) return;
    if ((c.mode === "voice" || force) && "speechSynthesis" in window) {
      try {
        const u = new SpeechSynthesisUtterance(text);
        const v = speechSynthesis.getVoices().find((x) => x.voiceURI === c.uri); if (v) u.voice = v;
        u.rate = c.rate || 1; u.lang = (v && v.lang) || "en-US";
        speechSynthesis.speak(u); return;
      } catch (e) {}
    }
    beep();
  }
  if ("speechSynthesis" in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch (e) {} }

  /* ================= wake lock ================= */
  let wakeLock = null, wakeWanted = false;
  async function wake(on) {
    wakeWanted = on;
    try {
      if (on && "wakeLock" in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); }
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && wakeWanted) wake(true); });

  /* ================= favorites / recents ================= */
  const favs = () => store.get("favs", []);
  const isFav = (id) => favs().includes(id);
  function toggleFav(id) { let f = favs(); f = f.includes(id) ? f.filter((x) => x !== id) : [id, ...f]; store.set("favs", f); }
  function pushRecent(id) { let r = store.get("recent", []).filter((x) => x !== id); r.unshift(id); store.set("recent", r.slice(0, 6)); }
  const isRevised = (c) => (policyStatus.changed || []).includes(c.id);

  /* ================= sidebar / home / lists ================= */
  function renderSide(activeId) {
    const link = (c) => `<a href="#/card/${c.id}" class="${c.id === activeId ? "on" : ""}">${esc(c.title)}</a>`;
    let h = `<a href="#/" class="${!activeId ? "on" : ""}">Home</a>`;
    h += `<h4>Pocket Cards</h4>` + CARDS.filter((c) => c.pocket).map(link).join("") + `<a href="#/print" class="${activeId === "#print" ? "on" : ""}">&#128424; Print pocket cards</a>`;
    CATEGORIES.forEach((cat) => {
      h += `<h4>${esc(cat.name)}</h4>`;
      CARDS.filter((c) => c.cat === cat.id).forEach((c) => { h += link(c); });
    });
    $("#side").innerHTML = h;
  }
  const row = (c) => `<a class="row" href="#/card/${c.id}"><div><b>${esc(c.title)}${c.pocket ? '<span class="badge">POCKET</span>' : ""}${isRevised(c) ? '<span class="badge rev">REVISED</span>' : ""}</b><small>${esc(c.sub || "")}</small></div><span class="arrow">&rsaquo;</span></a>`;

  function renderHome() {
    const f = favs().map((id) => byId[id]).filter(Boolean);
    const r = store.get("recent", []).map((id) => byId[id]).filter(Boolean);
    let h = `<div class="hero"><img src="icons/icon-192.png" alt=""><div><h1>${esc(APP.long)}</h1><p>Custody sergeant quick reference &middot; content checked ${esc(APP.checked)}</p></div></div>`;
    h += installBanner();
    const dd = store.get("death", null);
    if (dd) h += `<a class="row hb red" href="#/card/inmatedeath"><div><b>Inmate death incident open</b><small>${esc(dd.f.last ? dd.f.last.toUpperCase() : "Started " + fmtDT(new Date(dd.created)))} &middot; tap to continue</small></div><span class="arrow">&rsaquo;</span></a>`;
    const pc = pkgCounts();
    if (pc.over || pc.soon) h += `<a class="row hb ${pc.over ? "red" : "amber"}" href="#/card/package"><div><b>Force packages: ${pc.over ? pc.over + " overdue" : ""}${pc.over && pc.soon ? ", " : ""}${pc.soon ? pc.soon + " due soon" : ""}</b><small>Open the tracker</small></div><span class="arrow">&rsaquo;</span></a>`;
    if (!meIntro()) h += `<a class="row" href="#/card/settings" style="border-color:var(--gold)"><div><b>Set up My Info</b><small>Your rank, name, and employee number fill in the interview introductions.</small></div><span class="arrow">&rsaquo;</span></a>`;
    h += `<h2 class="sec">Pocket cards</h2><div class="chips">${CARDS.filter((c) => c.pocket).map((c) => `<a class="chip gold" href="#/card/${c.id}">${esc(c.title)}</a>`).join("")}</div>`;
    if (f.length) h += `<h2 class="sec">Favorites</h2><div class="list">${f.map(row).join("")}</div>`;
    h += `<h2 class="sec">Categories</h2><div class="grid">${CATEGORIES.map((cat) => {
      const n = CARDS.filter((c) => c.cat === cat.id).length;
      return `<a class="tile" href="#/cat/${cat.id}"><span class="ic">${cat.icon}</span><b>${esc(cat.name)}</b><small>${n} card${n > 1 ? "s" : ""}</small></a>`;
    }).join("")}</div>`;
    if (r.length) h += `<h2 class="sec">Recent</h2><div class="list">${r.slice(0, 4).map(row).join("")}</div>`;
    main.innerHTML = h;
  }
  function renderCat(id) {
    const cat = catName[id]; if (!cat) return renderHome();
    main.innerHTML = `<div class="crumbs"><a href="#/">Home</a></div><h1 style="margin:0 0 12px">${cat.icon} ${esc(cat.name)}</h1><div class="list">${CARDS.filter((c) => c.cat === id).map(row).join("")}</div>`;
  }

  /* ================= search ================= */
  function blockText(o) {
    if (typeof o === "string") return o;
    if (Array.isArray(o)) return o.map(blockText).join(" ");
    if (o && typeof o === "object") return Object.keys(o).filter((k) => !["type", "tool", "preset", "id"].includes(k)).map((k) => blockText(o[k])).join(" ");
    return "";
  }
  const extraText = { notify: NOTIFY_ITEMS.map((i) => i.t).join(" "), lesslethal: LESS_LETHAL.map((w) => w.name).join(" "), limitations: LIMIT_TECHNIQUES.map((t) => t.label).join(" "), inmatedeath: (typeof DEATH !== "undefined" ? [DEATH.medical, DEATH.first, DEATH.command, DEATH.next].flat().join(" ") + " " + DEATH.book.map((g) => g.items.join(" ")).join(" ") + " " + DEATH.homicide.map((q) => q.q).join(" ") : ""), contacts: CONTACTS.map((c) => c.unit + " " + (c.after ? c.after.unit : "")).join(" ") };
  const index = CARDS.map((c) => ({
    c, title: c.title.toLowerCase(),
    text: [c.title, c.sub, c.tags, (c.sources || []).map((s) => s.label).join(" "), blockText(c.blocks), extraText[c.id] || ""].map(strip).join(" ").toLowerCase()
  }));
  function search(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return index.map((e) => {
      let score = 0;
      for (const t of terms) { if (!e.text.includes(t)) return null; if (e.title.includes(t)) score += 5; if ((e.c.tags || "").toLowerCase().includes(t)) score += 2; score += 1; }
      return { c: e.c, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.c);
  }
  function snippet(c, q) {
    const t = strip(blockText(c.blocks) + " " + (extraText[c.id] || ""));
    const term = q.toLowerCase().split(/\s+/).filter(Boolean)[0] || "";
    const i = t.toLowerCase().indexOf(term);
    if (i < 0) return esc(c.sub || "");
    const s = Math.max(0, i - 50), part = t.slice(s, i + 90);
    return (s ? "&hellip;" : "") + esc(part).replace(new RegExp("(" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>") + "&hellip;";
  }
  function renderSearch(q) {
    const res = search(q);
    main.innerHTML = `<h2 class="sec" style="margin-top:0">${res.length} result${res.length === 1 ? "" : "s"} for &ldquo;${esc(q)}&rdquo;</h2>` +
      (res.length ? `<div class="list">${res.map((c) => `<a class="row" href="#/card/${c.id}"><div><b>${esc(c.title)}</b><small style="white-space:normal">${snippet(c, q)}</small></div><span class="arrow">&rsaquo;</span></a>`).join("")}</div>`
        : `<p class="empty">No cards match. Try fewer words, or a policy number like &ldquo;7-03&rdquo;.</p>`);
  }

  /* ================= policy text ================= */
  function policyHTML(keys, label) {
    keys = (keys || []).filter((k) => POLICY[k]);
    if (!keys.length) return "";
    return `<details class="pol"><summary>${label || "Show policy text"}</summary>${keys.map((k) => {
      const p = POLICY[k];
      return `<div class="pe"><div class="peh"><b>${esc(p.src)}</b>${p.exact ? '<span class="tagx ok">Exact text</span>' : '<span class="tagx sum">Summary &ndash; not policy text</span>'}${p.url ? `<a href="${p.url}" target="_blank" rel="noopener">Open on PARS &#8599;</a>` : ""}</div>${p.exact ? "" : '<p class="sumnote">The exact wording is on PARS. This summary is for orientation only.</p>'}<div class="pt">${p.html}</div></div>`;
    }).join("")}</details>`;
  }

  function liveHTML(c) {
    const pages = Object.entries(policyLive.pages || {}).filter(([, p]) => (p.cards || []).includes(c.id) && p.text);
    const upd = typeof CARD_UPDATES !== "undefined" && CARD_UPDATES[c.id];
    let h = "";
    if (upd) h += `<p class="muted" style="font-size:.8rem;margin:8px 0 0">Card updated ${upd.drafted ? new Date(upd.drafted).toLocaleDateString() : ""} after a policy change (reviewed and approved): ${esc(upd.reason || "")}</p>`;
    if (!pages.length) return h;
    return h + `<details class="pol"><summary>Current text from PARS</summary>${pages.map(([url, p]) => `<div class="pe"><div class="peh"><b>${esc(p.section)}</b><span class="tagx ok">Auto-updated ${p.fetched ? new Date(p.fetched).toLocaleDateString() : ""}</span><a href="${esc(url)}" target="_blank" rel="noopener">Open on PARS &#8599;</a></div><div class="pt">${p.text.split("\n").map((l) => `<p>${esc(l)}</p>`).join("")}</div></div>`).join("")}</details>`;
  }

  function showHowto(id) {
    const hw = HOWTO[id]; if (!hw) return;
    store.set("howSeen:" + id, true);
    const hint = $(".howhint", main); if (hint) hint.remove();
    let o = $("#howto"); if (o) o.remove();
    o = document.createElement("div"); o.id = "howto"; o.className = "howscreen";
    o.innerHTML = `<div class="howin" role="dialog" aria-label="How to use"><div class="medtop"><b>How to use: ${esc(hw.title)}</b><button class="mini" data-howclose>Close</button></div><ol class="howl">${hw.steps.map(([t, x]) => `<li><span class="ht">${esc(t)}</span><span class="hx">${x}</span></li>`).join("")}</ol><div class="btns"><button class="btn" data-howclose>Got it</button></div></div>`;
    o.addEventListener("click", (e) => { if (e.target === o || e.target.closest("[data-howclose]")) o.remove(); });
    document.body.appendChild(o);
  }
  window.addEventListener("hashchange", () => { const o = $("#howto"); if (o) o.remove(); });

  /* ================= forms button (desktop) ================= */
  function formsHTML(c) {
    if (!c.forms || !c.forms.length) return "";
    return `<span class="formsbtn"><button class="mini" data-forms>Forms &#9662;</button><div class="formsmenu" hidden>${c.forms.map((id) => {
      const f = FORMS[id]; if (!f) return "";
      const live = f.eforms || APP.eformsLibrary;
      return `<div class="fm"><b>${esc(id === "IAB-MNF" ? f.name : id + " " + f.name)}</b><div class="fml"><a href="${esc(live)}" target="_blank" rel="noopener">eForms (current)${f.eforms ? "" : " &ndash; library"}</a>${f.copy ? `<a href="${esc(f.copy)}" target="_blank" rel="noopener">Copy${f.rev ? " (rev. " + esc(f.rev) + ")" : ""}</a>` : `<span class="muted">Copy not added yet</span>`}</div></div>`;
    }).join("")}<p class="muted" style="margin:6px 0 0;font-size:.75rem">eForms opens only on the department network.</p></div></span>`;
  }

  /* ================= blocks ================= */
  function blockHTML(c, b, bi) {
    const key = `${c.id}:${bi}`;
    switch (b.type) {
      case "text": return `<div class="blk"><p>${b.text}</p></div>`;
      case "warn": return `<div class="blk warn"><p>${b.text}</p></div>`;
      case "note": return `<div class="blk note"><p>${b.text}</p></div>`;
      case "list": return `<div class="blk">${b.title ? `<h3>${b.title}</h3>` : ""}<ul>${b.items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
      case "big": return `<div class="blk"><ol class="big">${b.items.map((i) => `<li>${i}</li>`).join("")}</ol></div>`;
      case "kv": return `<div class="blk">${b.title ? `<h3>${b.title}</h3>` : ""}<dl class="kv">${b.items.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>`;
      case "table": return `<div class="blk">${b.title ? `<h3>${b.title}</h3>` : ""}<div class="tscroll"><table class="t"><thead><tr>${b.head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
      case "check": {
        const st = store.get("chk:" + key, []);
        return `<div class="blk"><div class="blkbar">${b.title ? `<h3>${b.title}</h3>` : "<span></span>"}<button class="mini" data-reset="${key}">Reset</button></div><ul class="chk">${b.items.map((i, ii) => `<li><label><input type="checkbox" data-chk="${key}" data-i="${ii}" ${st.includes(ii) ? "checked" : ""}><span>${i}</span></label></li>`).join("")}</ul></div>`;
      }
      case "tool": return `<div class="blk tool" data-tool="${b.tool}" data-preset="${b.preset || ""}" data-key="${key}"></div>`;
      default: return "";
    }
  }

  function renderCard(id) {
    const c = byId[id]; if (!c) return renderHome();
    pushRecent(id);
    const cat = catName[c.cat];
    let h = `<div class="crumbs"><a href="#/">Home</a> &rsaquo; <a href="#/cat/${c.cat}">${esc(cat.name)}</a></div>`;
    const hw = typeof HOWTO !== "undefined" && HOWTO[c.id];
    h += `<div class="cardhead"><h1>${esc(c.title)}${c.pocket ? '<span class="badge">POCKET</span>' : ""}</h1>${hw ? `<button class="howbtn" data-howto="${c.id}">&#9432; How to use</button>` : ""}<button class="star" data-fav="${c.id}" aria-label="Favorite">${isFav(c.id) ? "&#9733;" : "&#9734;"}</button></div>`;
    if (hw && !store.get("howSeen:" + c.id, false)) h += `<div class="howhint">First time here? Tap <a href="#" data-howto="${c.id}">How to use</a> for a quick walkthrough.</div>`;
    if (c.sub) h += `<p class="cardsub">${esc(c.sub)}</p>`;
    if ((c.sources || []).length || c.forms) h += `<div class="srcs">${(c.sources || []).map((s) => s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>` : `<span>${esc(s.label)}</span>`).join("")}${formsHTML(c)}</div>`;
    if (isRevised(c)) h += `<div class="revbanner"><b>Policy revised &ndash; under review.</b> A linked policy page changed since this card was checked. Confirm against the source before relying on it.</div>`;
    h += c.blocks.map((b, bi) => blockHTML(c, b, bi)).join("");
    h += policyHTML(c.policy);
    h += liveHTML(c);
    main.innerHTML = h;
    $$(".tool", main).forEach(mountTool);
  }

  /* ================= delegated events ================= */
  main.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.chk) { const k = "chk:" + t.dataset.chk, i = +t.dataset.i; let s = store.get(k, []); s = t.checked ? [...new Set([...s, i])] : s.filter((x) => x !== i); store.set(k, s); }
    if (t.dataset.ps) {
      const pocket = CARDS.filter((c) => c.pocket).map((c) => c.id);
      let sel = store.get("printsel", pocket);
      sel = t.checked ? [...new Set([...sel, t.dataset.ps])] : sel.filter((x) => x !== t.dataset.ps);
      store.set("printsel", sel); renderPrint();
    }
  });
  main.addEventListener("click", (e) => {
    const hb = e.target.closest("[data-howto]");
    if (hb) { e.preventDefault(); showHowto(hb.dataset.howto); return; }
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.fav) { toggleFav(t.dataset.fav); t.innerHTML = isFav(t.dataset.fav) ? "&#9733;" : "&#9734;"; toast(isFav(t.dataset.fav) ? "Added to favorites" : "Removed from favorites"); }
    if (t.dataset.reset) { store.del("chk:" + t.dataset.reset); $$(`input[data-chk="${t.dataset.reset}"]`, main).forEach((i) => (i.checked = false)); }
    if (t.dataset.forms != null) { const m = t.nextElementSibling; m.hidden = !m.hidden; }
    if (t.dataset.print != null) { try { window.print(); } catch (er) {} toast("If nothing opens, use your browser’s Print command"); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".formsbtn")) $$(".formsmenu").forEach((m) => (m.hidden = true)); });

  /* ================= tools ================= */
  function mountTool(el) {
    const tool = el.dataset.tool, p = el.dataset.preset;
    ({ limits: toolLimits, lesslethal: toolLess, notify: toolNotify, packages: toolPackages, death: toolDeath, share: (el) => { el.innerHTML = `<h3>Share this app</h3>${shareHTML()}`; el.addEventListener("click", (e) => { if (e.target.closest("[data-shareapp]")) shareApp(); }); }, timer: toolTimer, interview: toolInterview, contacts: toolContacts, settings: toolSettings }[tool] || (() => {}))(el, p);
  }

  /* ---------- Limitations: Can I use this? ---------- */
  function toolLimits(el) {
    let sel = null;
    function draw() {
      let h = `<h3>Can I use this?</h3><p class="muted" style="margin:0 0 8px;font-size:.9rem">Pick the technique to see the criteria.</p><div class="opt">${(sel ? [sel] : LIMIT_TECHNIQUES).map((t) => `<button data-t="${t.id}" class="${sel && sel.id === t.id ? "on" : ""}">${esc(t.label)}</button>`).join("")}${sel ? `<button data-change style="text-align:center;color:var(--green2)">Choose a different technique</button>` : ""}</div>`;
      if (sel) {
        if (sel.deadly) h += `<div class="result no">Deadly force only</div>`;
        else h += (sel.groups || []).map((g) => `<div class="crit">${g.title ? `<h4>${esc(g.title)}</h4>` : ""}<p class="critlead">${g.crit.length > 2 ? "All of the following:" : "Both of the following:"}</p><ol>${g.crit.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div>`).join("");
        if (sel.notes.length) h += `<div class="toolnotes">${sel.notes.map((n) => `<p>${n}</p>`).join("")}</div>`;
        h += policyHTML([sel.policy], "Show policy text for this technique");
      }
      el.innerHTML = h;
    }
    el.addEventListener("click", (e) => {
      if (e.target.closest("button[data-change]")) { sel = null; draw(); return; }
      const b = e.target.closest("button[data-t]"); if (!b || (sel && sel.id === b.dataset.t)) return;
      sel = LIMIT_TECHNIQUES.find((t) => t.id === b.dataset.t); draw();
    });
    draw();
  }

  /* ---------- Less lethal distance ---------- */
  function toolLess(el) {
    let ft = store.get("llft", 20), filter = "all";
    const status = (w) => w.area ? ["area", "Area / crowd"] : ft < w.min ? ["close", "Too close"] : ft > w.max ? ["far", "Beyond max"] : ["in", "In range"];
    el.innerHTML = `<h3>How far away is the subject?</h3><div class="dist"><span class="ft"></span><input type="range" min="0" max="240" step="1" value="${ft}" aria-label="Distance in feet"><input type="number" min="0" max="400" value="${ft}" aria-label="Feet"></div><div class="filt"></div><div class="ll"></div>`;
    function draw() {
      const list = LESS_LETHAL.filter((w) => filter === "all" || status(w)[0] === "in");
      $(".ft", el).textContent = ft + " ft";
      $(".filt", el).innerHTML = `<button data-f="all" class="${filter === "all" ? "on" : ""}">All weapons</button><button data-f="in" class="${filter === "in" ? "on" : ""}">In range only</button>`;
      const scale = 240;
      $(".ll", el).innerHTML = list.map((w) => {
        const [s, sl] = status(w);
        let zone = "";
        if (w.zones && s === "in") { const z = w.zones.find((z) => ft >= z[0] && ft <= z[1]); if (z) zone = `<div class="r"><b>At ${ft} ft target:</b> ${esc(z[2])}</div>`; }
        if (w.ideal && s === "in") { const inI = ft >= w.ideal[0] && ft <= w.ideal[1]; zone = `<div class="r">${inI ? "<b>Ideal range</b> (" : "Ideal range is "}${w.ideal[0]}&ndash;${w.ideal[1]} ft${inI ? ")" : ""}</div>`; }
        const bar = w.area ? "" : `<div class="bar"><i style="left:${w.min / scale * 100}%;width:${(Math.min(w.max, scale) - w.min) / scale * 100}%"></i>${w.ideal ? `<i class="ideal" style="left:${w.ideal[0] / scale * 100}%;width:${(w.ideal[1] - w.ideal[0]) / scale * 100}%"></i>` : ""}<u style="left:${Math.min(ft, scale) / scale * 100}%"></u></div>`;
        const range = w.area ? "No minimum or maximum listed" : `Min ${w.minLabel || (w.min ? w.min + " ft" : "none")} &middot; Max ${w.maxLabel || w.max + " ft"}`;
        return `<div class="llw"><div class="h"><b>${esc(w.name)}</b><span class="st ${s}">${sl}</span></div><div class="r">${range}</div><div class="r">${esc(w.target)}</div>${zone}${bar}${w.tags.length ? `<div class="tg">${w.tags.map((t) => `<span class="${/conflict|W\/C/.test(t) ? "w" : ""}">${esc(t)}</span>`).join("")}</div>` : ""}${w.note ? `<div class="r" style="margin-top:4px">${esc(w.note)}</div>` : ""}</div>`;
      }).join("") || `<p class="empty">Nothing in range at ${ft} ft.</p>`;
    }
    el.addEventListener("input", (e) => {
      if (e.target.type === "range" || e.target.type === "number") {
        ft = Math.max(0, Math.round(+e.target.value || 0)); store.set("llft", ft);
        $(e.target.type === "range" ? "input[type=number]" : "input[type=range]", el).value = ft; draw();
      }
    });
    el.addEventListener("click", (e) => { const b = e.target.closest("button[data-f]"); if (b) { filter = b.dataset.f; draw(); } });
    draw();
  }

  /* ---------- Contacts helpers ---------- */
  const contact = (id) => CONTACTS.find((c) => c.id === id) || {};
  const telLink = (p) => p ? `<a class="tel" href="tel:${p.replace(/[^\d+]/g, "")}">${esc(p)}</a>` : `<span class="muted">Number not added yet</span>`;
  function inHours(h, d) {
    d = d || new Date();
    const day = ((d.getDay() + 6) % 7) + 1, hm = d.getHours() * 100 + d.getMinutes();
    return h.days.includes(day) && hm >= +h.start && hm < +h.end;
  }
  // The number that applies right now, plus the other one for reference.
  function contactNow(id) {
    const c = contact(id);
    if (c.hours && c.after) {
      const on = inHours(c.hours);
      const main = { unit: c.unit, phone: c.phone, label: c.hours.label };
      const aft = { unit: c.after.unit, phone: c.after.phone, label: c.after.label };
      return on ? { ...main, now: true, other: aft } : { ...aft, now: true, other: main };
    }
    return { unit: c.unit, phone: c.phone, label: "", other: c.alt || null };
  }
  function contactHTML(id, opts) {
    const n = contactNow(id), c = contact(id);
    let h = `<div class="cline"><span class="cu">${esc(n.unit)}${n.now ? ' <span class="nowtag">NOW</span>' : ""}</span>${telLink(n.phone)}${n.label ? ` <small class="muted">${esc(n.label)}</small>` : ""}</div>`;
    if (n.other && !(opts && opts.short)) h += `<div class="cline alt"><span class="cu">${esc(n.other.unit)}</span>${telLink(n.other.phone)}${n.other.label ? ` <small class="muted">${esc(n.other.label)}</small>` : ""}</div>`;
    if (c.email && !(opts && opts.short)) h += `<div class="muted" style="font-size:.85rem">Email: ${esc(c.email)}</div>`;
    return h;
  }
  const cfitSchedule = () => store.get("cfit", null) || (typeof CFIT_ROSTER !== "undefined" ? CFIT_ROSTER : null);
  function cfitToday(date) {
    const sch = cfitSchedule(); if (!sch) return { none: true };
    const d = date || new Date();
    const mk = d.getFullYear() + "-" + pad(d.getMonth() + 1);
    const e = sch.months[mk] && sch.months[mk][d.getDate()];
    return { sch, entry: e || null, expired: !e && Object.keys(sch.months).sort().pop() < mk };
  }
  function cfitHTML() {
    const t = cfitToday();
    if (t.none) return `<p class="muted">No CFIT roster available. Load the schedule on the Contacts card.</p>`;
    let h = "";
    if (t.entry) h += `<div class="oncall"><span>Today’s CFIT on-call</span><b>Sergeant ${esc(t.entry.name)}</b>${telLink(t.entry.phone)}</div>`;
    else h += `<p class="warnline">${t.expired ? "CFIT roster expired. Contact the on-call Lt." : "No one listed for today on the roster."}</p>`;
    if (t.sch.backup) h += `<p class="muted" style="margin:6px 0 0">If unable to reach the on-call sergeant: ${esc(t.sch.backup.title)} ${esc(t.sch.backup.name)} ${telLink(t.sch.backup.phone)}</p>`;
    return h;
  }

  /* ---------- Notification checker ---------- */
  function toolNotify(el) {
    let st = Object.assign({ cat: "", sel: [], tab: "all" }, store.get("notify", {}));
    const save = () => store.set("notify", st);
    const UNIT = { "IAB-CALL": "IAB", "IAB-FORM": "IAB", CFRT: "CFRT", JIU: "JIU", "JIU-CALL": "JIU" };
    function draw() {
      const sel = st.sel.map((i) => NOTIFY_ITEMS[i]).filter(Boolean);
      const has = (u) => sel.some((i) => i.u.includes(u));
      const cfit = st.cat === "2" || st.cat === "3";
      const hints = sel.some((i) => i.u.some((u) => u !== "JIU")) && st.cat === "";
      let h = `<div class="blkbar"><h3>What happened?</h3><button class="mini" data-clr>Clear</button></div>`;
      h += `<p class="lbl">Force category <span style="text-transform:none;letter-spacing:0">(Cat 2 or 3 = CFIT)</span></p><div class="seg">${[["", "None / unknown"], ["pfp", "PFP"], ["nc", "Non-Cat"], ["1", "Cat 1"], ["2", "Cat 2"], ["3", "Cat 3"]].map(([v, l]) => `<button data-cat="${v}" class="${st.cat === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      let res = "";
      if (has("IAB-CALL")) res += `<div class="nres red"><div class="nh"><b>IAB &mdash; immediate verbal notification to the on-call IAB Lt</b></div><p>The IAB Lt decides whether the Force/Shooting Response Team responds. If IAB responds, no Mandatory Notification Form; if not, complete it and email it to &ldquo;IAB Mandatory Notification.&rdquo; The W/C notifies the unit commander of any IAB response.</p><p><b>If the team responds, the sergeant only:</b> notifies the W/C, identifies witnesses, keeps involved members from communicating, preserves the scene and evidence. No inmate interview unless the IAB Lt directs.</p><div class="nc">${contactHTML("iab")}</div></div>`;
      else if (has("IAB-FORM")) res += `<div class="nres amber"><div class="nh"><b>IAB &mdash; verbal notification + Mandatory Notification Form</b></div><p>Notify the on-call IAB Lt and email the form to &ldquo;IAB Mandatory Notification.&rdquo;</p><div class="nc">${contactHTML("iab")}</div></div>`;
      if (has("CFRT")) res += `<div class="nres amber"><div class="nh"><b>CFRT &mdash; W/C notifies by phone</b></div><p>CFRT Lt decides whether to respond.</p><div class="nc">${contactHTML("cfrt")}</div></div>`;
      // CFIT box is always shown
      if (cfit) res += `<div class="nres amber"><div class="nh"><b>CFIT &mdash; contact the on-call sergeant (Category ${st.cat})</b></div>${cfitHTML()}</div>`;
      else if (hints) res += `<div class="nres amber"><div class="nh"><b>CFIT &mdash; set the force category</b></div><p>What you checked may be Category 2 or 3. CFIT is notified on all Category 2 and 3 force. Choose the category above.</p></div>`;
      else if (["pfp", "nc", "1"].includes(st.cat)) res += `<div class="nres"><div class="nh"><b>CFIT &mdash; not required</b></div><p class="muted">CFIT is notified on Category 2 and 3 force.</p></div>`;
      else res += `<div class="nres"><div class="nh"><b>CFIT</b></div><p class="muted">Set the force category above. CFIT is notified on all Category 2 and 3 force.</p></div>`;
      if (has("JIU-CALL")) res += `<div class="nres blue"><div class="nh"><b>JIU &mdash; call through SIB</b></div><p>Call SIB and ask for the JIU on-call. Give the incident location and a callback number. Do not call JIU personnel directly.</p><div class="nc">${contactHTML("jiu", { short: true })}</div><p><a href="#/card/jiu">JIU notification rules &rsaquo;</a></p></div>`;
      else if (has("JIU")) res += `<div class="nres blue"><div class="nh"><b>JIU &mdash; notification</b></div><p>Usually received through the PREA alert or Incident Alert. Call SIB for the JIU on-call if it is a fresh PREA incident, a significant assault or attempted murder, or an inmate death.</p><div class="nc">${contactHTML("jiu", { short: true })}</div><p><a href="#/card/jiu">JIU notification rules &rsaquo;</a></p></div>`;
      if (sel.some((i) => /inmate death/i.test(i.t))) res += `<a class="nres red" style="display:block;text-decoration:none;color:inherit" href="#/card/inmatedeath"><div class="nh"><b>Inmate death &mdash; open the step-by-step &rsaquo;</b></div><p>Notifications, Homicide call sheet, SH-J-431, and the Inmate Death Book.</p></a>`;
      h += `<div class="nresults">${res}</div>`;
      const tabs = [["all", "All"], ["IAB", "IAB"], ["CFRT", "CFRT"], ["CFIT", "CFIT"], ["JIU", "JIU"]];
      h += `<div class="filt" style="margin-top:14px">${tabs.map(([v, l]) => `<button data-tab="${v}" class="${st.tab === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      if (st.tab === "CFIT") {
        h += `<div class="nres" style="margin-top:6px"><p><b>Rule:</b> CFIT is notified on <b>all Category 2 and 3 uses of force</b>. Set the category above.</p>${cfitHTML()}</div>`;
      } else {
        let lastG = "";
        h += `<ul class="iabl">`;
        NOTIFY_ITEMS.forEach((it, i) => {
          if (st.tab !== "all" && !it.u.some((u) => UNIT[u] === st.tab)) return;
          if (it.g !== lastG) { h += `<li class="grp">${esc(it.g)}</li>`; lastG = it.g; }
          h += `<li><label><input type="checkbox" data-i="${i}" ${st.sel.includes(i) ? "checked" : ""}><span>${esc(it.t)} ${it.u.map((u) => `<span class="lv ${u === "IAB-CALL" ? "call" : u === "JIU" || u === "JIU-CALL" ? "jiu" : "form"}">${u === "IAB-CALL" ? "IAB CALL" : u === "IAB-FORM" ? "IAB FORM" : u === "JIU-CALL" ? "JIU CALL" : u}</span>`).join("")}</span></label></li>`;
        });
        h += `</ul>`;
      }
      el.innerHTML = h;
    }
    el.addEventListener("change", (e) => { const i = +e.target.dataset.i; if (isNaN(i)) return; st.sel = e.target.checked ? [...st.sel, i] : st.sel.filter((x) => x !== i); save(); draw(); });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.clr != null) { st = { cat: "", sel: [], tab: "all" }; save(); draw(); }
      if (b.dataset.cat != null) { st.cat = b.dataset.cat; save(); draw(); }
      if (b.dataset.tab) { st.tab = b.dataset.tab; save(); draw(); }
    });
    draw();
  }

  /* ---------- Force Package Tracker ---------- */
  const PKG_DL = [
    { id: "fr", label: "First reports", when: "Before going off duty", hours: null },
    { id: "ef", label: "eForce entry", when: "End of shift", hours: null },
    { id: "pde", label: "PDE entry", when: "24 hours", hours: 24 },
    { id: "wc", label: "W/C package to unit commander", when: "21 days", hours: 21 * 24 }
  ];
  const pkgs = () => store.get("pkgs", []);
  const savePkgs = (l) => store.set("pkgs", l);
  // status of one deadline: {due, state: done|over|soon|ok|open}
  function dlState(p, d, now) {
    now = now || Date.now();
    const inc = new Date(p.inc).getTime();
    if (p.done && p.done[d.id]) return { state: "done", due: null };
    if (!d.hours) return { state: now - inc > 24 * 36e5 ? "over" : "soon", due: null };
    const due = inc + d.hours * 36e5;
    return { due, state: now > due ? "over" : due - now < 3 * 864e5 ? "soon" : "ok" };
  }
  function pkgStatus(p, now) {
    if (p.complete) return { state: "done", next: null };
    const ss = PKG_DL.map((d) => dlState(p, d, now));
    const state = ss.some((x) => x.state === "over") ? "over" : ss.some((x) => x.state === "soon") ? "soon" : "ok";
    const nexts = ss.filter((x) => x.due).map((x) => x.due);
    return { state, next: nexts.length ? Math.min(...nexts) : null };
  }
  function pkgCounts() {
    const now = Date.now(); let over = 0, soon = 0;
    pkgs().forEach((p) => { const s = pkgStatus(p, now).state; if (s === "over") over++; else if (s === "soon") soon++; });
    return { over, soon };
  }
  const pkgTitle = (p) => [p.urn && "URN " + p.urn, p.ref && "Ref " + p.ref].filter(Boolean).join(" / ") || "Package " + fmtDT(new Date(p.inc));
  function icsFor(p) {
    const z = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const id = (p.urn || p.ref || p.id).replace(/[^\w-]/g, "");
    const tag = [p.urn && "URN " + p.urn, p.ref && "Ref " + p.ref].filter(Boolean).join(" / ") || "force package";
    const inc = new Date(p.inc);
    const pde = new Date(inc.getTime() + 24 * 36e5);
    const wc = new Date(inc.getTime() + 21 * 864e5); wc.setHours(8, 0, 0, 0);
    const ev = (uid, start, title, alarms) => ["BEGIN:VEVENT", `UID:${uid}@wwasd`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(start)}`, `DTEND:${z(new Date(start.getTime() + 30 * 6e4))}`, `SUMMARY:${title}`, `DESCRIPTION:WWASD? force package deadline. Incident ${fmtDT(inc)}.`, ...alarms.flatMap((t) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, `TRIGGER:${t}`, "END:VALARM"]), "END:VEVENT"];
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WWASD//Force Package//EN", "CALSCALE:GREGORIAN",
      ...(p.done && p.done.pde ? [] : ev(`pde-${id}-${p.id}`, pde, `PDE due: ${tag}`, ["-PT2H", "PT0M"])),
      ...(p.done && p.done.wc ? [] : ev(`wc-${id}-${p.id}`, wc, `W/C package due: ${tag}`, ["-P1D", "PT0M"])),
      "END:VCALENDAR"];
    return lines.join("\r\n");
  }
  async function addToCalendar(p) {
    const name = `Force-package-${(p.urn || p.ref || "deadlines").replace(/[^\w-]/g, "")}.ics`;
    const blob = new Blob([icsFor(p)], { type: "text/calendar" });
    try {
      const f = new File([blob], name, { type: "text/calendar" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    saveBlob(blob, name); toast("Calendar file saved. Open it to add the deadlines.");
  }
  function pkgCopy(p) {
    const lines = [pkgTitle(p), `Incident: ${fmtDT(new Date(p.inc))}`];
    if (p.eforce) lines.push(`eForce tracking #: ${p.eforce}`);
    (p.inmates || []).filter((i) => i.name || i.bk).forEach((i) => lines.push(`Inmate: ${i.name || ""}${i.bk ? " #" + i.bk : ""}`));
    if (p.note) lines.push(`Note: ${p.note}`);
    PKG_DL.forEach((d) => { const s = dlState(p, d); lines.push(`${d.label}: ${p.done && p.done[d.id] ? "done " + fmtDT(new Date(p.done[d.id])) : s.due ? "due " + fmtDT(new Date(s.due)) : d.when}`); });
    return lines.join("\n");
  }
  function toolPackages(el) {
    let view = null, showDone = false, adding = false;
    const now = () => Date.now();
    function list() {
      const all = pkgs(), open = all.filter((p) => !p.complete), done = all.filter((p) => p.complete);
      const n = now();
      open.sort((a, b) => { const sa = pkgStatus(a, n), sb = pkgStatus(b, n); const rank = { over: 0, soon: 1, ok: 2 }; return rank[sa.state] - rank[sb.state] || (sa.next || 9e15) - (sb.next || 9e15); });
      let h = `<div class="blkbar"><h3>Open packages (${open.length})</h3><button class="btn" data-new style="padding:8px 12px">+ New package</button></div>`;
      if (adding) h += newForm();
      if (!open.length && !adding) h += `<p class="muted">No open packages. Tap <b>New package</b> after a force incident.</p>`;
      h += `<div class="pkl">${open.map((p) => card(p, n)).join("")}</div>`;
      if (done.length) h += `<button class="mini" data-showdone style="margin-top:12px">${showDone ? "Hide" : "Show"} completed (${done.length})</button>${showDone ? `<div class="pkl" style="margin-top:8px">${done.map((p) => card(p, n)).join("")}</div>` : ""}`;
      h += `<p class="muted" style="font-size:.8rem;margin-top:12px">Packages are kept on this device. Colors: red overdue, amber due within 3 days (or first reports/eForce not yet marked), green on track.</p>`;
      return h;
    }
    function card(p, n) {
      const st = pkgStatus(p, n);
      const nextTxt = p.complete ? "Completed " + fmtDT(new Date(p.complete)) : st.next ? "Next due " + fmtDT(new Date(st.next)) : "All dated deadlines done";
      const inm = (p.inmates || []).filter((i) => i.name || i.bk).map((i) => esc(i.name || "#" + i.bk)).join(", ");
      return `<button class="pk ${st.state}" data-open="${p.id}"><span class="dot"></span><span class="pkb"><b>${esc(pkgTitle(p))}</b><small>${esc(nextTxt)}${inm ? " &middot; " + inm : ""}</small></span><span class="arrow">&rsaquo;</span></button>`;
    }
    function newForm() {
      const d = new Date(); const def = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      return `<div class="tform" style="margin:8px 0 12px"><b>New force package</b><div class="formgrid"><label>Incident date/time *<input type="datetime-local" name="inc" value="${def}"></label><label>URN<input name="urn"></label><label>Reference #<input name="ref"></label><label>eForce tracking #<input name="eforce"></label></div><label>Note<input name="note" placeholder="e.g. 2600 C-row, Cat 2"></label><div class="formgrid"><label>Inmate name<input name="iname" placeholder="LAST, First"></label><label>Booking #<input name="ibk" inputmode="numeric"></label></div><div class="btns"><button class="btn" data-create>Save package</button><button class="btn alt" data-cancelnew>Cancel</button></div></div>`;
    }
    function detail(p) {
      const n = now();
      let h = `<button class="mini" data-back>&lsaquo; All packages</button><h3 style="margin:10px 0 4px">${esc(pkgTitle(p))}</h3>`;
      h += `<div class="formgrid"><label>Incident date/time<input type="datetime-local" data-f="inc" value="${esc(p.inc)}"></label><label>URN<input data-f="urn" value="${esc(p.urn || "")}"></label><label>Reference #<input data-f="ref" value="${esc(p.ref || "")}"></label><label>eForce tracking #<input data-f="eforce" value="${esc(p.eforce || "")}"></label></div><label class="f1">Note<input data-f="note" value="${esc(p.note || "")}"></label>`;
      h += `<h4 class="sub4">Inmates</h4>${(p.inmates || []).map((i, k) => `<div class="inm"><input data-in="${k}" data-k="name" value="${esc(i.name || "")}" placeholder="LAST, First"><input data-in="${k}" data-k="bk" value="${esc(i.bk || "")}" placeholder="Booking #" inputmode="numeric"><button class="mini" data-rmin="${k}" aria-label="Remove">&times;</button></div>`).join("")}<button class="mini" data-addin>+ Add inmate</button>`;
      h += `<h4 class="sub4">Deadlines</h4><ul class="chk">${PKG_DL.map((d) => {
        const s = dlState(p, d, n), done = p.done && p.done[d.id];
        const when = done ? "Done " + fmtDT(new Date(done)) : s.due ? (s.state === "over" ? "<b>OVERDUE</b> " : "Due ") + fmtDT(new Date(s.due)) : d.when + (s.state === "over" ? " &middot; <b>not marked done</b>" : "");
        return `<li><label class="dlrow ${done ? "" : s.state}"><input type="checkbox" data-dl="${d.id}" ${done ? "checked" : ""}><span><b>${esc(d.label)}</b><small>${when}</small></span></label></li>`;
      }).join("")}</ul>`;
      h += `<div class="btns"><button class="btn alt" data-cal>Add to calendar</button><button class="btn alt" data-copy>Copy details</button>${p.complete ? `<button class="btn alt" data-reopen>Reopen</button>` : `<button class="btn" data-complete>Mark complete</button>`}<button class="btn alt" data-del>Delete</button></div>`;
      h += `<p class="muted" style="font-size:.8rem;margin-top:8px">Calendar entries show only the URN and reference number, with alerts (PDE: 2 hours before and when due; W/C package: 0800 the day before and 0800 the day it’s due).</p>`;
      return h;
    }
    function draw() {
      const p = view && pkgs().find((x) => x.id === view);
      el.innerHTML = p ? detail(p) : list();
    }
    function update(id, fn) { const l = pkgs(); const p = l.find((x) => x.id === id); if (p) { fn(p); savePkgs(l); } }
    el.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.new != null) { adding = !adding; draw(); return; }
      if (b.dataset.cancelnew != null) { adding = false; draw(); return; }
      if (b.dataset.create != null) {
        const f = b.closest(".tform"), g = (n) => f.querySelector(`[name=${n}]`).value.trim();
        if (!g("inc")) { toast("Incident date and time is required"); return; }
        const p = { id: "p" + Date.now(), created: Date.now(), inc: g("inc"), urn: g("urn"), ref: g("ref"), eforce: g("eforce"), note: g("note"), inmates: [{ name: g("iname"), bk: g("ibk") }], done: {}, complete: null };
        savePkgs([...pkgs(), p]); adding = false; view = p.id; draw(); updateBadges(); return;
      }
      if (b.dataset.open) { view = b.dataset.open; draw(); window.scrollTo(0, el.offsetTop - 70); return; }
      if (b.dataset.back != null) { view = null; draw(); return; }
      if (b.dataset.showdone != null) { showDone = !showDone; draw(); return; }
      const p = view && pkgs().find((x) => x.id === view); if (!p) return;
      if (b.dataset.addin != null) update(p.id, (x) => (x.inmates = [...(x.inmates || []), { name: "", bk: "" }]));
      if (b.dataset.rmin != null) update(p.id, (x) => x.inmates.splice(+b.dataset.rmin, 1));
      if (b.dataset.cal != null) { addToCalendar(p); return; }
      if (b.dataset.copy != null) { copy(pkgCopy(p)); return; }
      if (b.dataset.complete != null) update(p.id, (x) => (x.complete = Date.now()));
      if (b.dataset.reopen != null) update(p.id, (x) => (x.complete = null));
      if (b.dataset.del != null) { if (!armed(b, "Tap again to delete")) return; savePkgs(pkgs().filter((x) => x.id !== p.id)); view = null; }
      draw(); updateBadges();
    });
    el.addEventListener("change", (e) => {
      const t = e.target; if (!view) return;
      if (t.dataset.dl) { update(view, (x) => { x.done = x.done || {}; if (t.checked) x.done[t.dataset.dl] = Date.now(); else delete x.done[t.dataset.dl]; }); draw(); updateBadges(); }
      if (t.dataset.f) { update(view, (x) => (x[t.dataset.f] = t.value.trim())); if (t.dataset.f === "inc") draw(); updateBadges(); }
    });
    el.addEventListener("input", (e) => {
      const t = e.target; if (!view) return;
      if (t.dataset.in != null) update(view, (x) => (x.inmates[+t.dataset.in][t.dataset.k] = t.value));
      if (t.dataset.f && t.dataset.f !== "inc") update(view, (x) => (x[t.dataset.f] = t.value.trim()));
    });
    draw();
  }

  /* ================= Inmate Death ================= */
  const dGet = () => store.get("death", null);
  const dSet = (d) => store.set("death", d);
  const DTABS = [["steps", "Steps"], ["calls", "Calls"], ["hom", "Homicide"], ["f431", "SH-J-431"], ["staff", "Involved Staff"], ["book", "Book"], ["print", "Print"], ["next", "What Happens Next"]];
  const hhmm = (v) => { if (!v) return ""; const d = new Date(v); return isNaN(d) ? "" : pad(d.getHours()) + pad(d.getMinutes()); };
  const localDT = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  function durTxt(ms) {
    const m = Math.round(ms / 6e4);
    if (m < 1) return "Less than one minute";
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h} hour${h > 1 ? "s" : ""}${r ? " " + r + " minute" + (r > 1 ? "s" : "") : ""}` : `${m} minute${m > 1 ? "s" : ""}`;
  }
  function daysIn(d) { const a = d.f.arrived, t = d.f.tod; if (!a) return ""; const end = t ? new Date(t) : new Date(); const n = Math.floor((new Date(end.toDateString()) - new Date(new Date(a + "T00:00").toDateString())) / 864e5); return n >= 0 ? String(n) : ""; }
  const inmateName = (d) => [d.f.last && d.f.last.toUpperCase(), d.f.first].filter(Boolean).join(", ");

  function toolDeath(el) {
    let tab = store.get("deathTab", "steps"), tlForm = false;
    if (!DTABS.some(([k]) => k === tab)) tab = "steps";
    function ensure() { let d = dGet(); if (!d) { d = { created: Date.now(), roles: {}, calls: {}, written: {}, hom: {}, f: {}, tl: [], book: [], mr: {} }; dSet(d); } return d; }
    function up(fn) { const d = ensure(); fn(d); dSet(d); }
    function header() {
      const d = dGet();
      let h = `<div class="dhead">`;
      if (!d) h += `<p style="margin:0">Use these steps as a reference anytime. <b>Start an incident</b> to log calls, fill in the SH-J-431, and track the Inmate Death Book on this device.</p><div class="btns"><button class="btn red" data-dstart>Start inmate death incident</button></div>`;
      else {
        const pron = d.f.tod ? new Date(d.f.tod) : null;
        const name = inmateName(d);
        h += `<div class="dtitle"><b>${name ? esc(name) : "Inmate death"}${d.f.bkg ? " #" + esc(d.f.bkg) : ""}</b><span class="muted">Started ${fmtDT(new Date(d.created))}</span></div>`;
        if (pron) h += `<div class="dclock ${Date.now() - pron > 30 * 6e4 ? "late" : ""}"><span>Since pronounced (${hhmm(d.f.tod)})</span><b class="dc">--:--</b><small>Phone notifications within 30 minutes of pronouncement (MPP 5-03/180.05)</small></div>`;
        else h += `<div class="dclock"><span>Time pronounced not entered</span><button class="btn" data-pronnow>Pronounced now</button><small>or enter it on the SH-J-431 tab</small></div>`;
        const roles = DEATH.roles.filter((r) => d.roles[r.id]).map((r) => `${esc(r.label)}: <b>${esc(d.roles[r.id])}</b>`).join(" &middot; ");
        if (roles) h += `<p class="droles">${roles}</p>`;
      }
      h += `</div><div class="dtabs">${DTABS.map(([k, l]) => `<button data-dtab="${k}" class="${tab === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
      return h;
    }
    const list = (items) => `<ul class="dl2">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
    function steps(d) {
      let h = `<div class="dsec"><h4><span class="sn">1</span> Medical emergency (before death is pronounced)</h4>${list(DEATH.medical)}</div>`;
      h += `<div class="dsec"><h4><span class="sn">2</span> First minutes after death is pronounced</h4>${list(DEATH.first)}<div class="nc">${telLink(contact("homicide").phone)} <small class="muted">Homicide Bureau</small></div></div>`;
      h += `<div class="dsec"><h4><span class="sn">3</span> Set up the command post</h4>${list(DEATH.command)}`;
      if (d) h += `<p class="lbl" style="margin-top:10px">Assign roles</p><div class="formgrid">${DEATH.roles.map((r) => `<label>${esc(r.label)}<input data-role="${r.id}" value="${esc(d.roles[r.id] || "")}" placeholder="Name"></label>`).join("")}</div>`;
      h += `</div><div class="dsec"><h4><span class="sn">4</span> Notifications &rsaquo; <a href="#" data-goto="calls">Calls tab</a></h4><p class="muted">Then the Homicide call sheet, the SH-J-431, and the book.</p></div>`;
      return h;
    }
    function calls(d) {
      const m = me(), who = m.last ? `${m.rank} ${m.last}` : "";
      let h = `<p class="muted" style="margin:0 0 8px">Tap <b>Log</b> when each call is made. Person contacted and time go on the SH-J-431.</p>`;
      h += DEATH.calls.map((c) => {
        const r = d ? d.calls[c.id] || {} : {};
        const num = c.contact ? contactHTML(c.contact, { short: false }) : `<div class="cline"><span class="cu">${esc(c.label)}</span><span class="muted">Number not added yet</span></div>`;
        return `<div class="call ${r.t ? "done" : ""}"><div class="callh"><b>${esc(c.label)}</b>${c.note ? `<small class="muted">${esc(c.note)}</small>` : ""}</div>${c.contact ? num : ""}${d ? `<div class="callf"><input data-call="${c.id}" data-k="by" value="${esc(r.by != null ? r.by : who)}" placeholder="Made by"><input data-call="${c.id}" data-k="who" value="${esc(r.who || "")}" placeholder="Person contacted"><button class="btn ${r.t ? "alt" : ""}" data-logcall="${c.id}">${r.t ? hhmm(localDT(new Date(r.t))) : "Log"}</button></div>` : ""}</div>`;
      }).join("");
      h += `<h4 class="sub4">Written notifications (email)</h4>` + DEATH.written.map((w) => {
        const r = d ? d.written[w.id] || {} : {};
        return `<div class="call ${r.t ? "done" : ""}"><div class="callh"><b>${esc(w.label)}</b><small class="muted">Email group: ${esc(w.email)}</small>${w.note ? `<small class="muted">${esc(w.note)}</small>` : ""}</div>${d ? `<div class="callf"><input data-wr="${w.id}" data-k="by" value="${esc(r.by != null ? r.by : who)}" placeholder="Sent by"><button class="btn ${r.t ? "alt" : ""}" data-logwr="${w.id}">${r.t ? hhmm(localDT(new Date(r.t))) : "Sent"}</button></div>` : ""}</div>`;
      }).join("");
      if (d) h += `<div class="btns"><button class="btn alt" data-copycalls>Copy for SH-J-431</button></div>`;
      return h;
    }
    function hom(d) {
      let h = `<p class="muted" style="margin:0 0 8px">Have these ready when you call Homicide (Bulletin 2021-11).</p><div class="nc" style="margin-bottom:10px">${contactHTML("homicide")}</div>`;
      h += DEATH.homicide.map((q) => `<label class="hq">${esc(q.q)}${d ? `<textarea data-hom="${q.id}" rows="2">${esc(d.hom[q.id] || "")}</textarea>` : ""}</label>`).join("");
      if (d) h += `<div class="btns"><button class="btn alt" data-copyhom>Copy call sheet</button></div>`;
      return h;
    }
    function f431(d) {
      if (!d) return `<p class="muted">Start an incident to fill in the SH-J-431 information.</p>`;
      let h = `<p class="muted" style="margin:0 0 8px">Everything the SH-J-431 asks for, in one place. Fill it in as you gather it, then copy it into the eForm.</p><div class="formgrid">`;
      DEATH.f431.forEach((x) => {
        if (x.sec) { h += `</div><h4 class="sub4">${esc(x.sec)}</h4><div class="formgrid">`; return; }
        if (x.calc) { h += `<label>${esc(x.l)}<input value="${esc(daysIn(d))}" disabled></label>`; return; }
        const val = esc(d.f[x.id] || "");
        if (x.t === "select") h += `<label>${esc(x.l)}<select data-f431="${x.id}">${x.o.map((o) => `<option ${d.f[x.id] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
        else if (x.t === "textarea") h += `</div><label class="f1">${esc(x.l)}${x.note ? `<span class="warnline" style="font-size:.82rem">${esc(x.note)}</span>` : ""}<textarea data-f431="${x.id}" rows="5">${val}</textarea></label><div class="formgrid">`;
        else h += `<label>${esc(x.l)}<input type="${x.t || "text"}" data-f431="${x.id}" value="${val}"></label>`;
      });
      h += `</div><div class="btns"><button class="btn alt" data-copy431>Copy all</button></div>`;
      return h;
    }
    function tlRows(d) {
      const rows = (d.tl || []).slice().sort((a, b) => (a.t > b.t ? 1 : -1));
      const anchor = rows.find((r) => r.anchor);
      let lastCheck = null;
      return rows.map((r) => {
        const ms = anchor && r.t > anchor.t ? new Date(r.t) - new Date(anchor.t) : null;
        let gap = "";
        if (r.t15) { if (lastCheck) { const g = Math.round((new Date(r.t) - new Date(lastCheck)) / 6e4); const lim = parseInt(d.f.t15) || 30; gap = `<span class="gap ${g > lim ? "bad" : ""}">+${g} min since last check</span>`; } lastCheck = r.t; }
        return { r, resp: ms != null ? durTxt(ms) : "", gap };
      });
    }
    function tl(d) {
      if (!d) return `<p class="muted">Start an incident to build the timeline.</p>`;
      const rows = tlRows(d);
      let h = `<p class="muted" style="margin:0 0 8px">Include the arrest date/time, agency and officers, and every safety check since the inmate was last known to be alive. Mark the <b>man down</b> entry as the notification; later entries show the response time from it.</p>`;
      h += `<div class="btns" style="margin:0 0 8px"><button class="btn" data-tladd>+ Add entry</button><button class="btn alt" data-tlq="t15">+ Title XV check now</button><button class="btn alt" data-tlq="man">+ Man down now</button></div>`;
      if (tlForm) h += `<div class="tform"><div class="formgrid"><label>Date/time<input type="datetime-local" name="t" value="${localDT(new Date())}"></label></div><label class="f1">Description<textarea name="d" rows="2" placeholder="e.g. Title XV check conducted in dorms 1A and 1B"></textarea></label><label class="inline"><input type="checkbox" name="t15"> Title XV safety check</label><label class="inline"><input type="checkbox" name="anchor"> Notification (start response times from here)</label><div class="btns"><button class="btn" data-tlsave>Save entry</button><button class="btn alt" data-tlcancel>Cancel</button></div></div>`;
      h += `<div class="tscroll"><table class="t tlt"><thead><tr><th>Time</th><th>Response time after notification</th><th>Description</th><th></th></tr></thead><tbody>${rows.map(({ r, resp, gap }) => `<tr class="${r.t15 ? "t15" : ""} ${r.anchor ? "anc" : ""}"><td><b>${hhmm(r.t)}</b><br><small class="muted">${esc(r.t.slice(5, 10).replace("-", "/"))}</small></td><td>${esc(resp)}${r.anchor ? '<span class="tag">notification</span>' : ""}</td><td>${esc(r.d)}${gap ? "<br>" + gap : ""}</td><td><button class="mini" data-tlrm="${esc(r.id)}" aria-label="Remove">&times;</button></td></tr>`).join("") || `<tr><td colspan="4" class="muted">No entries yet.</td></tr>`}</tbody></table></div>`;
      h += `<div class="btns"><button class="btn alt" data-tlcopy>Copy for spreadsheet</button><button class="btn alt" data-print="timeline">Print timeline</button></div>`;
      return h;
    }
    const ROLES = ["Discovery", "Assessment", "First Aid", "CPR", "AED", "Breaths", "Narcan"];
    function staff(d) {
      let h = `<p class="muted" style="margin:0 0 8px">For the <b>Inmate Death – Involved Employee Form</b>. List every employee involved and check what each did. Email the form to <b>ccsbdeathrevteam@lasd.org</b>.</p>`;
      if (!d) return h + `<p class="muted">Start an incident to list involved staff.</p>`;
      h += (d.staff || []).map((p, i) => `<div class="call"><div class="formgrid">
        <label>Title<input data-st="${i}" data-k="title" value="${esc(p.title || "")}" placeholder="Deputy, RN, Sgt…"></label>
        <label>Last<input data-st="${i}" data-k="last" value="${esc(p.last || "")}"></label>
        <label>First<input data-st="${i}" data-k="first" value="${esc(p.first || "")}"></label>
        <label>Middle<input data-st="${i}" data-k="mid" value="${esc(p.mid || "")}"></label>
        <label>Employee #<input data-st="${i}" data-k="emp" value="${esc(p.emp || "")}"></label></div>
        <div class="stroles">${ROLES.map((r) => `<label class="chipc"><input type="checkbox" data-str="${i}" value="${r}" ${(p.roles || []).includes(r) ? "checked" : ""}> ${r}</label>`).join("")}</div>
        <div class="btns" style="margin-top:4px"><button class="mini" data-strm="${i}">Remove</button></div></div>`).join("");
      h += `<div class="btns"><button class="btn" data-stadd>+ Add employee</button>${(d.staff || []).length ? `<button class="btn alt" data-print="staff">Print form</button><button class="btn alt" data-stcopy>Copy list</button>` : ""}</div>`;
      return h;
    }
    function book(d) {
      let total = 0, n = 0, k = 0;
      let body = DEATH.book.map((g) => `<h4 class="sub4">${esc(g.g)}</h4><ul class="chk">${g.items.map((it) => { const [t, b] = it.split("|"); const i = k++; total++; const on = d && d.book.includes(i); if (on) n++; return `<li><label><input type="checkbox" data-book="${i}" ${on ? "checked" : ""} ${d ? "" : "disabled"}><span>${esc(t)}${b ? ' <span class="tag">Bulletin 2021-11</span>' : ""}</span></label></li>`; }).join("")}</ul>`).join("");
      return `<div class="prompt"><b>Make 3 packets</b> (Homicide Bureau, CCSB, Facility Operations) per CCSB; others at the Homicide detective’s discretion. Facility practice: <b>${DEATH.copies} full copies</b> of each section. ${d ? `<b>${n} of ${total}</b> items gathered.` : ""}</div>${body}`;
    }
    function printTab(d) {
      if (!d) return `<p class="muted">Start an incident to print the cover page, tab dividers, and medical records request.</p>`;
      const m = me();
      return `<div class="formgrid"><label>Facility (for the cover page)<input data-mr="facility" value="${esc(d.mr.facility != null ? d.mr.facility : (d.f.facname || m.facility || ""))}" placeholder="e.g. PITCHESS DETENTION CENTER NORTH"></label></div>
      <div class="plist">
        <button class="pbtn" data-print="cover"><b>Cover page</b><small>LASD &middot; facility &middot; INMATE DEATH &middot; name, booking # &middot; date</small></button>
        <button class="pbtn" data-print="tabs"><b>Table of contents + tab dividers</b><small>${DEATH.tabs.length} sections in book order</small></button>
        <button class="pbtn" data-print="medreq"><b>Request for Confidential Medical Information/Records</b><small>Prefilled for the death review; sign after printing</small></button>
        <button class="pbtn" data-print="info431"><b>SH-J-431 information sheet</b><small>All gathered information and the call log, for reference</small></button>
      </div>
      <h4 class="sub4">Medical records request: description</h4><textarea data-mr="explain" rows="3" class="wide">${esc(d.mr.explain != null ? d.mr.explain : MR_DEFAULT)}</textarea>
      <label class="inline"><input type="checkbox" data-mrc="urgent" ${d.mr.urgent === false ? "" : "checked"}> Urgent request</label>
      <label class="inline"><input type="checkbox" data-mrc="cause" ${d.mr.cause ? "checked" : ""}> Cause of Death/Injury</label>`;
    }
    function draw() {
      const d = dGet();
      let h = header() + `<div class="dbody">`;
      if (tab === "steps") h += steps(d);
      if (tab === "calls") h += calls(d);
      if (tab === "hom") h += hom(d);
      if (tab === "f431") h += f431(d);
      if (tab === "staff") h += staff(d);
      if (tab === "book") h += book(d);
      if (tab === "print") h += printTab(d);
      if (tab === "next") h += `<h4 class="sub4" style="margin-top:0">What Happens Next</h4><p class="muted" style="margin:0 0 8px">For awareness. These are handled by Homicide, CCSB, and the unit commander.</p>${list(DEATH.next)}`;
      h += `</div>`;
      if (d) h += `<div class="btns" style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px"><button class="btn alt" data-dclose>Close this incident</button></div>`;
      el.innerHTML = h;
      el._tick();
    }
    el._tick = () => {
      const d = dGet(), c = $(".dc", el); if (!d || !c || !d.f.tod) return;
      const ms = Date.now() - new Date(d.f.tod); const t = Math.max(0, Math.floor(ms / 1000));
      c.textContent = `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
      const box = c.closest(".dclock"); if (box) box.classList.toggle("late", ms > 30 * 6e4);
    };
    el.addEventListener("click", (e) => {
      const g = e.target.closest("[data-goto]"); if (g) { e.preventDefault(); tab = g.dataset.goto; store.set("deathTab", tab); draw(); return; }
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.dtab) { tab = b.dataset.dtab; store.set("deathTab", tab); draw(); return; }
      if (b.dataset.dstart != null) { ensure(); draw(); return; }
      if (b.dataset.pronnow != null) { up((d) => { d.f.tod = localDT(new Date()); }); draw(); return; }
      if (b.dataset.logcall) { up((d) => { const r = d.calls[b.dataset.logcall] = d.calls[b.dataset.logcall] || {}; r.t = r.t ? null : Date.now(); if (r.by == null) { const m = me(); r.by = m.last ? `${m.rank} ${m.last}` : ""; } }); draw(); return; }
      if (b.dataset.logwr) { up((d) => { const r = d.written[b.dataset.logwr] = d.written[b.dataset.logwr] || {}; r.t = r.t ? null : Date.now(); if (r.by == null) { const m = me(); r.by = m.last ? `${m.rank} ${m.last}` : ""; } }); draw(); return; }
      if (b.dataset.copycalls != null) { const d = dGet(); copy(["IMMEDIATE WATCH COMMANDER NOTIFICATIONS", ...DEATH.calls.map((c) => { const r = d.calls[c.id] || {}; return `${c.label} | made by: ${r.by || ""} | contacted: ${r.who || ""} | time: ${r.t ? hhmm(localDT(new Date(r.t))) : ""}`; }), "", "WRITTEN DOCUMENTATION", ...DEATH.written.map((w) => { const r = d.written[w.id] || {}; return `${w.label} (${w.email}) | sent by: ${r.by || ""} | time: ${r.t ? hhmm(localDT(new Date(r.t))) : ""}`; })].join("\n")); return; }
      if (b.dataset.copyhom != null) { const d = dGet(); copy(DEATH.homicide.map((q) => `${q.q}:\n  ${d.hom[q.id] || ""}`).join("\n")); return; }
      if (b.dataset.copy431 != null) { const d = dGet(); copy(DEATH.f431.filter((x) => !x.sec).map((x) => `${x.l}: ${x.calc ? daysIn(d) : (d.f[x.id] || "")}`).join("\n")); return; }
      if (b.dataset.tladd != null) { tlForm = !tlForm; draw(); return; }
      if (b.dataset.tlcancel != null) { tlForm = false; draw(); return; }
      if (b.dataset.tlsave != null) { const f = b.closest(".tform"); const t = f.querySelector("[name=t]").value, de = f.querySelector("[name=d]").value.trim(); if (!t || !de) { toast("Time and description are required"); return; } const anc = f.querySelector("[name=anchor]").checked; up((d) => { if (anc) d.tl.forEach((r) => (r.anchor = false)); d.tl.push({ id: "t" + Date.now(), t, d: de, t15: f.querySelector("[name=t15]").checked, anchor: anc }); }); tlForm = false; draw(); return; }
      if (b.dataset.tlq) { const q = b.dataset.tlq; up((d) => { const t = localDT(new Date()); if (q === "man") { d.tl.forEach((r) => (r.anchor = false)); d.tl.push({ id: "t" + Date.now(), t, d: "Man down reported.", anchor: true }); } else d.tl.push({ id: "t" + Date.now(), t, d: "Title XV check conducted.", t15: true }); }); draw(); toast("Added. Edit the description if needed."); return; }
      if (b.dataset.tlrm) { if (!armed(b, "Remove?")) return; up((d) => (d.tl = d.tl.filter((r) => r.id !== b.dataset.tlrm))); draw(); return; }
      if (b.dataset.tlcopy != null) { const d = dGet(); copy(["Time\tResponse Time After Notification\tDescription", ...tlRows(d).map(({ r, resp }) => `${hhmm(r.t)}\t${resp}\t${r.d}`)].join("\n")); return; }
      if (b.dataset.stadd != null) { up((d) => { d.staff = d.staff || []; d.staff.push({ roles: [] }); }); draw(); const ins = $$(".call input[data-k=title]", el); if (ins.length) ins[ins.length - 1].focus(); return; }
      if (b.dataset.strm) { if (!armed(b, "Remove?")) return; up((d) => d.staff.splice(+b.dataset.strm, 1)); draw(); return; }
      if (b.dataset.stcopy != null) { const d = dGet(); copy(["Title\tLast\tFirst\tMiddle\tEmployee #\t" + ROLES.join("\t"), ...(d.staff || []).map((p) => [p.title, p.last, p.first, p.mid, p.emp, ...ROLES.map((r) => ((p.roles || []).includes(r) ? "X" : ""))].map((x) => x || "").join("\t"))].join("\n")); return; }
      if (b.dataset.print) { printDeath(b.dataset.print); return; }
      if (b.dataset.dclose != null) { if (!armed(b, "Tap again: clears this incident from the device")) return; store.del("death"); tab = "steps"; store.set("deathTab", tab); draw(); return; }
    });
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.role) up((d) => (d.roles[t.dataset.role] = t.value));
      if (t.dataset.call) up((d) => { const r = d.calls[t.dataset.call] = d.calls[t.dataset.call] || {}; r[t.dataset.k] = t.value; });
      if (t.dataset.wr) up((d) => { const r = d.written[t.dataset.wr] = d.written[t.dataset.wr] || {}; r[t.dataset.k] = t.value; });
      if (t.dataset.hom) up((d) => (d.hom[t.dataset.hom] = t.value));
      if (t.dataset.f431 && t.tagName !== "SELECT" && t.type === "text" || t.tagName === "TEXTAREA" && t.dataset.f431) up((d) => (d.f[t.dataset.f431] = t.value));
      if (t.dataset.mr) up((d) => (d.mr[t.dataset.mr] = t.value));
      if (t.dataset.st) up((d) => { d.staff[+t.dataset.st][t.dataset.k] = t.value; });
    });
    el.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.f431) { up((d) => (d.f[t.dataset.f431] = t.value)); if (["tod", "arrived"].includes(t.dataset.f431)) draw(); }
      if (t.dataset.book != null) up((d) => { const i = +t.dataset.book; d.book = t.checked ? [...new Set([...d.book, i])] : d.book.filter((x) => x !== i); });
      if (t.dataset.mrc) up((d) => (d.mr[t.dataset.mrc] = t.checked));
      if (t.dataset.str) up((d) => { const p = d.staff[+t.dataset.str]; p.roles = (p.roles || []).filter((r) => r !== t.value); if (t.checked) p.roles.push(t.value); });
      if (t.dataset.book != null) { const p = $(".prompt b:last-of-type", el); draw(); }
    });
    draw();
  }

  const MR_DEFAULT = "Complete medical and mental health records of the above inmate, for the In-Custody Death Review (CDM 4-10/050.00) and inclusion in the Inmate Death Book. Please provide the records sealed.";
  function printDeath(kind) {
    const d = dGet(); if (!d) return;
    const m = me(), name = inmateName(d), bk = d.f.bkg || "";
    const usd = (v) => { if (!v) return ""; const x = new Date(v.length <= 10 ? v + "T00:00" : v); return isNaN(x) ? "" : `${pad(x.getMonth() + 1)}/${pad(x.getDate())}/${x.getFullYear()}`; };
    const box = (on) => `<span class="cbx">${on ? "&#9746;" : "&#9744;"}</span>`;
    let h = "";
    if (kind === "cover") {
      const fac = (d.mr.facility != null ? d.mr.facility : (d.f.facname || m.facility || "")).toUpperCase();
      const dt = d.f.tod ? new Date(d.f.tod) : new Date(d.created);
      h = `<div class="lp cover"><div class="c1">Los Angeles County Sheriff’s Department</div><div class="c2">${esc(fac || "FACILITY")}</div><div class="c3">INMATE DEATH</div><div class="c4">${esc(name || "(Last Name), (First Name)")} ${bk ? "#" + esc(bk) : "#"}</div><div class="c5">${esc(longDate(dt))}</div></div>`;
    }
    if (kind === "tabs") {
      h = `<div class="lp toc"><h2>Inmate Death Book</h2><p>${esc(name)}${bk ? " #" + esc(bk) : ""}</p><ol>${DEATH.tabs.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` + DEATH.tabs.map((t, i) => `<div class="lp tabpg"><div class="tn">${i + 1}</div><div class="tt">${esc(t)}</div></div>`).join("");
    }
    if (kind === "timeline") {
      h = `<div class="lp"><h2 style="margin:0 0 4px">Timeline of Events</h2><p style="margin:0 0 10px">${esc(name)}${bk ? " #" + esc(bk) : ""}${d.f.urn ? " &middot; URN " + esc(d.f.urn) : ""}</p><table class="ptl"><thead><tr><th>Time</th><th>Response Time After Notification</th><th>Description</th></tr></thead><tbody>${tlRowsP(d).map(({ r, resp }) => `<tr><td>${hhmm(r.t)}</td><td>${esc(resp)}</td><td>${esc(r.d)}</td></tr>`).join("")}</tbody></table></div>`;
    }
    if (kind === "staff") {
      const R = ["Discovery", "Assessment", "First Aid", "CPR", "AED", "Breaths", "Narcan"];
      const rows = (d.staff || []).concat(Array.from({ length: Math.max(0, 10 - (d.staff || []).length) }, () => ({})));
      h = `<div class="lp"><h2 style="margin:0 0 2px">Inmate Death &ndash; Involved Employee Form</h2><p style="margin:0 0 10px">Please submit the completed form to ccsbdeathrevteam@lasd.org &middot; ${esc(name)}${bk ? " #" + esc(bk) : ""}${d.f.urn ? " &middot; URN " + esc(d.f.urn) : ""}</p>${rows.map((p) => `<table class="ptl" style="margin-bottom:6pt"><tr><th>Title</th><th>Last</th><th>First</th><th>Middle</th><th>Employee #</th></tr><tr><td>${esc(p.title || "")}&nbsp;</td><td>${esc(p.last || "")}</td><td>${esc(p.first || "")}</td><td>${esc(p.mid || "")}</td><td>${esc(p.emp || "")}</td></tr><tr><td colspan="5">${R.map((r) => `${box((p.roles || []).includes(r))} ${r}`).join("&nbsp;&nbsp; ")}</td></tr></table>`).join("")}</div>`;
    }
    if (kind === "info431") {
      h = `<div class="lp"><h2 style="margin:0 0 8px">SH-J-431 Information (reference)</h2><table class="ptl">${DEATH.f431.filter((x) => !x.sec).map((x) => `<tr><td style="width:34%"><b>${esc(x.l)}</b></td><td>${esc(x.calc ? daysIn(d) : (x.t === "date" ? usd(d.f[x.id]) : x.t === "datetime-local" ? (d.f[x.id] ? fmtDT(new Date(d.f[x.id])) : "") : (d.f[x.id] || "")))}</td></tr>`).join("")}</table><h3>Telephone notifications</h3><table class="ptl"><tr><th>Made by</th><th>Notification</th><th>Person contacted</th><th>Time</th></tr>${DEATH.calls.map((c) => { const r = d.calls[c.id] || {}; return `<tr><td>${esc(r.by || "")}</td><td>${esc(c.label)}</td><td>${esc(r.who || "")}</td><td>${r.t ? hhmm(localDT(new Date(r.t))) : ""}</td></tr>`; }).join("")}</table><h3>Written documentation</h3><table class="ptl"><tr><th>Sent by</th><th>Document</th><th>Email group</th><th>Time</th></tr>${DEATH.written.map((w) => { const r = d.written[w.id] || {}; return `<tr><td>${esc(r.by || "")}</td><td>${esc(w.label)}</td><td>${esc(w.email)}</td><td>${r.t ? hhmm(localDT(new Date(r.t))) : ""}</td></tr>`; }).join("")}</table></div>`;
    }
    if (kind === "medreq") {
      const requestor = m.last ? `${m.rank} ${m.last}${m.emp ? " #" + m.emp : ""}` : "";
      const unit = d.mr.facility != null && d.mr.facility ? d.mr.facility : (m.facility || "");
      const ex = d.mr.explain != null ? d.mr.explain : MR_DEFAULT;
      h = `<div class="lp mr"><div class="f-head"><div class="t1">Los Angeles County Sheriff's Department</div><div class="t1">Request for Confidential Medical Information/Records</div><div class="t3">This Form is Intended for Internal Jail Use Only and is Not to be Used for, and<br>Does Not Authorize, Release of Information/Records to Third Parties</div></div>
<div class="two"><span><b>Inmate Name</b>: <span class="ln w2">${esc(name)}</span></span><span><b>Booking No</b>. <span class="ln w1">${esc(bk)}</span></span></div>
<p><b>ADVISEMENT</b>: Under the law, inmate medical records are confidential. Inmate medical records may not be shared without the inmate's written authorization, unless sharing is otherwise allowed for by law or regulation; or is necessary for the protection of the welfare of the inmate or others; or is necessary for management of the jail or maintenance of jail security. Therefore, all requests for medical records or information shall be limited to the minimum necessary to accomplish the intended purpose of the request. The requestor shall indicate as specifically as possible, the necessary information requested.</p>
<div class="two"><span><b>Name of Requestor</b>: <span class="ln w2">${esc(requestor)}</span></span><span><b>Bureau/Unit</b>: <span class="ln w1">${esc(unit)}</span></span></div>
<p><b>Purpose</b>: The Medical Records/Information that I am requesting is necessary for:</p>
<div class="two" style="margin:0"><span>${box(true)} Death Review</span><span>Date of Death/Incident: <span class="ln w1">${esc(usd(d.f.tod))}</span></span></div>
<div>${box(false)} IAB investigation <span class="ln w2"></span></div><div>${box(false)} CSS investigation <span class="ln w2"></span></div><div>${box(false)} RIMA/CAU <span class="ln w3"></span></div><div>${box(false)} Unit Level Investigation/Other (specify):</div><div class="multi"></div><div class="multi"></div>
<div class="two" style="margin-top:12pt"><span><b>Information Requested</b>:</span><span>${box(d.mr.urgent !== false)} Check if Urgent Request</span></div>
<div>${box(true)} Medical File (describe and provide adequate justification below)</div><div>${box(!!d.mr.cause)} Cause of Death/Injury</div><div>${box(true)} Other (Explain in detail below)</div>
<div class="multi">${esc(ex)}</div><div class="multi"></div><div class="multi"></div>
<p style="margin-top:12pt">I agree that the information I receive is necessary for the above purpose and that it will only be used for the above purpose and that except as is necessary for this purpose, I will keep this information confidential.</p>
<p>I am further aware that confidentiality laws prohibit me from disclosing these records unless expressly permitted by the inmate or otherwise permitted or required by law.</p>
<div class="sig"><div><div class="dv"></div><div class="s">Signature of Requestor</div></div><div><div class="dv"></div><div class="d">Date</div></div></div>
<div class="msb"><b>To be Completed by MSB, Records Staff</b>:<div>${box(false)} Records provided on <span class="ln w2"></span></div><div>${box(false)} Records not available</div><div>${box(false)} Records not provided for the following reason: <span class="ln w2"></span></div></div></div>`;
    }
    let z = $("#printzone"); if (!z) { z = document.createElement("div"); z.id = "printzone"; document.body.appendChild(z); }
    z.innerHTML = h;
    document.body.classList.add("pz");
    const done = () => { document.body.classList.remove("pz"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    try { window.print(); } catch (e) {}
    setTimeout(() => { if (!window.matchMedia("print").matches) done(); }, 1500);
  }
  function tlRowsP(d) {
    const rows = (d.tl || []).slice().sort((a, b) => (a.t > b.t ? 1 : -1)), anchor = rows.find((r) => r.anchor);
    return rows.map((r) => ({ r, resp: anchor && r.t > anchor.t ? durTxt(new Date(r.t) - new Date(anchor.t)) : "" }));
  }

  /* ================= timers (WRAP / safety chair) ================= */
  const tKey = (p) => "timer:" + p;
  const getT = (p) => store.get(tKey(p), null);
  const setT = (p, s) => store.set(tKey(p), s);
  const lastLog = (s, id) => { const l = (s.log || []).filter((x) => x.id === id); return l.length ? l[l.length - 1].t : null; };
  const countLog = (s, id) => (s.log || []).filter((x) => x.id === id).length;

  // Every scheduled event for a running timer: {id,label,say,due,kind,hard,btn}
  function timerEvents(pid, s) {
    const P = TIMER_PRESETS[pid], start = s.start, ev = [];
    const maxEnd = P.maxMinutes ? start + P.maxMinutes * 6e4 : null;
    P.recurring.forEach((r) => {
      const last = lastLog(s, r.id);
      const due = last ? last + r.every * 6e4 : start + (r.offset || r.every) * 6e4;
      if (r.auth && maxEnd && due >= maxEnd) { ev.push({ id: r.id, label: r.label, kind: "info", info: "No further authorization: 2-hour maximum.", last }); return; }
      ev.push({ id: r.id, label: r.label, say: r.say, due, kind: "rec", every: r.every, last, auth: r.auth });
    });
    P.milestones.forEach((m) => {
      ev.push({ id: m.id, label: m.label, say: m.say, due: start + m.at * 6e4, kind: "ms", done: lastLog(s, m.id), hard: m.hard, canDone: m.done, reason: m.reason });
    });
    if (P.extendable) {
      const ext = countLog(s, "extend");
      const end = start + 120 * (ext + 1) * 6e4;
      ev.push({ id: "period", label: ext ? `End of extension ${ext}: remove or extend again` : "2-hour maximum: remove or extend", say: "two hour period ends, remove or extend", due: end, kind: "ms", hard: true, extend: true });
      const calm = lastLog(s, "calm");
      if (calm) ev.push({ id: "calm30", label: "Calm 30 minutes: sergeant decides on removal", say: "calm thirty minutes, sergeant decides on removal", due: calm + 30 * 6e4, kind: "ms", done: lastLog(s, "calmdecided") > calm ? lastLog(s, "calmdecided") : null, canDone: true, doneId: "calmdecided" });
      if (Date.now() - start > 6 * 36e5) ev.push({ id: "8h", label: "8 hours: W/C consults healthcare on safe removal", say: "eight hours, watch commander consults healthcare", due: start + 8 * 36e5, kind: "ms", done: lastLog(s, "8h"), canDone: true });
    }
    return ev;
  }

  // Global announcer: runs every second for any running timer, whatever page is open.
  function announce() {
    let anyRunning = false;
    Object.keys(TIMER_PRESETS).forEach((pid) => {
      const s = getT(pid); if (!s || !s.start || s.end) return;
      anyRunning = true;
      const P = TIMER_PRESETS[pid], now = Date.now();
      const spoken = store.get("spoken:" + pid, {});
      let changed = false;
      const once = (key, text) => { if (!spoken[key]) { spoken[key] = 1; changed = true; speak(P.say + ". " + text); } };
      timerEvents(pid, s).forEach((e) => {
        if (!e.due || e.done) return;
        const left = e.due - now, base = e.id + "@" + e.due;
        if (e.hard && left <= 10 * 6e4 && left > 9 * 6e4) once(base + ":10", "Ten minutes to " + e.say + ".");
        if (left <= 2 * 6e4 && left > 0) once(base + ":2", e.say + " due in two minutes.");
        if (left <= 0) {
          const over = Math.floor(-left / 6e4);
          if (over === 0) once(base + ":0", e.say + (e.hard ? "." : " due now."));
          else once(base + ":o" + over, e.say + (e.hard ? "." : " overdue."));
        }
      });
      if (changed) store.set("spoken:" + pid, spoken);
    });
    wake(anyRunning || recordingActive);
    drawPills();
  }
  function drawPills() {
    const box = $("#pills"); if (!box) return;
    const now = Date.now();
    box.innerHTML = Object.keys(TIMER_PRESETS).map((pid) => {
      const s = getT(pid); if (!s || !s.start || s.end) return "";
      const t = Math.floor((now - s.start) / 1000);
      const over = timerEvents(pid, s).some((e) => e.due && !e.done && e.due < now);
      return `<a class="pill ${over ? "over" : ""}" href="#/card/${pid === "wrap" ? "wrap" : "chair"}">${TIMER_PRESETS[pid].name} ${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}</a>`;
    }).join("") + (recordingActive ? `<span class="pill rec">&#9679; REC</span>` : "") + deathPill() + pkgPill();
  }
  function pkgPill() { const c = pkgCounts(); return c.over ? `<a class="pill over" href="#/card/package">Packages: ${c.over} overdue</a>` : c.soon ? `<a class="pill" href="#/card/package">Packages: ${c.soon} due soon</a>` : ""; }
  function deathPill() { const d = store.get("death", null); if (!d) return ""; if (!d.f.tod) return `<a class="pill over" href="#/card/inmatedeath">Inmate death</a>`; const t = Math.floor((Date.now() - new Date(d.f.tod)) / 1000); return `<a class="pill over" href="#/card/inmatedeath">Death ${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}</a>`; }
  const updateBadges = () => drawPills();

  /* ---------- shared log: ids, entries, merge ---------- */
  const devId = (() => { let d = store.get("devId", null); if (!d) { d = Math.random().toString(36).slice(2, 8); store.set("devId", d); } return d; })();
  let uidN = 0;
  const newUid = () => devId + "-" + Date.now().toString(36) + "-" + (uidN++).toString(36);
  const meWho = () => { const m = me(); return m.last ? { name: `${m.rank} ${m.last}`, emp: m.emp || "" } : null; };
  const whoTxt = (w) => (w ? `${w.name}${w.emp ? " #" + w.emp : ""}` : "");
  function normT(s) {
    if (!s) return s;
    let ch = false;
    if (!s.iid) { s.iid = newUid(); ch = true; }
    if (!s.f) { s.f = {}; ch = true; }
    if (!s.merges) { s.merges = []; ch = true; }
    (s.log || []).forEach((x) => { if (!x.uid) { x.uid = newUid(); ch = true; } });
    return s;
  }
  function addLog(s, e) { e.uid = newUid(); e.t = e.t || Date.now(); if (e.by === undefined) e.by = meWho(); s.log.push(e); s.log.sort((a, b) => a.t - b.t); }
  const fv = (s, k) => (s.f && s.f[k] ? s.f[k].v : "");
  function payload(pid, s) { const m = meWho(); return { w: 1, pid, iid: s.iid, start: s.start, end: s.end || null, f: s.f, log: s.log, from: m ? whoTxt(m) : "Partner device" }; }
  function mergeIn(inc, force) {
    if (!inc || inc.w !== 1 || !TIMER_PRESETS[inc.pid]) return { err: "This isn’t a WWASD? WRAP or Safety Chair log." };
    const pid = inc.pid;
    let s = normT(getT(pid));
    if (s && s.start && s.iid !== inc.iid && !force) return { diff: true, pid, inc };
    if (!s || !s.start || s.iid !== inc.iid) s = { iid: inc.iid, start: inc.start, end: null, f: {}, log: [], merges: [] };
    const have = new Set(s.log.map((x) => x.uid));
    let added = 0;
    (inc.log || []).forEach((x) => { if (x.uid && !have.has(x.uid)) { s.log.push(x); have.add(x.uid); added++; } });
    s.log.sort((a, b) => a.t - b.t);
    Object.entries(inc.f || {}).forEach(([k, v]) => { if (v && (!s.f[k] || v.t > s.f[k].t)) s.f[k] = v; });
    s.start = Math.min(s.start, inc.start);
    if (inc.end) s.end = Math.max(s.end || 0, inc.end);
    s.merges.push({ who: inc.from, t: Date.now(), added });
    setT(pid, s);
    return { pid, added, who: inc.from };
  }
  // compact text for QR codes / files
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64 = (t) => { const s = atob(t.replace(/-/g, "+").replace(/_/g, "/")); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) { try { const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(); return "z" + b64(new Uint8Array(buf)); } catch (e) {} }
    return "j" + b64(raw);
  }
  async function unpack(t) {
    const u = unb64(t.slice(1));
    let raw = u;
    if (t[0] === "z") raw = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(raw));
  }
  const QR_CHUNK = 700;
  async function qrParts(pid, s) {
    const t = await pack(payload(pid, s)), id = Math.random().toString(36).slice(2, 6), n = Math.ceil(t.length / QR_CHUNK) || 1, out = [];
    for (let i = 0; i < n; i++) out.push(`WW1|${id}|${i + 1}|${n}|${t.slice(i * QR_CHUNK, (i + 1) * QR_CHUNK)}`);
    return out;
  }
  function qrSvg(text) { const q = qrcode(0, "L"); q.addData(text, "Byte"); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    return new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "lib/jsqr.js"; sc.onload = () => res(window.jsQR); sc.onerror = rej; document.head.appendChild(sc); });
  }

  /* ---------- minimal PDF writer (Helvetica, letter size) ---------- */
  function PDFDoc() {
    const pages = []; let cur = null;
    const W = 612, H = 792;
    const clean = (s) => String(s == null ? "" : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7E]/g, "");
    const pe = (s) => clean(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const api = {
      W, H,
      page() { cur = []; pages.push(cur); return api; },
      text(x, y, s, size = 9, bold = false, gray = 0) { cur.push(`${gray} g BT /F${bold ? 2 : 1} ${size} Tf ${x.toFixed(2)} ${(H - y).toFixed(2)} Td (${pe(s)}) Tj ET 0 g`); },
      line(x1, y1, x2, y2, w = 0.6) { cur.push(`${w} w ${x1} ${H - y1} m ${x2} ${H - y2} l S`); },
      rect(x, y, w, h, fill) { cur.push(fill != null ? `${fill} g ${x} ${H - y - h} ${w} ${h} re f 0 g` : `0.6 w ${x} ${H - y - h} ${w} ${h} re S`); },
      width(s, size, bold) { const c = clean(s), up = (c.match(/[A-Z0-9#]/g) || []).length; return (up * 0.68 + (c.length - up) * 0.5) * size * (bold ? 1.07 : 1); },
      wrap(s, size, maxW, bold) {
        const words = clean(s).split(/\s+/).filter(Boolean), lines = []; let l = "";
        words.forEach((w) => { const t = l ? l + " " + w : w; if (api.width(t, size, bold) > maxW && l) { lines.push(l); l = w; } else l = t; });
        if (l) lines.push(l); return lines.length ? lines : [""];
      },
      blob() {
        const objs = [];
        objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
        objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
        objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
        const kids = [];
        pages.forEach((p, i) => {
          const po = 5 + i * 2, co = po + 1, stream = p.join("\n");
          kids.push(po + " 0 R");
          objs[po] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${co} 0 R >>`;
          objs[co] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
        });
        objs[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
        let out = "%PDF-1.4\n"; const off = [];
        for (let i = 1; i < objs.length; i++) { off[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
        const x = out.length;
        out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + off.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
        out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
        return new Blob([out], { type: "application/pdf" });
      }
    };
    return api;
  }

  /* ---------- form fields (match SH-J-480 rev 02/26 and SH-R-637 rev 06/2024) ---------- */
  const FORM_FIELDS = {
    common1: [["urn", "URN (if applicable)"], ["ref", "Reference #"], ["facility", "Facility"], ["housing", "Housing location"], ["last", "Inmate last name"], ["first", "Inmate first name"], ["bkg", "Booking #"]],
    wrap: [
      ["device", "Device used", ["", "WRAP restraint and WRAP cart", "WRAP restraint only", "Affixed to WRAP cart only"]],
      ["basis", "Basis", ["", "Threat of physical harm to self or others", "Violent or physically resisting", "Both"]],
      ["explain", "Explanation (required)", "area"],
      ["wcauth", "On-duty W/C authorization: name / employee #"], ["wcnotify", "W/C notification date/time", "dt"],
      ["supplace", "Supervisor present during placement: name / employee #"], ["supremove", "Supervisor present during removal: name / employee #"],
      ["video", "Personnel video recording incident: name / employee #"], ["others", "All other personnel involved in WRAP placement (name / employee #)", "area"],
      ["startloc", "Starting location"], ["finalloc", "Final location"],
      ["force", "Was force used?", ["", "Yes", "No"]], ["forcewhen", "If yes: before, during, or after placement", ["", "Before", "During", "After", "Before and during", "During and after", "Before, during, and after"]],
      ["completed", "Completed by: rank / name / employee #"], ["reviewed", "Reviewing supervisor: rank / name / employee #"], ["eforce", "Added to e-Force by: rank / name / employee #"]
    ],
    chair: [
      ["reason", "Reason for safety chair deployment", ["", "Short-term security", "Temporary control", "Safe transportation", "Other"]], ["reasonother", "Other reason"],
      ["comments", "Additional comments", "area"],
      ["resist", "Any resistance when placing inmate in the chair? (Yes: SH-R-438)", ["", "Yes", "No"]],
      ["injury", "Visible signs of injury or complaint of pain caused by the chair? (Yes: SH-J-212 / SH-J-212F)", ["", "Yes", "No"]],
      ["wcauth", "On-duty W/C authorization: name / employee #"], ["wcnotify", "W/C notification date/time", "dt"],
      ["supplace", "Supervisor present during placement: name / employee #"], ["video", "Personnel video recording incident: name / employee #"],
      ["others", "All other personnel involved in placement (name / employee #)", "area"],
      ["startloc", "Starting location"], ["finalloc", "Final location"],
      ["removal", "Personnel involved in removal (name / employee #)", "area"],
      ["completed", "Completed by: rank / name / employee #"], ["reviewed", "Reviewed by: rank / name / employee #"]
    ]
  };
  const CARE = [["fluids", "Fluids"], ["restroom", "Restroom"], ["exercise", "Exercise of extremities"]];
  const MED_TYPES = {
    wrap: [["assess", "Healthcare assessment (within 1 hour)"]],
    chair: [["assess", "Healthcare assessment (within 1 hour)"], ["vitals", "Vital signs check (hourly)"], ["ext", "Extension: healthcare assessment"]]
  };

  function formPDF(pid, s) {
    const P = TIMER_PRESETS[pid], d = PDFDoc(), L = 36, R = 576, CW = R - L;
    const isW = pid === "wrap";
    const title = isW ? "WRAP RESTRAINT/WRAP CART SECURITY CHECK LOG" : "INMATE SAFETY CHAIR SECURITY CHECK LOG";
    const formNo = isW ? "SH-J-480 (Rev. 02/26)" : "SH-R-637 (Rev. 06/2024)";
    const dt = (t) => (t ? fmtDT(new Date(t)) : "");
    const tm = (t) => (t ? hrs(new Date(t)) : "");
    const fdt = (k) => { const v = fv(s, k); return v ? dt(new Date(v).getTime()) : ""; };
    let y = 0, pageNo = 0;
    function newPage() {
      d.page(); pageNo++; y = 36;
      d.text(L, y + 2, "LOS ANGELES COUNTY SHERIFF'S DEPARTMENT", 9, true);
      d.text(R - d.width(formNo, 8), y + 2, formNo, 8);
      y += 14; d.text(L, y, title, 12, true); y += 8;
      d.rect(L, y, CW, 14, 0.92); d.text(L + 4, y + 10, "Prepared with WWASD? from the device log (concept demo). Verify against the official form before filing.", 7.5, false, 0.25);
      y += 20;
      if (pageNo > 1) { d.text(L, y + 8, [fv(s, "urn") && "URN: " + fv(s, "urn"), fv(s, "ref") && "Reference #: " + fv(s, "ref"), "Date: " + dt(s.start).slice(0, 10), fv(s, "last") && `Inmate: ${fv(s, "last")}, ${fv(s, "first")}`, fv(s, "bkg") && "Booking #: " + fv(s, "bkg"), `Page ${pageNo}`].filter(Boolean).join("    "), 8); y += 16; }
    }
    function need(h) { if (y + h > 750) newPage(); }
    function row(cells) { // cells: [label, value, widthFraction]
      const labs = cells.map(([lab, val, f]) => d.wrap(lab.toUpperCase(), 6, CW * f - 6));
      const top = 4 + Math.max(...labs.map((l) => l.length)) * 7;
      const lines = cells.map(([lab, val, f]) => d.wrap(val, 9, CW * f - 8));
      const h = Math.max(24, top + 6 + Math.max(...lines.map((l) => l.length)) * 11);
      need(h); let x = L;
      cells.forEach(([lab, val, f], i) => {
        const w = CW * f; d.rect(x, y, w, h); labs[i].forEach((ln, j) => d.text(x + 3, y + 8 + j * 7, ln, 6, false, 0.35));
        lines[i].forEach((ln, j) => d.text(x + 3, y + top + 11 + j * 11, ln, 9));
        x += w;
      });
      y += h;
    }
    function heading(t, sub) { need(62); y += 6; d.rect(L, y, CW, 15, 0.12); d.text(L + 4, y + 11, t, 9, true, 1); y += 15; if (sub) { const ls = d.wrap(sub, 7.5, CW - 8); need(ls.length * 9 + 4); ls.forEach((l) => { y += 9; d.text(L + 3, y, l, 7.5, false, 0.3); }); y += 4; } }
    function table(cols, rows, empty) { // cols: [label, frac]
      need(30); let x = L;
      cols.forEach(([lab, f]) => { d.rect(x, y, CW * f, 14, 0.9); d.text(x + 3, y + 10, lab, 7, true); x += CW * f; }); y += 14;
      if (!rows.length) rows = [[empty || "None recorded", ...cols.slice(1).map(() => "")]];
      rows.forEach((r) => {
        const lines = r.map((v, i) => d.wrap(v, 8.5, CW * cols[i][1] - 6));
        const h = Math.max(16, 6 + Math.max(...lines.map((l) => l.length)) * 10.5);
        if (y + h > 750) { newPage(); let xx = L; cols.forEach(([lab, f]) => { d.rect(xx, y, CW * f, 14, 0.9); d.text(xx + 3, y + 10, lab, 7, true); xx += CW * f; }); y += 14; }
        let xx = L; r.forEach((v, i) => { const w = CW * cols[i][1]; d.rect(xx, y, w, h); lines[i].forEach((ln, j) => d.text(xx + 3, y + 11 + j * 10.5, ln, 8.5)); xx += w; }); y += h;
      });
    }
    const L_ = (id) => s.log.filter((x) => x.id === id);
    newPage();
    row([["URN (if applicable)", fv(s, "urn"), 0.36], ["Reference number", fv(s, "ref"), 0.34], ["Date", dt(s.start).slice(0, 10), 0.3]]);
    row([["Facility", fv(s, "facility"), 0.5], ["Housing location", fv(s, "housing"), 0.5]]);
    row([["Last name", fv(s, "last"), 0.36], ["First name", fv(s, "first"), 0.34], ["Booking #", fv(s, "bkg"), 0.3]]);
    if (isW) {
      row([["Device used", fv(s, "device"), 0.5], ["Basis", fv(s, "basis"), 0.5]]);
      row([["Explanation required", fv(s, "explain"), 1]]);
      row([["On-duty watch commander authorization: name / employee #", fv(s, "wcauth"), 0.65], ["Notification: date/time", fdt("wcnotify"), 0.35]]);
      row([["Supervisor present during placement", fv(s, "supplace"), 0.5], ["Supervisor present during removal", fv(s, "supremove"), 0.5]]);
      row([["Personnel video recording incident", fv(s, "video"), 1]]);
      row([["All other personnel involved in WRAP placement", fv(s, "others"), 1]]);
      row([["Starting location", fv(s, "startloc"), 0.35], ["Time", tm(s.start), 0.15], ["Final location", fv(s, "finalloc"), 0.35], ["Time", tm(s.end), 0.15]]);
      row([["Was force used", fv(s, "force"), 0.4], ["If yes: before, during, or after placement", fv(s, "forcewhen"), 0.6]]);
      heading("DEPUTY/CA SAFETY CHECKS (EVERY 15 MINUTES)");
      table([["Time", 0.12], ["Name / Employee #", 0.38], ["Comments", 0.5]], L_("check").map((x) => [tm(x.t), whoTxt(x.by), (x.data && x.data.comment) || ""]));
      heading("SUPERVISOR'S AUTHORIZATION FOR CONTINUED RETENTION (EVERY 30 MINUTES)", "I authorize inmate to remain in the WRAP restraint an additional 30 minutes due to the inmate being violent, physically resistive, or because the inmate presents a threat of physical harm.");
      table([["Time", 0.12], ["Name / Employee #", 0.38], ["Explanation", 0.5]], L_("sgt").map((x) => [tm(x.t), (x.data && x.data.who) || whoTxt(x.by), x.data ? `${x.data.why} - ${x.data.exp}` : x.label]));
      heading("HEALTHCARE ASSESSMENT (WITHIN 1 HOUR)");
      table([["Date/time", 0.2], ["Assessment", 0.4], ["Healthcare staff name", 0.25], ["Employee #", 0.15]], L_("health").map((x) => [dt(x.t), (x.data && x.data.distress) || "", x.by ? x.by.name : "", x.by ? x.by.emp : ""]));
    } else {
      row([["Reason for safety chair deployment", fv(s, "reason") + (fv(s, "reasonother") ? ": " + fv(s, "reasonother") : ""), 1]]);
      row([["Additional comments", fv(s, "comments"), 1]]);
      row([["Any resistance when placing inmate in the safety chair? (Yes: complete SH-R-438)", fv(s, "resist"), 0.5], ["Visible signs of injury or complaint of pain caused by the chair? (SH-J-212 / 212F)", fv(s, "injury"), 0.5]]);
      row([["On-duty watch commander authorization: name / employee #", fv(s, "wcauth"), 0.65], ["Notification: date/time", fdt("wcnotify"), 0.35]]);
      row([["Supervisor present during placement", fv(s, "supplace"), 0.5], ["Personnel video recording incident", fv(s, "video"), 0.5]]);
      row([["All other personnel involved in safety chair placement", fv(s, "others"), 1]]);
      row([["Starting location", fv(s, "startloc"), 0.5], ["Final location", fv(s, "finalloc"), 0.5]]);
      heading("HEALTHCARE ASSESSMENT", "A healthcare assessment shall be conducted within one (1) hour of placement in the safety chair and have a vital signs check every hour thereafter.");
      table([["Time of assessment", 0.2], ["Assessment", 0.4], ["Healthcare staff name", 0.25], ["Employee #", 0.15]], L_("health").map((x) => [dt(x.t), (x.data && x.data.distress) || "", x.by ? x.by.name : "", x.by ? x.by.emp : ""]));
      heading("VITAL SIGNS CHECKS (HOURLY)", "The form has no box for these; listed for the record.");
      table([["Time", 0.15], ["Healthcare staff name", 0.3], ["Employee #", 0.15], ["Notes", 0.4]], L_("vitals").map((x) => [dt(x.t), x.by ? x.by.name : "", x.by ? x.by.emp : "", (x.data && x.data.notes) || ""]));
      heading("SAFETY CHECKS (AT LEAST EVERY 15 MINUTES) - TWO HOUR MAXIMUM", "Personnel shall check the inmate's health and physical condition, and ensure there are no obvious physical signs of circulatory restrictions to the inmate's extremities.");
      table([["Time", 0.12], ["Employee name", 0.3], ["Employee #", 0.13], ["Comments", 0.45]], L_("check").map((x) => [tm(x.t), x.by ? x.by.name : "", x.by ? x.by.emp : "", (x.data && x.data.comment) || ""]));
      heading("EXTENSION AUTHORIZATION (IN EXCESS OF TWO HOURS)");
      table([["Date/time", 0.2], ["Authorized by (W/C)", 0.3], ["Reason", 0.5]], L_("extend").map((x) => [dt(x.t), (x.data && x.data.who) || "", x.data ? `${x.data.why}${x.data.exp ? " - " + x.data.exp : ""}; medical consulted: ${x.data.med}` : x.label]));
      table([["Date/time", 0.2], ["Extension healthcare assessment", 0.4], ["Healthcare staff name", 0.25], ["Employee #", 0.15]], L_("medext").map((x) => [dt(x.t), (x.data && x.data.distress) || "", x.by ? x.by.name : "", x.by ? x.by.emp : ""]), "No extension assessments recorded");
      row([["Personnel involved in removal of inmate from safety chair", fv(s, "removal"), 1]]);
    }
    heading("INMATE WAS PROVIDED / OFFERED");
    const care = s.log.filter((x) => ["fluids", "restroom", "exercise", "na"].includes(x.id));
    table([["Time", 0.12], ["Item", 0.25], ["Provided / refused", 0.18], ["Additional information", 0.45]], care.map((x) => [tm(x.t), x.label, (x.data && x.data.status) || "", (x.data && x.data.note) || ""]));
    const other = s.log.filter((x) => !["check", "sgt", "health", "vitals", "medext", "extend", "fluids", "restroom", "exercise", "na"].includes(x.id));
    heading("OTHER LOG ENTRIES");
    table([["Time", 0.12], ["Entry", 0.58], ["By", 0.3]], other.map((x) => [tm(x.t), x.label, whoTxt(x.by)]));
    y += 6;
    row([["Completed by: rank / name / employee #", fv(s, "completed"), 0.5], ["Date / time", "", 0.5]]);
    row([[isW ? "Reviewing supervisor: rank / name / employee #" : "Reviewed by: rank / name / employee #", fv(s, "reviewed"), 0.5], ["Date / time", "", 0.5]]);
    if (isW) row([["Added to e-Force by: rank / name / employee #", fv(s, "eforce"), 0.5], ["Date / time", "", 0.5]]);
    return d.blob();
  }
  function formFileName(pid, s) {
    const P = TIMER_PRESETS[pid], d = new Date(s.start);
    return `${P.form}_${(fv(s, "bkg") || P.name).replace(/[^\w-]+/g, "")}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.pdf`;
  }

  /* ---------- timer tool ---------- */
  function toolTimer(el, pid) {
    const P = TIMER_PRESETS[pid];
    el.classList.add("timer");
    let form = null, med = null, care = null, share = null, scan = null, mergeMsg = null;
    const fieldHTML = (s, [k, lab, type]) => {
      const v = fv(s, k);
      if (Array.isArray(type)) return `<label>${esc(lab)}<select data-f="${k}">${type.map((o) => `<option ${o === v ? "selected" : ""} value="${esc(o)}">${esc(o || "—")}</option>`).join("")}</select></label>`;
      if (type === "area") return `<label class="f1">${esc(lab)}<textarea data-f="${k}" rows="2">${esc(v)}</textarea></label>`;
      if (type === "dt") return `<label>${esc(lab)}<input type="datetime-local" data-f="${k}" value="${esc(v)}"></label>`;
      return `<label>${esc(lab)}<input data-f="${k}" value="${esc(v)}"></label>`;
    };
    function detailsHTML(s) {
      const filled = [...FORM_FIELDS.common1, ...FORM_FIELDS[pid]].filter(([k]) => fv(s, k)).length, total = FORM_FIELDS.common1.length + FORM_FIELDS[pid].length;
      return `<details class="fdet" ${store.get("fdetOpen:" + pid, false) ? "open" : ""}><summary>Form details for ${esc(P.form)} <small>${filled} of ${total} filled</small></summary><p class="muted" style="font-size:.82rem;margin:6px 0">Fill these in any time, on any phone. They merge with partners like the log.</p><div class="formgrid">${FORM_FIELDS.common1.map((f) => fieldHTML(s, f)).join("")}${FORM_FIELDS[pid].map((f) => fieldHTML(s, f)).join("")}</div></details>`;
    }
    function medHTML(s) {
      const staff = store.get("medstaff", []), types = MED_TYPES[pid];
      const t = med.type, needDistress = t !== "vitals", chairWord = pid === "chair" ? "medical " : "";
      return `<div class="medscreen"><div class="medin">
        <div class="medtop"><b>Medical entry</b><button class="mini" data-medcancel>Cancel</button></div>
        <p class="muted" style="margin:0 0 10px;font-size:.88rem">For healthcare staff. Enter your information. The entry is locked once saved; a correction is a new entry.</p>
        ${types.length > 1 ? `<div class="seg" style="margin-bottom:10px">${types.map(([k, l]) => `<button data-medtype="${k}" class="${t === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>` : `<p class="lbl">${esc(types[0][1])}</p>`}
        ${needDistress ? `<div class="medopt"><button data-dis="Inmate does not appear to be experiencing ${chairWord}distress" class="${med.distress && med.distress.includes("does not") ? "on" : ""}">Does <u>not</u> appear to be experiencing ${chairWord}distress</button><button data-dis="Inmate appears to be experiencing ${chairWord}distress" class="${med.distress && !med.distress.includes("does not") ? "on bad" : ""}">Appears to be experiencing ${chairWord}distress</button></div>` : ""}
        ${staff.length ? `<p class="lbl" style="margin-top:10px">Tap your name if you have entered before</p><div class="chips">${staff.map((p, i) => `<button class="chip ${med.pick === i ? "on" : ""}" data-staff="${i}">${esc(p.title + " " + p.name)}</button>`).join("")}</div>` : ""}
        <div class="formgrid" style="margin-top:10px">
          <label>Name<input data-m="name" value="${esc(med.name || "")}" placeholder="Last, first"></label>
          <label>Title<select data-m="title">${["", "RN", "LVN", "NP", "PA", "MD", "Other"].map((o) => `<option ${o === (med.title || "") ? "selected" : ""}>${o}</option>`).join("")}</select></label>
          <label>Employee or license #<input data-m="emp" value="${esc(med.emp || "")}"></label>
          <label>Date/time<input type="datetime-local" data-m="time" value="${esc(med.time)}"></label>
        </div>
        <label class="f1">Notes${t === "vitals" ? " (vital signs)" : ""}<textarea data-m="notes" rows="2">${esc(med.notes || "")}</textarea></label>
        <div class="btns"><button class="btn" data-medsave>Save medical entry</button></div>
      </div></div>`;
    }
    function careHTML() {
      const lab = (CARE.find(([k]) => k === care) || ["na", "N/A (short-term movement/transport only)"])[1];
      return `<div class="tform"><b>${esc(lab)}</b><div class="seg" style="margin:6px 0">${["Provided", "Refused", "Not provided"].map((o) => `<button data-cstat="${o}">${o}</button>`).join("")}</div><label>Additional information (required if not provided)<input name="note" placeholder="e.g. inmate refused, hostile, safety concern"></label><div class="btns"><button class="btn alt" data-cancel>Cancel</button></div></div>`;
    }
    function shareHTML(s) {
      const last = s.merges && s.merges.length ? s.merges[s.merges.length - 1] : null;
      let h = `<div class="sharebox"><h4>Partners: share and merge</h4><p class="muted" style="font-size:.85rem;margin:0 0 8px">Each phone keeps its own copy and keeps working. Scan each other to merge; nothing is lost or duplicated. ${last ? `<br><b>Last merged</b> with ${esc(last.who)} at ${fmtTime(new Date(last.t))} (${last.added} new).` : "Not merged with anyone yet."}</p>`;
      h += `<div class="btns"><button class="btn" data-showqr>Show my QR</button><button class="btn alt" data-scan>Scan partner’s QR</button><button class="btn alt" data-sharefile>Send as file</button><label class="btn alt filebtn">Open file<input type="file" accept=".json,application/json" data-importfile hidden></label></div>`;
      if (share) h += `<div class="qrshow"><div class="qrimg">${qrSvg(share.parts[share.i])}</div><p><b>${share.parts.length > 1 ? `Code ${share.i + 1} of ${share.parts.length}` : "Partner: tap Scan partner’s QR"}</b>${share.parts.length > 1 ? " &middot; changes automatically; keep scanning" : ""}</p><div class="btns"><button class="btn alt" data-hideqr>Done</button></div></div>`;
      if (mergeMsg) h += `<div class="prompt ${mergeMsg.bad ? "warnp" : ""}">${mergeMsg.html}</div>`;
      return h + `</div>`;
    }
    function draw() {
      const s = normT(getT(pid));
      if (!s || !s.start) {
        el.innerHTML = `<h3>${esc(P.name)} timer</h3><p class="muted" style="font-size:.9rem;margin:0 0 4px">Before placement:</p><ul>${P.pre.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><div class="btns"><button class="btn" data-start>Start: placed now</button><button class="btn alt" data-scan>Join a partner’s log (scan)</button><label class="btn alt filebtn">Join from a file<input type="file" accept=".json,application/json" data-importfile hidden></label></div>${mergeMsg ? `<div class="prompt ${mergeMsg.bad ? "warnp" : ""}">${mergeMsg.html}</div>` : ""}${scan ? scanHTML() : ""}${soundBar()}<p class="muted" style="font-size:.8rem;margin-top:8px">Voice reminders keep running on any page while the app is open. Keep this phone awake and the volume up.</p>`;
        if (scan) startScan();
        return;
      }
      const now = Date.now(), end = s.end || null, ref = end || now;
      const t = Math.floor((ref - s.start) / 1000);
      let h = `<h3>${esc(P.name)} timer${end ? " &mdash; ended" : ""}</h3><div class="clock">${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}</div><div class="since">Placed ${fmtTime(new Date(s.start))}${end ? " &middot; removed " + fmtTime(new Date(end)) : ""}</div>`;
      if (!end) {
        timerEvents(pid, s).forEach((e) => {
          if (e.kind === "info") { h += `<div class="ev done"><div><b>${esc(e.label)}</b><small>${esc(e.info)}</small></div><span></span></div>`; return; }
          const left = Math.round((e.due - now) / 6e4);
          const cls = e.done ? "done" : now > e.due ? "over" : left <= 2 ? "due" : "";
          let sub = e.kind === "rec" ? `Every ${e.every} min &middot; next due ${fmtTime(new Date(e.due))} ${now > e.due ? "&middot; <b>OVERDUE</b>" : "(" + left + " min)"}${e.last ? " &middot; last " + fmtTime(new Date(e.last)) : ""}`
            : `By ${fmtTime(new Date(e.due))} ${e.done ? "&middot; done " + fmtTime(new Date(e.done)) : now > e.due ? "&middot; <b>PAST</b>" : "(" + left + " min)"}`;
          let btn = "<span></span>";
          if (e.id === "health") btn = `<button data-med="assess">Medical entry</button>`;
          else if (e.id === "vitals") btn = `<button data-med="vitals">Medical entry</button>`;
          else if (e.auth) btn = `<button data-form="auth">Authorize 30 min</button>`;
          else if (e.id === "check") btn = `<span class="evb"><button data-log="check" data-label="Safety check">Done</button><button class="alt" data-form="check">+ comment</button></span>`;
          else if (e.kind === "rec") btn = `<button data-log="${e.id}" data-label="${esc(e.label)}">Done</button>`;
          else if (e.extend) btn = `<button data-form="extend">Extend 2 hrs</button>`;
          else if (e.reason && !e.done) btn = `<button data-form="reason">Not removed: why</button>`;
          else if (e.canDone && !e.done) btn = `<button data-log="${e.doneId || e.id}" data-label="${esc(e.label)}">Done</button>`;
          h += `<div class="ev ${cls}"><div><b>${esc(e.label)}</b><small>${sub}</small></div>${btn}</div>`;
          if (form && ((form === "auth" && e.auth) || (form === "extend" && e.extend) || (form === "reason" && e.reason) || (form === "check" && e.id === "check"))) h += formHTML(form);
        });
        if (P.extendable) h += `<div class="btns" style="margin-top:2px"><button class="btn alt" data-log="calm" data-label="Inmate calm (30-minute clock started)">Inmate calm: start 30-min clock</button></div>`;
        h += `<p class="lbl" style="margin-top:10px">Inmate was provided</p><div class="btns" style="margin-top:4px">${CARE.map(([k, l]) => `<button class="btn alt" data-care="${k}">${l}</button>`).join("")}${pid === "wrap" ? `<button class="btn alt" data-care="na">N/A: short-term transport</button>` : ""}<button class="btn alt" data-med="${pid === "chair" ? "assess" : "assess"}">Medical entry</button></div>`;
        if (care) h += careHTML();
        h += `<p class="muted" style="font-size:.85rem;margin:10px 0 0">${esc(P.endNote)}</p>`;
        h += `<div class="btns"><button class="btn red" data-end>${esc(P.endLabel)}</button><button class="btn alt" data-form="note">Add note</button><button class="btn alt" data-mute>${Date.now() < store.get("muteUntil", 0) ? "Muted" : "Mute 5 min"}</button></div>`;
        if (form === "note") h += formHTML("note");
      }
      h += `<div class="log">${(s.log || []).map((x) => `<div class="${x.kind === "med" ? "medl" : ""}">${fmtTime(new Date(x.t))} &mdash; ${esc(x.label)}${x.data && x.data.distress ? ": " + esc(x.data.distress) : ""}${x.data && x.data.comment ? ": " + esc(x.data.comment) : ""}${x.data && x.data.status ? ": " + esc(x.data.status) + (x.data.note ? " (" + esc(x.data.note) + ")" : "") : ""}${x.by ? ` <small>&middot; ${esc(whoTxt(x.by))}</small>` : ""}${x.kind === "med" ? ' <small title="Locked">&#128274;</small>' : ""}</div>`).join("") || "<div>No entries yet.</div>"}</div>`;
      h += detailsHTML(s);
      h += shareHTML(s);
      h += `<div class="btns"><button class="btn" data-emailpdf>Email form (PDF)</button><button class="btn alt" data-savepdf>Save / print PDF</button><button class="btn alt" data-copy>Copy log</button><button class="btn alt" data-reset>New / reset</button></div><p class="muted" style="font-size:.78rem;margin:4px 0 0">Email opens your phone’s share menu with the ${esc(P.form)} PDF attached. Send it from department email only.</p>`;
      if (!end) h += soundBar();
      if (med) h += medHTML(s);
      if (scan) h += scanHTML();
      el.innerHTML = h;
      if (scan) startScan();
    }
    function soundBar() {
      const c = voiceCfg();
      return `<div class="soundbar"><span>Reminders:</span>${[["voice", "Voice"], ["beep", "Beep"], ["vibrate", "Vibrate"], ["silent", "Silent"]].map(([v, l]) => `<button data-mode="${v}" class="${c.mode === v ? "on" : ""}">${l}</button>`).join("")}<a href="#/card/settings">Voice settings</a></div>`;
    }
    function formHTML(type) {
      const m = me(), who = m.last ? `${m.rank} ${m.last}${m.emp ? " #" + m.emp : ""}` : "";
      if (type === "auth") return `<div class="tform" data-type="auth"><b>Authorize 30 more minutes</b><label>Sergeant<input name="who" value="${esc(who)}" placeholder="Rank, name, employee #"></label><label>Reason<select name="why"><option>Violent</option><option>Physically resistive</option><option>Threat of physical harm</option></select></label><label>Explanation (required)<input name="exp"></label><div class="btns"><button class="btn" data-save="auth">Save</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      if (type === "extend") return `<div class="tform" data-type="extend"><b>Extend 2 hours</b><label>Approved by (Lt or above, or on-duty W/C)<input name="who" placeholder="Rank, name, employee #"></label><label>Medical staff consulted?<select name="med"><option>Yes</option><option>No</option></select></label><label>Reason<select name="why"><option>Violent</option><option>Self-destructive</option><option>High security risk</option><option>Other</option></select></label><label>Additional comments<input name="exp"></label><div class="btns"><button class="btn" data-save="extend">Save</button><button class="btn alt" data-cancel>Cancel</button></div><p class="muted" style="font-size:.8rem;margin:6px 0 0">Then have healthcare staff make the extension assessment: Medical entry.</p></div>`;
      if (type === "reason") return `<div class="tform" data-type="reason"><b>Why the inmate couldn’t be safely removed by 1 hour</b><label>Reason<input name="exp" placeholder="Required"></label><div class="btns"><button class="btn" data-save="reason">Save</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      if (type === "check") return `<div class="tform" data-type="check"><b>Safety check with comment</b><label>Comment<input name="exp" placeholder="e.g. circulation good, inmate calm"></label><div class="btns"><button class="btn" data-save="check">Save check</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      return `<div class="tform" data-type="note"><label>Note<input name="exp" placeholder="Note for the log"></label><div class="btns"><button class="btn" data-save="note">Save note</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
    }

    /* ----- QR scanning ----- */
    function scanHTML() {
      return `<div class="scanscreen"><div class="scanin"><div class="medtop"><b>Scan partner’s QR</b><button class="mini" data-scanclose>Close</button></div><div class="scanvid"><video playsinline muted autoplay></video><div class="scanframe"></div></div><p class="scanst">${esc(scan.status || "Point the camera at your partner’s code.")}</p></div></div>`;
    }
    async function startScan() {
      const v = $(".scanscreen video", el); if (!v) return;
      if (scan.stream) { v.srcObject = scan.stream; v.play().catch(() => {}); return; }
      try {
        scan.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch (e) { scan.status = "Camera unavailable. Use Send as file / Open file instead."; const p = $(".scanst", el); if (p) p.textContent = scan.status; return; }
      v.srcObject = scan.stream; v.play().catch(() => {});
      let det = null;
      try { if ("BarcodeDetector" in window) det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) {}
      if (!det) { try { await loadJsQR(); } catch (e) {} }
      const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
      scan.timer = setInterval(async () => {
        const vid = $(".scanscreen video", el); if (!vid || !vid.videoWidth || !scan) return;
        let txt = null;
        try {
          if (det) { const r = await det.detect(vid); if (r && r[0]) txt = r[0].rawValue; }
          else if (window.jsQR) { const w = Math.min(640, vid.videoWidth), hh = Math.round(vid.videoHeight * w / vid.videoWidth); cv.width = w; cv.height = hh; cx.drawImage(vid, 0, 0, w, hh); const r = jsQR(cx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: "dontInvert" }); if (r) txt = r.data; }
        } catch (e) {}
        if (txt) gotCode(txt);
      }, 250);
    }
    function stopScan() { if (!scan) return; clearInterval(scan.timer); if (scan.stream) scan.stream.getTracks().forEach((t) => t.stop()); scan = null; }
    async function gotCode(txt) {
      const m = /^WW1\|(\w+)\|(\d+)\|(\d+)\|(.*)$/s.exec(txt); if (!m || !scan) return;
      const [, id, i, n, data] = m;
      if (scan.id !== id) { scan.id = id; scan.parts = {}; scan.n = +n; }
      scan.parts[i] = data;
      const got = Object.keys(scan.parts).length;
      scan.status = got < scan.n ? `Got ${got} of ${scan.n} codes. Keep the camera on your partner’s screen.` : "Merging…";
      const p = $(".scanst", el); if (p) p.textContent = scan.status;
      if (got === scan.n) {
        const joined = Array.from({ length: scan.n }, (_, k) => scan.parts[k + 1]).join("");
        stopScan();
        try { finishMerge(await unpack(joined)); } catch (e) { mergeMsg = { bad: true, html: "Couldn’t read that code. Try again, or use Send as file." }; draw(); }
      }
    }
    function finishMerge(inc, force) {
      const r = mergeIn(inc, force);
      if (r.err) mergeMsg = { bad: true, html: esc(r.err) };
      else if (r.diff) { pendingInc = inc; mergeMsg = { bad: true, html: `That log is from a <b>different ${esc(TIMER_PRESETS[inc.pid].name)} incident</b> (started ${fmtTime(new Date(inc.start))}). Merging would replace your log.<div class="btns"><button class="btn red" data-forcemerge>Replace my log with it</button><button class="btn alt" data-dismiss>Keep mine</button></div>` }; }
      else if (r.pid !== pid) mergeMsg = { html: `That was a ${esc(TIMER_PRESETS[r.pid].name)} log. Merged there: <a href="#/card/${r.pid === "wrap" ? "wrap" : "chair"}">open it</a>.` };
      else mergeMsg = { html: `<b>Merged</b> with ${esc(r.who)}: ${r.added} new ${r.added === 1 ? "entry" : "entries"}. Show your QR so they can merge yours too.` };
      draw();
    }
    let pendingInc = null;

    async function exportFile(s) {
      const txt = JSON.stringify(payload(pid, s)), name = `${P.name.replace(/\s/g, "")}-log-${fv(s, "bkg") || hrs(new Date(s.start))}.json`;
      const file = new File([txt], name, { type: "application/json" });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: `${P.name} log` }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
      saveBlob(file, name); toast("Log file saved");
    }
    async function pdfOut(s, emailIt) {
      const blob = formPDF(pid, s), name = formFileName(pid, s), file = new File([blob], name, { type: "application/pdf" });
      if (emailIt) {
        try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: `${P.form} ${fv(s, "bkg") ? "#" + fv(s, "bkg") : ""}`.trim() }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        toast("Sharing isn’t available here. The PDF was saved; attach it to an email.");
      }
      if (!emailIt && window.matchMedia("(min-width:900px)").matches) { const u = URL.createObjectURL(blob); const w = window.open(u, "_blank"); if (w) { setTimeout(() => URL.revokeObjectURL(u), 60000); return; } }
      saveBlob(file, name);
    }

    el.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.f) { const s = normT(getT(pid)); s.f[t.dataset.f] = { v: t.value.trim(), t: Date.now() }; setT(pid, s); const sm = $(".fdet summary small", el); if (sm) { const filled = [...FORM_FIELDS.common1, ...FORM_FIELDS[pid]].filter(([k]) => fv(s, k)).length; sm.textContent = `${filled} of ${FORM_FIELDS.common1.length + FORM_FIELDS[pid].length} filled`; } }
      if (t.dataset.m) { med[t.dataset.m] = t.value; if (t.dataset.m !== "time") med.pick = null; }
      if (t.dataset.importfile != null && t.files && t.files[0]) { t.files[0].text().then((x) => { try { finishMerge(JSON.parse(x)); } catch (er) { mergeMsg = { bad: true, html: "That file isn’t a WWASD? log." }; draw(); } }); }
    });
    el.addEventListener("input", (e) => { const t = e.target; if (t.dataset.m) { med[t.dataset.m] = t.value; } });
    el.addEventListener("toggle", (e) => { if (e.target.classList && e.target.classList.contains("fdet")) store.set("fdetOpen:" + pid, e.target.open); }, true);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      let s = normT(getT(pid));
      if (b.dataset.mode) { const c = voiceCfg(); c.mode = b.dataset.mode; store.set("voice", c); if (c.mode === "voice") speak("Voice reminders on.", true); }
      if (b.dataset.start != null) {
        if (pid === "chair") {
          const last = store.get("chairlast", null);
          if (last && last.full && Date.now() - last.end < 30 * 6e4 && !armed(b, "Out < 30 min after a full 2 hrs — tap again if exigent")) return;
        }
        s = { iid: newUid(), start: Date.now(), log: [], f: {}, merges: [] };
        const m = me(); if (m.facility) s.f.facility = { v: m.facility, t: Date.now() };
        addLog(s, { id: "start", label: P.name + " placement" });
        store.del("spoken:" + pid); setT(pid, s); mergeMsg = null;
        try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch (er) {}
        speak(P.say + " timer started.");
      }
      if (b.dataset.log) { addLog(s, { id: b.dataset.log, label: b.dataset.label }); setT(pid, s); }
      if (b.dataset.form) { form = form === b.dataset.form ? null : b.dataset.form; draw(); const i = $(".tform input:not([value]), .tform input", el); if (i) i.focus(); return; }
      if (b.dataset.cancel != null) { form = null; care = null; }
      if (b.dataset.save) {
        const f = b.closest(".tform"), v = (n) => { const x = f.querySelector(`[name=${n}]`); return x ? x.value.trim() : ""; };
        const type = b.dataset.save;
        if ((type === "auth" || type === "reason") && !v("exp")) { toast("Explanation required"); return; }
        if (type === "extend" && !v("who")) { toast("Who approved?"); return; }
        if (type === "auth") addLog(s, { id: "sgt", label: `Continued retention authorized by ${v("who") || "sergeant"}: ${v("why")} — ${v("exp")}`, data: { who: v("who"), why: v("why"), exp: v("exp") } });
        if (type === "extend") { const n = countLog(s, "extend") + 1; addLog(s, { id: "extend", label: `Extension ${n} (2 hrs) approved by ${v("who")}; medical consulted: ${v("med")}; reason: ${v("why")}${v("exp") ? " — " + v("exp") : ""}`, data: { who: v("who"), med: v("med"), why: v("why"), exp: v("exp") } }); }
        if (type === "reason") addLog(s, { id: "remove1", label: "Not removed by 1 hour: " + v("exp") });
        if (type === "check") addLog(s, { id: "check", label: "Safety check", data: { comment: v("exp") } });
        if (type === "note" && v("exp")) addLog(s, { id: "note", label: "Note: " + v("exp") });
        setT(pid, s); form = null;
      }
      if (b.dataset.care) { care = care === b.dataset.care ? null : b.dataset.care; draw(); return; }
      if (b.dataset.cstat) {
        const note = (b.closest(".tform").querySelector("[name=note]") || {}).value || "";
        if (b.dataset.cstat !== "Provided" && !note.trim()) { toast("Add the additional information"); return; }
        const lab = (CARE.find(([k]) => k === care) || ["na", "N/A (short-term movement/transport only)"])[1];
        addLog(s, { id: care, label: lab, data: { status: b.dataset.cstat, note: note.trim() } }); setT(pid, s); care = null;
      }
      if (b.dataset.med) { med = { type: b.dataset.med === "vitals" ? "vitals" : (countLog(s, "extend") && pid === "chair" ? "ext" : "assess"), time: localDT(new Date()), pick: null }; draw(); return; }
      if (b.dataset.medtype) { med.type = b.dataset.medtype; draw(); return; }
      if (b.dataset.dis) { med.distress = b.dataset.dis; draw(); return; }
      if (b.dataset.staff != null) { const p = store.get("medstaff", [])[+b.dataset.staff]; Object.assign(med, { name: p.name, title: p.title, emp: p.emp, pick: +b.dataset.staff }); draw(); return; }
      if (b.dataset.medcancel != null) { med = null; draw(); return; }
      if (b.dataset.medsave != null) {
        if (!med.name || !med.emp) { toast("Name and employee or license # are required"); return; }
        if (med.type !== "vitals" && !med.distress) { toast("Choose the assessment result"); return; }
        const id = med.type === "vitals" ? "vitals" : med.type === "ext" ? "medext" : "health";
        const lab = med.type === "vitals" ? "Vital signs check (medical)" : med.type === "ext" ? "Extension healthcare assessment" : "Healthcare assessment";
        const t = med.time ? new Date(med.time).getTime() : Date.now();
        addLog(s, { id, kind: "med", label: lab, t: isNaN(t) ? Date.now() : t, by: { name: `${med.title ? med.title + " " : ""}${med.name}`, emp: med.emp }, data: { distress: med.distress || "", notes: med.notes || "", title: med.title || "" } });
        setT(pid, s);
        const staff = store.get("medstaff", []).filter((p) => !(p.name === med.name && p.emp === med.emp));
        staff.unshift({ name: med.name, title: med.title || "", emp: med.emp }); store.set("medstaff", staff.slice(0, 8));
        med = null; toast("Medical entry saved and locked");
      }
      if (b.dataset.mute != null) { store.set("muteUntil", Date.now() + 5 * 6e4); toast("Reminders muted for 5 minutes"); try { speechSynthesis.cancel(); } catch (er) {} }
      if (b.dataset.end != null) {
        if (!armed(b, "Tap again to confirm removal")) return;
        s.end = Date.now(); addLog(s, { id: "end", label: P.endLabel, t: s.end }); setT(pid, s);
        if (pid === "chair") store.set("chairlast", { end: s.end, full: s.end - s.start >= 120 * 6e4 });
      }
      if (b.dataset.reset != null) { if (!armed(b, "Tap again to clear")) return; store.del(tKey(pid)); store.del("spoken:" + pid); share = null; mergeMsg = null; }
      if (b.dataset.copy != null) {
        copy(`${P.name} log (${P.form})\nPlaced: ${fmtDT(new Date(s.start))}${s.end ? "\nRemoved: " + fmtDT(new Date(s.end)) : ""}\n\n${s.log.map((x) => fmtTime(new Date(x.t)) + "  " + x.label + (x.data && x.data.distress ? ": " + x.data.distress : "") + (x.by ? "  (" + whoTxt(x.by) + ")" : "")).join("\n")}`);
        return;
      }
      if (b.dataset.showqr != null) {
        clearInterval(share && share.timer);
        qrParts(pid, s).then((parts) => { share = { parts, i: 0 }; if (parts.length > 1) share.timer = setInterval(() => { if (!share || !el.isConnected) return; share.i = (share.i + 1) % share.parts.length; const q = $(".qrimg", el); if (q) q.innerHTML = qrSvg(share.parts[share.i]); const p = $(".qrshow p b", el); if (p) p.textContent = `Code ${share.i + 1} of ${share.parts.length}`; }, 900); draw(); });
        return;
      }
      if (b.dataset.hideqr != null) { clearInterval(share && share.timer); share = null; }
      if (b.dataset.scan != null) { mergeMsg = null; scan = { status: "" }; draw(); return; }
      if (b.dataset.scanclose != null) { stopScan(); }
      if (b.dataset.forcemerge != null) { if (pendingInc) finishMerge(pendingInc, true); pendingInc = null; return; }
      if (b.dataset.dismiss != null) { mergeMsg = null; pendingInc = null; }
      if (b.dataset.sharefile != null) { exportFile(s); return; }
      if (b.dataset.emailpdf != null) { pdfOut(s, true); return; }
      if (b.dataset.savepdf != null) { pdfOut(s, false); return; }
      draw();
    });
    draw();
    let lastSlot = 0;
    el._leave = () => { stopScan(); clearInterval(share && share.timer); };
    el._tick = () => {
      const s = getT(pid); if (!(s && s.start && !s.end)) return;
      const now = Date.now(), slot = Math.floor(now / 15000);
      if (slot !== lastSlot && !form && !med && !care && !scan && !share && !el.contains(document.activeElement)) { lastSlot = slot; draw(); return; }
      const c = $(".clock", el); if (!c) return;
      const t = Math.floor((now - s.start) / 1000);
      c.textContent = `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
    };
  }

  /* ================= video interviews ================= */
  let recordingActive = false;
  const idb = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        try {
          const r = indexedDB.open("wwasd-rec", 1);
          r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("sessions", { keyPath: "id" }); const c = d.createObjectStore("chunks", { autoIncrement: true }); c.createIndex("sid", "sid"); };
          r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error);
        } catch (e) { rej(e); }
      });
    },
    async put(store_, val) { const d = await this.open(); return new Promise((res, rej) => { const tx = d.transaction(store_, "readwrite"); tx.objectStore(store_).put(val); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
    async all(store_) { const d = await this.open(); return new Promise((res, rej) => { const r = d.transaction(store_).objectStore(store_).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async chunks(sid) { const d = await this.open(); return new Promise((res, rej) => { const r = d.transaction("chunks").objectStore("chunks").index("sid").getAll(sid); r.onsuccess = () => res(r.result.map((x) => x.blob)); r.onerror = () => rej(r.error); }); },
    async clear(sid) {
      const d = await this.open();
      return new Promise((res) => {
        const tx = d.transaction(["chunks", "sessions"], "readwrite");
        const ix = tx.objectStore("chunks").index("sid").openCursor(IDBKeyRange.only(sid));
        ix.onsuccess = () => { const c = ix.result; if (c) { c.delete(); c.continue(); } };
        tx.objectStore("sessions").delete(sid); tx.oncomplete = res; tx.onerror = res;
      });
    }
  };
  function pickMime() {
    const c = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    try { return c.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ""; } catch (e) { return ""; }
  }
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function toolInterview(el, preset) {
    const I = INTERVIEW[preset];
    const st = { stream: null, rec: null, chunks: [], start: null, facing: "environment", sid: null, mime: "", stamp: store.get("stamp", false), raf: 0, markers: [], wtype: store.get("wtype", "inmate"), willing: null, consent: null, lastFile: null, err: "", waiting: false, big: false, corner: store.get("pipCorner", "tr") };
    const v = (n) => store.get("iv:" + n, "");
    const canCam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    document.body.classList.add("ivmode");
    function intro(d) {
      const who = meIntro() || `<a href="#/card/settings" class="fill">[Rank Name #Employee &ndash; set in My Info]</a>`;
      const when = d ? `It is ${longDate(d)} at ${hrs(d)} hours.` : `<span class="muted">It is [date] at [time] hours. <small>(fills in when you press Record)</small></span>`;
      const loc = v("loc") ? esc(v("loc")) : "____";
      return `<b>${who}</b>. ${when} The location is ${loc}. With me is <i>(introduce personnel)</i>. <i>${esc(I.introEnd)}</i>`;
    }
    function qsHTML() {
      if (preset === "suspect") return I.sections.map((s) => `<div class="qsec"><h4>${s.title}</h4><ol class="bigq">${s.qs.map((q) => `<li>${q}</li>`).join("")}</ol></div>`).join("");
      const T = I.types[st.wtype];
      let h = `<div class="seg" style="margin:8px 0">${Object.entries(I.types).map(([k, t]) => `<button data-wtype="${k}" class="${st.wtype === k ? "on" : ""}">${t.label}</button>`).join("")}</div>`;
      if (T.consent && st.consent !== "yes") {
        h += `<div class="prompt"><b>Ask:</b> &ldquo;Do I have your permission to record this interview?&rdquo;<div class="btns"><button class="btn" data-consent="yes">Yes</button><button class="btn alt" data-consent="no">No</button></div></div>`;
        if (st.consent === "no") h += `<div class="prompt warnp">Stop recording and interview without video. Note in the 438 that the mental health staff member declined to be recorded.</div>`;
        return h;
      }
      if (T.willing && st.willing !== "yes") {
        h += `<div class="prompt"><b>Ask:</b> &ldquo;I&rsquo;m looking into an incident that happened in ${v("loc") ? esc(v("loc")) : "[location]"} at about [time]. Are you willing to talk with me about anything you saw or heard?&rdquo;<div class="btns"><button class="btn" data-willing="yes">Yes</button><button class="btn alt" data-willing="no">No</button></div></div>`;
        if (st.willing === "no") h += `<div class="prompt warnp"><b>State on camera:</b> &ldquo;Inmate ____, booking number ____, declined to be interviewed.&rdquo; Then stop recording.</div>`;
        return h;
      }
      h += `<ol class="bigq">${I.qs.concat(T.extra).map((q) => `<li>${q}</li>`).join("")}</ol><p class="muted" style="font-size:.85rem;margin:6px 0 0">${esc(I.reminder)}</p>`;
      return h;
    }
    function draw() {
      let h = `<h3>${esc(I.title)}</h3><div class="rec-recover" hidden></div>`;
      if (!canCam) h += `<div class="prompt warnp">${camMsg("unsupported")}</div>`;
      else if (st.err) h += `<div class="prompt warnp camerr">${st.err}</div>`;
      else if (st.waiting) h += `<div class="prompt camerr">Waiting for camera permission. Look for a prompt at the top of the screen and tap <b>Allow</b>.</div>`;
      if (canCam) {
        if (st.rec) h += `<p class="muted fieldsum">Location: <b>${esc(v("loc") || "—")}</b>${v("bk") ? ` &middot; Booking # <b>${esc(v("bk"))}</b>` : ""}</p>`;
        else h += `<div class="camfields"><label>Location<input data-iv="loc" value="${esc(v("loc"))}" placeholder="e.g. MCJ Module 2600, C-row"></label><label>Booking # (for the file name)<input data-iv="bk" value="${esc(v("bk"))}" placeholder="Optional"></label><label class="inline"><input type="checkbox" data-stamp ${st.stamp ? "checked" : ""}> Stamp date, time, and my name on the video</label></div>`;
        if (st.lastFile && !st.rec) h += `<div class="saved">Saved: <b>${esc(st.lastFile.name)}</b> <span class="muted">(Downloads)</span><div class="btns"><button class="btn alt" data-resave>Save again</button>${navigator.canShare ? `<button class="btn alt" data-share>Share / move</button>` : ""}</div></div>`;
      }
      h += `<div class="introbox"><span class="lbl">Introduction</span><p class="intro">${intro(st.start ? new Date(st.start) : null)}</p></div>`;
      if (st.markers.length) h += `<div class="log">${st.markers.map((m, i) => `<div>Witness ${i + 2} starts at ${m}</div>`).join("")}</div>`;
      h += `<div class="qs2">${qsHTML()}</div>`;
      // camera window + bottom bar
      if (canCam) {
        h += `<div class="pip ${st.stream ? "on" : ""} ${st.big ? "big" : ""}" data-corner="${st.corner}" data-size="${store.get("pipSize", "s")}"><video playsinline muted autoplay></video><div class="recind" ${st.rec ? "" : "hidden"}>&#9679; REC</div>${st.big ? "" : '<span class="piphint">Tap to enlarge &middot; drag to move</span>'}</div>`;
        h += `<div class="ivbar">`;
        if (!st.stream) h += `<button class="btn" data-cam>Turn on camera</button>`;
        else if (!st.rec) h += `<button class="btn red" data-rec>&#9679; Record</button><button class="btn alt icon" data-flip title="Switch camera" aria-label="Switch camera">&#8635;</button>`;
        else h += `<button class="btn red" data-stop>&#9632; Stop</button><span class="rt">0:00</span>${preset === "witness" ? `<button class="btn alt" data-mark>Next witness</button>` : ""}`;
        h += `</div>`;
      }
      el.innerHTML = h;
      const vid = $(".pip video", el); if (vid && st.stream) { vid.srcObject = st.stream; vid.play().catch(() => {}); }
      document.body.classList.toggle("camon", !!st.stream);
      bindPip();
      checkRecovery();
    }
    function camMsg(kind) {
      const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
      if (kind === "unsupported") return location.protocol !== "https:" && location.hostname !== "localhost" ? "The camera needs a secure (https) address. Open the app from your GitHub link." : "The camera isn’t available in this browser. Use the script below while recording on the approved handheld device.";
      if (kind === "NotAllowedError" || kind === "SecurityError") return framed ? "The camera is blocked in this preview. Open the app from your GitHub link to record." : "<b>Camera blocked.</b> Either camera permission was denied, or the camera is turned off on this device by your organization. To allow it: tap the icon left of the address bar &rsaquo; Permissions &rsaquo; Camera and Microphone &rsaquo; Allow. On a county phone, IT may need to enable it; meanwhile use the script below while recording on the approved handheld.";
      if (kind === "NotFoundError" || kind === "OverconstrainedError") return "No camera found on this device.";
      if (kind === "NotReadableError" || kind === "AbortError") return "The camera is in use by another app. Close the other app and try again.";
      return "The camera couldn’t start (" + esc(kind) + "). Use the script below while recording on the approved handheld device.";
    }
    function bindPip() {
      const pip = $(".pip", el); if (!pip) return;
      let sx = 0, sy = 0, moved = false, dragging = false;
      pip.onpointerdown = (e) => { if (st.big) return; dragging = true; moved = false; sx = e.clientX; sy = e.clientY; pip.setPointerCapture(e.pointerId); };
      pip.onpointermove = (e) => { if (!dragging) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 8) moved = true; if (moved) pip.style.transform = `translate(${dx}px,${dy}px)`; };
      pip.onpointerup = (e) => {
        if (st.big) { st.big = false; draw(); return; }
        if (!dragging) return; dragging = false; pip.style.transform = "";
        if (!moved) { if (st.stream) { st.big = true; draw(); } return; }
        const x = e.clientX < window.innerWidth / 2 ? "l" : "r", y = e.clientY < window.innerHeight / 2 ? "t" : "b";
        st.corner = y + x; store.set("pipCorner", st.corner); pip.dataset.corner = st.corner;
      };
    }
    async function checkRecovery() {
      try {
        const ss = (await idb.all("sessions")).filter((x) => x.preset === preset && !x.done && x.id !== st.sid);
        const box = $(".rec-recover", el); if (!box || !ss.length) return;
        const s = ss[0]; box.hidden = false;
        box.innerHTML = `<div class="prompt warnp"><b>Unsaved recording found</b> from ${fmtDT(new Date(s.start))}. The app closed before it was saved.<div class="btns"><button class="btn" data-recover="${s.id}">Save it now</button><button class="btn alt" data-discard="${s.id}">Discard</button></div></div>`;
      } catch (e) {}
    }
    async function camOn() {
      st.err = ""; st.waiting = false;
      if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
      const req = navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: st.facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      const slow = setTimeout(() => { if (!st.stream) { st.waiting = true; draw(); } }, 2500);
      try { st.stream = await req; st.big = !!store.get("camBig", false); }
      catch (e) { st.stream = null; st.err = camMsg(e && e.name); }
      clearTimeout(slow); st.waiting = false; draw();
    }
    function fileName(d, ext) {
      const m = me(), bk = v("bk") ? "_" + v("bk").replace(/[^\w-]/g, "") : "";
      return `${preset === "suspect" ? "SuspectInterview" : "WitnessInterview"}${bk}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${hrs(d)}${m.last ? "_" + m.last.replace(/[^\w-]/g, "") : ""}.${ext}`;
    }
    async function startRec() {
      st.mime = pickMime(); st.start = Date.now(); st.sid = "s" + st.start; st.chunks = []; st.markers = [];
      let stream = st.stream;
      if (st.stamp) {
        const vid = $(".pip video", el), cv = document.createElement("canvas");
        const vs = st.stream.getVideoTracks()[0].getSettings();
        cv.width = vs.width || 1280; cv.height = vs.height || 720;
        const ctx = cv.getContext("2d"), who = meIntro() || "";
        const drawF = () => {
          const vv = $(".pip video", el) || vid;
          try { ctx.drawImage(vv, 0, 0, cv.width, cv.height); } catch (e) {}
          const d = new Date(), txt = `${longDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}  ${who}`;
          const fs = Math.round(cv.height / 28); ctx.font = `bold ${fs}px Arial`; const w = ctx.measureText(txt).width;
          ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(10, cv.height - fs * 1.8, w + 20, fs * 1.5);
          ctx.fillStyle = "#fff"; ctx.fillText(txt, 20, cv.height - fs * 0.65);
          st.raf = requestAnimationFrame(drawF);
        };
        drawF();
        stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...st.stream.getAudioTracks()]);
      }
      try { st.rec = new MediaRecorder(stream, st.mime ? { mimeType: st.mime } : undefined); } catch (e) { st.rec = new MediaRecorder(stream); }
      st.mime = st.rec.mimeType || st.mime || "video/webm";
      const name = fileName(new Date(st.start), /mp4/.test(st.mime) ? "mp4" : "webm");
      try { await idb.put("sessions", { id: st.sid, start: st.start, mime: st.mime, name, preset, done: false }); } catch (e) {}
      st.rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) { st.chunks.push(ev.data); idb.put("chunks", { sid: st.sid, blob: ev.data }).catch(() => {}); } };
      st.rec.onstop = async () => {
        cancelAnimationFrame(st.raf);
        const blob = new Blob(st.chunks, { type: st.mime });
        saveBlob(blob, name); st.lastFile = { blob, name };
        try { await idb.clear(st.sid); } catch (e) {}
        recordingActive = false; st.rec = null; st.start = null; draw(); toast("Video saved to Downloads");
      };
      st.rec.start(1000); recordingActive = true; draw();
    }
    el.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.cam != null) camOn();
      if (b.dataset.flip != null) { st.facing = st.facing === "user" ? "environment" : "user"; camOn(); }
      if (b.dataset.rec != null) startRec();
      if (b.dataset.stop != null) { if (!armed(b, "Tap again to stop")) return; try { st.rec.stop(); } catch (er) {} }
      if (b.dataset.mark != null) { const t = Math.floor((Date.now() - st.start) / 1000); st.markers.push(`${Math.floor(t / 60)}:${pad(t % 60)}`); st.willing = null; st.consent = null; draw(); toast("Marker added"); }
      if (b.dataset.resave != null && st.lastFile) saveBlob(st.lastFile.blob, st.lastFile.name);
      if (b.dataset.share != null && st.lastFile) { try { const f = new File([st.lastFile.blob], st.lastFile.name, { type: st.lastFile.blob.type }); await navigator.share({ files: [f], title: st.lastFile.name }); } catch (er) {} }
      if (b.dataset.wtype) { st.wtype = b.dataset.wtype; store.set("wtype", st.wtype); st.willing = null; st.consent = null; draw(); }
      if (b.dataset.willing) { st.willing = b.dataset.willing; draw(); }
      if (b.dataset.consent) { st.consent = b.dataset.consent; draw(); }
      if (b.dataset.recover) { const ss = (await idb.all("sessions")).find((x) => x.id === b.dataset.recover); const parts = await idb.chunks(b.dataset.recover); if (ss && parts.length) { saveBlob(new Blob(parts, { type: ss.mime }), ss.name.replace(/(\.\w+)$/, "_recovered$1")); toast("Recovered video saved"); } await idb.clear(b.dataset.recover); draw(); }
      if (b.dataset.discard) { if (!armed(b, "Tap again to discard")) return; await idb.clear(b.dataset.discard); draw(); }
    });
    el.addEventListener("input", (e) => { if (e.target.dataset.iv) { store.set("iv:" + e.target.dataset.iv, e.target.value); const p = $(".intro", el); if (p) p.innerHTML = intro(st.start ? new Date(st.start) : null); } });
    el.addEventListener("change", (e) => { if (e.target.dataset.stamp != null) { st.stamp = e.target.checked; store.set("stamp", st.stamp); } });
    el._tick = () => { const r = $(".rt", el); if (r && st.start) { const t = Math.floor((Date.now() - st.start) / 1000); r.textContent = `REC ${Math.floor(t / 60)}:${pad(t % 60)}`; } };
    el._leave = () => { if (st.rec) { try { st.rec.stop(); } catch (e) {} } if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); document.body.classList.remove("ivmode", "camon"); };
    draw();
  }

  /* ================= CFIT schedule reader (.docx) ================= */
  async function unzipEntry(buf, wanted) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("Not a .docx file");
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    for (let k = 0; k < n; k++) {
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
      if (name === wanted) {
        const lstart = loff + 30 + dv.getUint16(loff + 26, true) + dv.getUint16(loff + 28, true);
        const data = u8.subarray(lstart, lstart + csize);
        if (method === 0) return new TextDecoder().decode(data);
        const ds = new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")));
        return await ds.text();
      }
      p += 46 + nlen + xlen + clen;
    }
    throw new Error("Not a Word document");
  }
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function parseCfit(xml) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const body = doc.getElementsByTagNameNS(W, "body")[0];
    const txt = (n) => Array.from(n.getElementsByTagNameNS(W, "t")).map((t) => t.textContent).join("");
    const cellText = (c) => Array.from(c.getElementsByTagNameNS(W, "p")).map(txt).join("\n").trim();
    const months = {}; let cur = null, backup = null;
    for (const node of Array.from(body.children)) {
      if (node.localName === "p") {
        const t = txt(node);
        const m = t.match(/CFIT\s*[-–]\s*([A-Za-z]{3})[a-z]*\.?\s*(\d{2,4})/i);
        if (m) { const mo = MONTHS[m[1].toLowerCase()]; const yr = m[2].length === 2 ? 2000 + +m[2] : +m[2]; if (mo) { cur = yr + "-" + pad(mo); months[cur] = months[cur] || {}; } }
        const l = t.match(/(LIEUTENANT|LT\.?|SERGEANT|SGT\.?)\s+([A-Z][A-Za-z'\-]+)\s*@?\s*(\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4})/i);
        if (l && /unable to reach/i.test(t)) backup = { title: l[1].charAt(0).toUpperCase() + l[1].slice(1).toLowerCase(), name: l[2].charAt(0) + l[2].slice(1).toLowerCase(), phone: l[3] };
      } else if (node.localName === "tbl" && cur) {
        let days = [];
        for (const tr of Array.from(node.getElementsByTagNameNS(W, "tr"))) {
          const cells = Array.from(tr.getElementsByTagNameNS(W, "tc")).map(cellText);
          if (cells.some((c) => /^\d{1,2}$/.test(c))) { days = cells.map((c) => (/^\d{1,2}$/.test(c) ? +c : null)); continue; }
          cells.forEach((c, i) => {
            const ph = c.match(/\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}/); const nm = c.replace(/SERGEANT|SGT\.?/i, "").replace(/\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}/, "").trim().split(/\s+/)[0];
            // a single cell may hold both the day number and the name
            const own = c.match(/^(\d{1,2})\s/); const day = own ? +own[1] : days[i];
            if (ph && nm && day) months[cur][day] = { name: nm.charAt(0) + nm.slice(1).toLowerCase(), phone: ph[0].replace(/\s+/g, " ") };
          });
        }
      }
    }
    const count = Object.values(months).reduce((a, m) => a + Object.keys(m).length, 0);
    if (!count) throw new Error("No on-call entries found in this file");
    return { months, backup, loaded: Date.now(), count };
  }

  /* ---------- Contacts ---------- */
  function toolContacts(el) {
    function draw() {
      const sch = cfitSchedule(), loaded = !!store.get("cfit", null);
      const ks = sch ? Object.keys(sch.months).sort() : [];
      const mo = (k) => new Date(k + "-02").toLocaleDateString("en-US", { month: "short", year: "numeric" });
      let h = `<h3>CFIT on-call</h3>${cfitHTML()}`;
      if (sch) {
        const t2 = cfitToday(new Date(Date.now() + 864e5));
        if (t2.entry) h += `<p class="muted" style="margin:6px 0 0">Tomorrow: Sergeant ${esc(t2.entry.name)}</p>`;
        h += `<p class="muted" style="font-size:.82rem;margin:8px 0 0">Roster: ${ks.length ? esc(mo(ks[0]) + " – " + mo(ks[ks.length - 1])) : ""} &middot; ${loaded ? "loaded on this device" : "built into the app"}.</p>`;
      }
      h += `<div class="btns"><label class="btn alt filebtn">Load a newer schedule (.docx)<input type="file" accept=".docx" hidden></label>${loaded ? `<button class="btn alt" data-rmcfit>Use the built-in roster</button>` : ""}</div>`;
      h += `<h3 style="margin-top:18px">Units</h3><div class="contacts">${CONTACTS.filter((c) => c.id !== "cfit").map((c) => `<div class="ct">${contactHTML(c.id)}${c.note ? `<div class="muted" style="font-size:.85rem;margin-top:3px">${esc(c.note)}</div>` : ""}${c.src ? `<div class="srcmini">Source: ${esc(c.src)}</div>` : ""}</div>`).join("")}</div>`;
      el.innerHTML = h;
    }
    el.addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { const xml = await unzipEntry(await f.arrayBuffer(), "word/document.xml"); const sch = parseCfit(xml); store.set("cfit", sch); toast(`Loaded ${sch.count} on-call days`); }
      catch (er) { toast("Couldn’t read that file: " + er.message); }
      draw();
    });
    el.addEventListener("click", (e) => { const b = e.target.closest("button[data-rmcfit]"); if (b) { if (!armed(b, "Tap again to switch")) return; store.del("cfit"); draw(); } });
    draw();
  }

  /* ---------- Settings ---------- */
  function toolSettings(el) {
    function draw() {
      const m = me(), c = voiceCfg();
      const voices = ("speechSynthesis" in window) ? speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)) : [];
      let h = `<h3>My Info</h3><p class="muted" style="margin:0 0 8px;font-size:.88rem">Used in interview introductions, file names, and timer logs. Stays on this device.</p>`;
      h += `<div class="formgrid"><label>Rank<select data-me="rank">${["Sergeant", "Lieutenant", "Captain", "Deputy", "Custody Assistant"].map((r) => `<option ${m.rank === r ? "selected" : ""}>${r}</option>`).join("")}</select></label><label>Last name<input data-me="last" value="${esc(m.last)}" placeholder="Last name"></label><label>Employee #<input data-me="emp" value="${esc(m.emp)}" inputmode="numeric" placeholder="Employee #"></label><label>Facility<input data-me="facility" value="${esc(m.facility)}" placeholder="Optional"></label></div>`;
      h += `<p class="preview">Introduction preview: <b>${esc(meIntro() || "(fill in your info)")}</b>. It is ${longDate(new Date())} at ${hrs(new Date())} hours.</p>`;
      h += `<h3 style="margin-top:18px">Timer reminders</h3><div class="seg">${[["voice", "Voice"], ["beep", "Beep"], ["vibrate", "Vibrate only"], ["silent", "Silent"]].map(([v, l]) => `<button data-mode="${v}" class="${c.mode === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      h += `<div class="formgrid" style="margin-top:10px"><label>Voice<select data-voice>${voices.length ? `<option value="">Device default</option>` + voices.map((x) => `<option value="${esc(x.voiceURI)}" ${c.uri === x.voiceURI ? "selected" : ""}>${esc(x.name)} (${esc(x.lang)})</option>`).join("") : `<option>Device default</option>`}</select></label><label>Speed <span class="muted">${(c.rate || 1).toFixed(1)}x</span><input type="range" min="0.6" max="1.6" step="0.1" value="${c.rate || 1}" data-rate></label></div>`;
      h += `<div class="btns"><button class="btn alt" data-test>Test voice</button></div><p class="muted" style="font-size:.82rem;margin-top:6px">Voices come from this device, so the list differs between phones. Reminders: 2 minutes before a check is due, when it’s due, then once a minute while overdue.</p>`;
      const pc = store.get("pipCorner", "tr"), ps = store.get("pipSize", "s"), pb = store.get("camBig", false);
      h += `<h3 style="margin-top:18px">Interview camera</h3><p class="muted" style="margin:0 0 8px;font-size:.88rem">Where the camera window sits and how big it is when the camera turns on. Dragging it during an interview also changes the corner. Tap the window anytime to enlarge or shrink it.</p>`;
      h += `<p class="lbl">Position</p><div class="seg">${[["tl", "Top left"], ["tr", "Top right"], ["bl", "Bottom left"], ["br", "Bottom right"]].map(([v, l]) => `<button data-pipc="${v}" class="${pc === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      h += `<p class="lbl" style="margin-top:10px">Size</p><div class="seg">${[["s", "Small"], ["m", "Medium"], ["l", "Large"]].map(([v, l]) => `<button data-pips="${v}" class="${ps === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      h += `<label class="inline" style="margin-top:10px"><input type="checkbox" data-cambig ${pb ? "checked" : ""}> Start enlarged (top third of the screen)</label>`;
      h += `<h3 style="margin-top:18px">Package reminders</h3><label class="inline"><input type="checkbox" data-notifyopen ${store.get("notifyOpen", false) ? "checked" : ""}> Show a phone notification when I open the app if a force package is overdue or due within 3 days</label>`;
      h += `<h3 style="margin-top:18px">Share this app</h3>${shareHTML()}`;
      h += `<h3 style="margin-top:18px">Other</h3><label class="inline"><input type="checkbox" data-splash ${store.get("nosplash", false) ? "" : "checked"}> Show the WWASD? splash screen when the app opens</label>`;
      h += `<div class="btns"><button class="btn alt" data-wipe>Clear all data on this device</button></div>`;
      el.innerHTML = h;
    }
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.me) { const m = me(); m[t.dataset.me] = t.value.trim(); store.set("me", m); const p = $(".preview b", el); if (p) p.textContent = meIntro() || "(fill in your info)"; }
      if (t.dataset.rate != null) { const c = voiceCfg(); c.rate = +t.value; store.set("voice", c); t.previousElementSibling.textContent = c.rate.toFixed(1) + "x"; }
    });
    el.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.me) { const m = me(); m[t.dataset.me] = t.value.trim(); store.set("me", m); }
      if (t.dataset.voice != null) { const c = voiceCfg(); c.uri = t.value; store.set("voice", c); }
      if (t.dataset.splash != null) store.set("nosplash", !t.checked);
      if (t.dataset.cambig != null) store.set("camBig", t.checked);
      if (t.dataset.notifyopen != null) {
        if (t.checked && "Notification" in window && Notification.permission !== "granted") {
          Notification.requestPermission().then((r) => { store.set("notifyOpen", r === "granted"); if (r !== "granted") { toast("Notifications were not allowed"); draw(); } });
        } else store.set("notifyOpen", t.checked);
      }
    });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.pipc) { store.set("pipCorner", b.dataset.pipc); draw(); return; }
      if (b.dataset.pips) { store.set("pipSize", b.dataset.pips); draw(); return; }
      if (b.dataset.mode) { const c = voiceCfg(); c.mode = b.dataset.mode; store.set("voice", c); draw(); }
      if (b.dataset.test != null) speak("WRAP. Safety check due in two minutes.", true);
      if (b.dataset.shareapp != null) shareApp();
      if (b.dataset.wipe != null) { if (!armed(b, "Tap again to erase everything on this device")) return; try { Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k)); } catch (er) {} toast("Cleared"); draw(); }
    });
    if ("speechSynthesis" in window) { try { speechSynthesis.onvoiceschanged = () => { if (el.isConnected) draw(); }; } catch (e) {} }
    draw();
  }

  /* ================= share / install / notifications ================= */
  const appUrl = () => location.href.split("#")[0];
  function shareHTML() {
    let qr = "";
    try { const q = qrcode(0, "M"); q.addData(appUrl()); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) {}
    return `<div class="share"><div class="qr">${qr}</div><div><p style="margin:0 0 6px">Have someone scan this code, or send them the link.</p><p class="muted" style="font-size:.82rem;word-break:break-all;margin:0 0 8px">${esc(appUrl())}</p><button class="btn" data-shareapp>Share link</button></div></div>`;
  }
  async function shareApp() {
    const url = appUrl();
    try { if (navigator.share) { await navigator.share({ title: "WWASD?", text: "WWASD? custody sergeant reference. Open in Chrome (or Safari on iPhone) and add it to your home screen.", url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    copy(url);
  }
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (!location.hash || location.hash === "#/") route(); });
  window.addEventListener("appinstalled", () => { installEvt = null; store.set("installed", true); });
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  function installBanner() {
    if (standalone() || store.get("installDismiss", false)) return "";
    if (installEvt) return `<div class="row hb gold"><div><b>Install WWASD? on this phone</b><small>Adds the app to your home screen. Works offline.</small></div><button class="btn" data-install>Install</button><button class="mini" data-nodismiss aria-label="Dismiss">&times;</button></div>`;
    if (isIOS()) return `<div class="row hb gold"><div><b>Add WWASD? to your home screen</b><small>Tap the Share button <span class="iosshare">&#x2191;&#xFE0E;</span> at the bottom of Safari, then <b>Add to Home Screen</b>.</small></div><button class="mini" data-nodismiss aria-label="Dismiss">&times;</button></div>`;
    return "";
  }
  main.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.install != null && installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (er) {} installEvt = null; route(); }
    if (b.dataset.nodismiss != null) { store.set("installDismiss", true); route(); }
  });
  async function notifyOnOpen() {
    try {
      if (!store.get("notifyOpen", false) || !("Notification" in window) || Notification.permission !== "granted") return;
      if (sessionStorage.getItem("wwasd:notified")) return;
      const c = pkgCounts(); if (!c.over && !c.soon) return;
      sessionStorage.setItem("wwasd:notified", "1");
      const body = [c.over && `${c.over} overdue`, c.soon && `${c.soon} due within 3 days`].filter(Boolean).join(", ");
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) reg.showNotification("WWASD? force packages", { body, icon: "icons/icon-192.png", tag: "wwasd-pkgs" });
      else new Notification("WWASD? force packages", { body, icon: "icons/icon-192.png" });
    } catch (e) {}
  }

  /* ================= print pocket cards ================= */
  function renderPrint() {
    const pocket = CARDS.filter((c) => c.pocket && c.print);
    const sel = store.get("printsel", pocket.map((c) => c.id));
    let h = `<div class="noprint"><div class="crumbs"><a href="#/">Home</a></div><h1 style="margin:0 0 6px">Print pocket cards</h1><p class="muted" style="margin:0 0 12px">Each card prints front then back on 3&times;5 stock. Print double-sided, flip on the <b>short edge</b>. Set paper size to 3&times;5 / index card and margins to none. One-sided cards print a blank back so the pairs stay lined up.</p>`;
    h += `<div class="printbar">${pocket.map((c) => `<label><input type="checkbox" data-ps="${c.id}" ${sel.includes(c.id) ? "checked" : ""}> ${esc(c.title)}</label>`).join("")}<button class="btn gold" data-print>Print</button></div></div>`;
    const foot = `<span class="foot">WWASD? &middot; checked ${esc(APP.checked)}</span>`;
    h += `<div class="pcwrap">${pocket.filter((c) => sel.includes(c.id)).map((c) => `<div class="pcpair">${c.print.frontSide ? `<div class="pc sway"><div class="rin">${c.print.front}${foot}</div></div>` : `<div class="pc">${c.print.front}${foot}</div>`}<div class="pc ${c.print.back ? "" : "blank"}">${c.print.back || ""}${c.print.back ? foot : ""}</div></div>`).join("")}</div>`;
    main.innerHTML = h;
  }

  /* ================= router ================= */
  let tick = null;
  function route() {
    $$(".tool", main).forEach((t) => t._leave && t._leave());
    const hsh = location.hash.replace(/^#\/?/, "");
    const [p, a] = hsh.split("/");
    clearInterval(tick);
    let active = null;
    if (p === "card") { renderCard(a); active = a; }
    else if (p === "cat") renderCat(a);
    else if (p === "print") { renderPrint(); active = "#print"; }
    else if (p === "search") renderSearch(decodeURIComponent(a || ""));
    else renderHome();
    renderSide(active);
    tick = setInterval(() => $$(".tool", main).forEach((t) => t._tick && t._tick()), 1000);
    if (p !== "search") window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  const q = $("#q");
  let qt;
  q.addEventListener("input", () => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      const val = q.value.trim();
      if (val) { if (location.hash !== "#/search/" + encodeURIComponent(val)) history.replaceState(null, "", "#/search/" + encodeURIComponent(val)); renderSearch(val); renderSide(null); }
      else if (location.hash.startsWith("#/search")) location.hash = "#/";
    }, 120);
  });
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") { const r = search(q.value.trim()); if (r.length === 1) { location.hash = "#/card/" + r[0].id; q.value = ""; q.blur(); } } });
  document.addEventListener("click", (e) => { const a = e.target.closest("a[href^='#/card']"); if (a && q.value) q.value = ""; });

  /* ================= splash ================= */
  function splash() {
    const sp = $("#splash");
    let seen = false; try { seen = sessionStorage.getItem("wwasd:splash") === "1"; } catch (e) {}
    if (seen || store.get("nosplash", false)) return;
    $("#splash-rule").textContent = APP.rules[Math.floor(Math.random() * APP.rules.length)];
    sp.hidden = false;
    const close = () => { sp.classList.add("out"); setTimeout(() => (sp.hidden = true), 400); try { sessionStorage.setItem("wwasd:splash", "1"); } catch (e) {} };
    sp.addEventListener("click", close);
    setTimeout(close, 3500);
  }

  async function loadPolicyStatus() {
    try { const r = await fetch("policy-status.json", { cache: "no-store" }); if (r.ok) { policyStatus = await r.json(); route(); } } catch (e) {}
    try { const r = await fetch("policy-live.json", { cache: "no-store" }); if (r.ok) { policyLive = await r.json(); if (Object.keys(policyLive.pages || {}).length) route(); } } catch (e) {}
  }

  /* ================= boot ================= */
  splash();
  route();
  loadPolicyStatus();
  setInterval(announce, 1000);
  setTimeout(notifyOnOpen, 1500);
  if ("serviceWorker" in navigator && location.protocol === "https:") { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {} }
})();
