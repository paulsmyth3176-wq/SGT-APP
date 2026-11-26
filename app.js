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
    let h = `<a href="#/" class="${!activeId ? "on" : ""}">Home</a>`;
    CATEGORIES.forEach((cat) => {
      h += `<h4>${esc(cat.name)}</h4>`;
      CARDS.filter((c) => c.cat === cat.id).forEach((c) => {
        h += `<a href="#/card/${c.id}" class="${c.id === activeId ? "on" : ""}">${esc(c.title)}${c.pocket ? '<span class="pk">&#9733;</span>' : ""}</a>`;
      });
    });
    h += `<h4>Tools</h4><a href="#/print">Print pocket cards</a>`;
    $("#side").innerHTML = h;
  }
  const row = (c) => `<a class="row" href="#/card/${c.id}"><div><b>${esc(c.title)}${c.pocket ? '<span class="badge">POCKET</span>' : ""}${isRevised(c) ? '<span class="badge rev">REVISED</span>' : ""}</b><small>${esc(c.sub || "")}</small></div><span class="arrow">&rsaquo;</span></a>`;

  function renderHome() {
    const f = favs().map((id) => byId[id]).filter(Boolean);
    const r = store.get("recent", []).map((id) => byId[id]).filter(Boolean);
    let h = `<div class="hero"><img src="icons/icon-192.png" alt=""><div><h1>${esc(APP.long)}</h1><p>Custody sergeant quick reference &middot; content checked ${esc(APP.checked)}</p></div></div>`;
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
  const extraText = { notify: NOTIFY_ITEMS.map((i) => i.t).join(" "), lesslethal: LESS_LETHAL.map((w) => w.name).join(" "), limitations: LIMIT_TECHNIQUES.map((t) => t.label).join(" ") };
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
    h += `<div class="cardhead"><h1>${esc(c.title)}${c.pocket ? '<span class="badge">POCKET</span>' : ""}</h1><button class="star" data-fav="${c.id}" aria-label="Favorite">${isFav(c.id) ? "&#9733;" : "&#9734;"}</button></div>`;
    if (c.sub) h += `<p class="cardsub">${esc(c.sub)}</p>`;
    if ((c.sources || []).length || c.forms) h += `<div class="srcs">${(c.sources || []).map((s) => s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>` : `<span>${esc(s.label)}</span>`).join("")}${formsHTML(c)}</div>`;
    if (isRevised(c)) h += `<div class="revbanner"><b>Policy revised &ndash; under review.</b> A linked policy page changed since this card was checked. Confirm against the source before relying on it.</div>`;
    h += c.blocks.map((b, bi) => blockHTML(c, b, bi)).join("");
    h += policyHTML(c.policy);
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
    ({ limits: toolLimits, lesslethal: toolLess, notify: toolNotify, deadlines: toolDeadlines, timer: toolTimer, interview: toolInterview, contacts: toolContacts, settings: toolSettings }[tool] || (() => {}))(el, p);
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
  function cfitToday(date) {
    const sch = store.get("cfit", null); if (!sch) return { none: true };
    const d = date || new Date();
    const mk = d.getFullYear() + "-" + pad(d.getMonth() + 1);
    const e = sch.months[mk] && sch.months[mk][d.getDate()];
    return { sch, entry: e || null, expired: !e && Object.keys(sch.months).sort().pop() < mk };
  }
  function cfitHTML() {
    const t = cfitToday();
    if (t.none) return `<p class="muted">No on-call schedule loaded on this device. <a href="#/card/contacts">Load it on the Contacts card.</a></p>`;
    let h = "";
    if (t.entry) h += `<div class="oncall"><span>Today’s on-call</span><b>Sergeant ${esc(t.entry.name)}</b>${telLink(t.entry.phone)}</div>`;
    else h += `<p class="warnline">${t.expired ? "The loaded schedule has expired. Load the new one." : "No one listed for today on the loaded schedule."}</p>`;
    if (t.sch.backup) h += `<p class="muted" style="margin:6px 0 0">If unable to reach the on-call sergeant: ${esc(t.sch.backup.title)} ${esc(t.sch.backup.name)} ${telLink(t.sch.backup.phone)}</p>`;
    return h;
  }

  /* ---------- Notification checker ---------- */
  function toolNotify(el) {
    let st = store.get("notify", { cat: "", sel: [], tab: "all" });
    const save = () => store.set("notify", st);
    const UNIT = { "IAB-CALL": "IAB", "IAB-FORM": "IAB", CFRT: "CFRT", JIU: "JIU" };
    function draw() {
      const sel = st.sel.map((i) => NOTIFY_ITEMS[i]).filter(Boolean);
      const has = (u) => sel.some((i) => i.u.includes(u));
      const cfit = st.cat === "2" || st.cat === "3";
      let h = `<div class="blkbar"><h3>What happened?</h3><button class="mini" data-clr>Clear</button></div>`;
      h += `<p class="lbl">Force category</p><div class="seg">${[["", "None / unknown"], ["pfp", "PFP"], ["nc", "Non-Cat"], ["1", "Cat 1"], ["2", "Cat 2"], ["3", "Cat 3"]].map(([v, l]) => `<button data-cat="${v}" class="${st.cat === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      // results
      let res = "";
      if (has("IAB-CALL")) res += `<div class="nres red"><div class="nh"><b>IAB &mdash; immediate verbal notification to the on-call IAB Lt</b></div><p>The IAB Lt decides whether the Force/Shooting Response Team responds. If IAB responds, no Mandatory Notification Form; if not, complete it and email it to &ldquo;IAB Mandatory Notification.&rdquo; The W/C notifies the unit commander of any IAB response.</p><p><b>If the team responds, the sergeant only:</b> notifies the W/C, identifies witnesses, keeps involved members from communicating, preserves the scene and evidence. No inmate interview unless the IAB Lt directs.</p><div class="nc">${telLink(contact("iab").phone)}</div></div>`;
      else if (has("IAB-FORM")) res += `<div class="nres amber"><div class="nh"><b>IAB &mdash; verbal notification + Mandatory Notification Form</b></div><p>Notify the on-call IAB Lt and email the form to &ldquo;IAB Mandatory Notification.&rdquo;</p><div class="nc">${telLink(contact("iab").phone)}</div></div>`;
      if (has("CFRT")) { const c = contact("cfrt"); res += `<div class="nres amber"><div class="nh"><b>CFRT &mdash; W/C notifies the CFRT Lt by phone</b></div><p>${esc(c.note || "")}</p><div class="nc">${esc(c.unit)}: ${telLink(c.phone)}</div></div>`; }
      if (cfit) res += `<div class="nres amber"><div class="nh"><b>CFIT &mdash; contact the on-call sergeant (Category ${st.cat})</b></div>${cfitHTML()}</div>`;
      if (has("JIU")) { const c = contact("jiu"); res += `<div class="nres blue"><div class="nh"><b>JIU &mdash; email notification</b></div><p>Email JIU and note the notification in the report narrative.</p><div class="nc">${c.phone ? telLink(c.phone) : '<span class="muted">Email address not added yet</span>'}</div></div>`; }
      if (!res) res = `<div class="nres"><p class="muted" style="margin:0">Set the force category and check everything that happened. Notifications appear here.</p></div>`;
      h += `<div class="nresults">${res}</div>`;
      // tabs + list
      const tabs = [["all", "All"], ["IAB", "IAB"], ["CFRT", "CFRT"], ["JIU", "JIU"]];
      h += `<div class="filt" style="margin-top:14px">${tabs.map(([v, l]) => `<button data-tab="${v}" class="${st.tab === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      let lastG = "";
      h += `<ul class="iabl">`;
      NOTIFY_ITEMS.forEach((it, i) => {
        if (st.tab !== "all" && !it.u.some((u) => UNIT[u] === st.tab)) return;
        if (it.g !== lastG) { h += `<li class="grp">${esc(it.g)}</li>`; lastG = it.g; }
        h += `<li><label><input type="checkbox" data-i="${i}" ${st.sel.includes(i) ? "checked" : ""}><span>${esc(it.t)} ${it.u.map((u) => `<span class="lv ${u === "IAB-CALL" ? "call" : u === "JIU" ? "jiu" : "form"}">${u === "IAB-CALL" ? "IAB CALL" : u === "IAB-FORM" ? "IAB FORM" : u}</span>`).join("")}</span></label></li>`;
      });
      h += `</ul><p class="muted" style="font-size:.8rem;margin-top:8px">CFIT is set by the force category above.</p>`;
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

  /* ---------- Deadlines ---------- */
  function toolDeadlines(el) {
    let v = store.get("incdt", "");
    function draw() {
      let h = `<h3>Deadline calculator</h3><label class="field">Incident date and time<input type="datetime-local" value="${esc(v)}"></label>`;
      const items = [
        ["First reports: everyone who used, directed, or witnessed force", null, "Before going off duty"],
        ["Database entry: summary + force category", null, "End of shift"],
        ["PDE entry", 1, ""],
        ["W/C force package to unit commander", 21, ""]
      ];
      const d = v ? new Date(v) : null, now = new Date();
      h += `<div class="dl">${items.map(([label, days, txt]) => {
        let when = txt, cls = "";
        if (days && d && !isNaN(d)) { const due = new Date(d.getTime() + days * 864e5); when = (days === 1 ? "24 hrs: " : days + " days: ") + fmtDT(due); if (due < now) cls = "past"; }
        else if (days) when = days === 1 ? "24 hours" : days + " days";
        return `<div><span>${label}</span><span class="when ${cls}">${when}</span></div>`;
      }).join("")}</div>`;
      if (d && !isNaN(d)) h += `<div class="btns"><button class="btn alt" data-cp>Copy deadlines</button></div>`;
      el.innerHTML = h;
    }
    el.addEventListener("change", (e) => { if (e.target.type === "datetime-local") { v = e.target.value; store.set("incdt", v); draw(); } });
    el.addEventListener("click", (e) => { if (e.target.closest("[data-cp]")) copy($$(".dl div", el).map((r) => strip(r.children[0].innerHTML) + ": " + strip(r.children[1].innerHTML)).join("\n")); });
    draw();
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
    }).join("") + (recordingActive ? `<span class="pill rec">&#9679; REC</span>` : "");
  }

  function toolTimer(el, pid) {
    const P = TIMER_PRESETS[pid];
    el.classList.add("timer");
    let form = null; // {type, id}
    function draw() {
      const s = getT(pid);
      if (!s || !s.start) {
        el.innerHTML = `<h3>${esc(P.name)} timer</h3><p class="muted" style="font-size:.9rem;margin:0 0 4px">Before placement:</p><ul>${P.pre.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><div class="btns"><button class="btn" data-start>Start: placed now</button></div>${soundBar()}<p class="muted" style="font-size:.8rem;margin-top:8px">Keeps time even if you close the app. Voice reminders play while the app is open; the screen stays on while a timer runs.</p>`;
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
          if (e.auth) btn = `<button data-form="auth">Authorize 30 min</button>`;
          else if (e.kind === "rec") btn = `<button data-log="${e.id}" data-label="${esc(e.label)}">Done</button>`;
          else if (e.extend) btn = `<button data-form="extend">Extend 2 hrs</button>`;
          else if (e.reason && !e.done) btn = `<button data-form="reason">Not removed: why</button>`;
          else if (e.canDone && !e.done) btn = `<button data-log="${e.doneId || e.id}" data-label="${esc(e.label)}">Done</button>`;
          h += `<div class="ev ${cls}"><div><b>${esc(e.label)}</b><small>${sub}</small></div>${btn}</div>`;
          if (form && ((form === "auth" && e.auth) || (form === "extend" && e.extend) || (form === "reason" && e.reason))) h += formHTML(form);
        });
        if (P.extendable) h += `<div class="btns" style="margin-top:2px"><button class="btn alt" data-log="calm" data-label="Inmate calm (30-minute clock started)">Inmate calm: start 30-min clock</button></div>`;
        h += `<p class="muted" style="font-size:.85rem;margin:10px 0 0">${esc(P.endNote)}</p>`;
        h += `<div class="btns"><button class="btn red" data-end>${esc(P.endLabel)}</button><button class="btn alt" data-form="note">Add note</button><button class="btn alt" data-mute>${Date.now() < store.get("muteUntil", 0) ? "Muted" : "Mute 5 min"}</button></div>`;
        if (form === "note") h += formHTML("note");
      }
      h += `<div class="log">${(s.log || []).map((x) => `<div>${fmtTime(new Date(x.t))} &mdash; ${esc(x.label)}</div>`).join("") || "<div>No entries yet.</div>"}</div>`;
      h += `<div class="btns"><button class="btn alt" data-copy>Copy log for ${esc(P.form)}</button><button class="btn alt" data-reset>New / reset</button></div>`;
      if (!end) h += soundBar();
      el.innerHTML = h;
    }
    function soundBar() {
      const c = voiceCfg();
      return `<div class="soundbar"><span>Reminders:</span>${[["voice", "Voice"], ["beep", "Beep"], ["vibrate", "Vibrate"], ["silent", "Silent"]].map(([v, l]) => `<button data-mode="${v}" class="${c.mode === v ? "on" : ""}">${l}</button>`).join("")}<a href="#/card/settings">Voice settings</a></div>`;
    }
    function formHTML(type) {
      const m = me(), who = m.last ? `${m.rank} ${m.last}${m.emp ? " #" + m.emp : ""}` : "";
      if (type === "auth") return `<div class="tform" data-type="auth"><b>Authorize 30 more minutes</b><label>Sergeant<input name="who" value="${esc(who)}" placeholder="Rank, name, employee #"></label><label>Reason<select name="why"><option>Violent</option><option>Physically resistive</option><option>Threat of physical harm</option></select></label><label>Explanation (required)<input name="exp" placeholder="What the inmate is doing"></label><div class="btns"><button class="btn" data-save="auth">Save authorization</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      if (type === "extend") return `<div class="tform" data-type="extend"><b>Extend 2 hours</b><label>Approved by (Lt or above, or on-duty W/C)<input name="who" placeholder="Rank, name, employee #"></label><label>Medical staff consulted?<select name="med"><option>Yes</option><option>No</option></select></label><label>Reason<select name="why"><option>Violent</option><option>Self-destructive</option><option>High security risk</option><option>Other</option></select></label><label>Notes<input name="exp" placeholder="Optional"></label><div class="btns"><button class="btn" data-save="extend">Save extension</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      if (type === "reason") return `<div class="tform" data-type="reason"><b>Why the inmate couldn’t be safely removed by 1 hour</b><label>Reason<input name="exp" placeholder="Required"></label><div class="btns"><button class="btn" data-save="reason">Save</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
      return `<div class="tform" data-type="note"><label>Note<input name="exp" placeholder="Note for the log"></label><div class="btns"><button class="btn" data-save="note">Save note</button><button class="btn alt" data-cancel>Cancel</button></div></div>`;
    }
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      let s = getT(pid);
      if (b.dataset.mode) { const c = voiceCfg(); c.mode = b.dataset.mode; store.set("voice", c); if (c.mode === "voice") speak("Voice reminders on.", true); }
      if (b.dataset.start != null) {
        if (pid === "chair") {
          const last = store.get("chairlast", null);
          if (last && last.full && Date.now() - last.end < 30 * 6e4 && !armed(b, "Out < 30 min after a full 2 hrs — tap again if exigent")) return;
        }
        s = { start: Date.now(), log: [{ id: "start", label: P.name + " placement", t: Date.now() }] };
        store.del("spoken:" + pid); setT(pid, s);
        try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch (er) {}
        speak(P.say + " timer started.");
      }
      if (b.dataset.log) { s.log.push({ id: b.dataset.log, label: b.dataset.label, t: Date.now() }); setT(pid, s); }
      if (b.dataset.form) { form = form === b.dataset.form ? null : b.dataset.form; draw(); const i = $(".tform input:not([value]), .tform input", el); if (i) i.focus(); return; }
      if (b.dataset.cancel != null) { form = null; }
      if (b.dataset.save) {
        const f = b.closest(".tform"), v = (n) => { const x = f.querySelector(`[name=${n}]`); return x ? x.value.trim() : ""; };
        const type = b.dataset.save;
        if ((type === "auth" || type === "reason") && !v("exp")) { toast("Explanation required"); return; }
        if (type === "extend" && !v("who")) { toast("Who approved?"); return; }
        if (type === "auth") s.log.push({ id: "sgt", label: `Continued retention authorized by ${v("who") || "sergeant"}: ${v("why")} — ${v("exp")}`, t: Date.now() });
        if (type === "extend") { const n = countLog(s, "extend") + 1; s.log.push({ id: "extend", label: `Extension ${n} (2 hrs) approved by ${v("who")}; medical consulted: ${v("med")}; reason: ${v("why")}${v("exp") ? " — " + v("exp") : ""}`, t: Date.now() }); }
        if (type === "reason") s.log.push({ id: "remove1", label: "Not removed by 1 hour: " + v("exp"), t: Date.now() });
        if (type === "note" && v("exp")) s.log.push({ id: "note", label: "Note: " + v("exp"), t: Date.now() });
        setT(pid, s); form = null;
      }
      if (b.dataset.mute != null) { store.set("muteUntil", Date.now() + 5 * 6e4); toast("Reminders muted for 5 minutes"); try { speechSynthesis.cancel(); } catch (er) {} }
      if (b.dataset.end != null) {
        if (!armed(b, "Tap again to confirm removal")) return;
        s.end = Date.now(); s.log.push({ id: "end", label: P.endLabel, t: s.end }); setT(pid, s);
        if (pid === "chair") store.set("chairlast", { end: s.end, full: s.end - s.start >= 120 * 6e4 });
      }
      if (b.dataset.reset != null) { if (!armed(b, "Tap again to clear")) return; store.del(tKey(pid)); store.del("spoken:" + pid); }
      if (b.dataset.copy != null) {
        copy(`${P.name} log (${P.form})\nPlaced: ${fmtDT(new Date(s.start))}${s.end ? "\nRemoved: " + fmtDT(new Date(s.end)) : ""}\n\n${s.log.map((x) => fmtTime(new Date(x.t)) + "  " + x.label).join("\n")}`);
        return;
      }
      draw();
    });
    draw();
    let lastSlot = 0;
    el._tick = () => {
      const s = getT(pid); if (!(s && s.start && !s.end)) return;
      const now = Date.now(), slot = Math.floor(now / 15000);
      if (slot !== lastSlot && !form && !el.contains(document.activeElement)) { lastSlot = slot; draw(); return; }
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
    const st = { stream: null, rec: null, chunks: [], start: null, facing: "user", sid: null, mime: "", stamp: store.get("stamp", false), raf: 0, canvas: null, markers: [], wtype: store.get("wtype", "inmate"), willing: null, consent: null, lastFile: null };
    const v = (n) => store.get("iv:" + n, "");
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
        if (st.consent !== "yes") return h;
      }
      if (T.willing && st.willing !== "yes") {
        h += `<div class="prompt"><b>Ask:</b> &ldquo;I&rsquo;m looking into an incident that happened in ${v("loc") ? esc(v("loc")) : "[location]"} at about [time]. Are you willing to talk with me about anything you saw or heard?&rdquo;<div class="btns"><button class="btn" data-willing="yes">Yes</button><button class="btn alt" data-willing="no">No</button></div></div>`;
        if (st.willing === "no") h += `<div class="prompt warnp"><b>State on camera:</b> &ldquo;Inmate ____, booking number ____, declined to be interviewed.&rdquo; Then stop recording.</div>`;
        if (st.willing !== "yes") return h;
      }
      h += `<ol class="bigq">${I.qs.concat(T.extra).map((q) => `<li>${q}</li>`).join("")}</ol><p class="muted" style="font-size:.85rem;margin:6px 0 0">${esc(I.reminder)}</p>`;
      return h;
    }
    function draw() {
      const canCam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
      let h = `<h3>${esc(I.title)}</h3>`;
      h += `<div class="rec-recover" hidden></div>`;
      if (canCam) {
        h += `<div class="camwrap"><div class="cam ${st.stream ? "on" : ""}"><video playsinline muted autoplay></video>${st.stream ? "" : `<button class="camon" data-cam>Turn on camera</button>`}<div class="recind" ${st.rec ? "" : "hidden"}>&#9679; REC <span class="rt">0:00</span></div></div>`;
        h += `<div class="camctl">${st.rec ? `<button class="btn red" data-stop>&#9632; Stop</button>${preset === "witness" ? `<button class="btn alt" data-mark>Next witness</button>` : ""}` : `<button class="btn red" data-rec ${st.stream ? "" : "disabled"}>&#9679; Record</button><button class="btn alt" data-flip ${st.stream ? "" : "disabled"}>Switch camera</button>`}</div></div>`;
        h += `<div class="camfields"><label>Location<input data-iv="loc" value="${esc(v("loc"))}" placeholder="e.g. MCJ Module 2600, C-row" ${st.rec ? "disabled" : ""}></label><label>Booking # (for the file name)<input data-iv="bk" value="${esc(v("bk"))}" placeholder="Optional" ${st.rec ? "disabled" : ""}></label><label class="inline"><input type="checkbox" data-stamp ${st.stamp ? "checked" : ""} ${st.rec ? "disabled" : ""}> Stamp date, time, and my name on the video</label></div>`;
        if (st.lastFile) h += `<div class="saved">Saved: <b>${esc(st.lastFile.name)}</b> <span class="muted">(Downloads)</span><div class="btns"><button class="btn alt" data-resave>Save again</button>${navigator.canShare ? `<button class="btn alt" data-share>Share / move</button>` : ""}</div></div>`;
      } else {
        h += `<div class="prompt warnp">The camera isn’t available here. Use the script below while recording on the approved handheld device.</div>`;
      }
      h += `<div class="introbox"><span class="lbl">Introduction</span><p class="intro">${intro(st.start ? new Date(st.start) : null)}</p></div>`;
      if (st.markers.length) h += `<div class="log">${st.markers.map((m, i) => `<div>Witness ${i + 2} starts at ${m}</div>`).join("")}</div>`;
      h += `<div class="qs2">${qsHTML()}</div>`;
      el.innerHTML = h;
      const vid = $("video", el); if (vid && st.stream) { vid.srcObject = st.stream; vid.play().catch(() => {}); }
      checkRecovery();
    }
    async function checkRecovery() {
      try {
        const ss = (await idb.all("sessions")).filter((x) => x.preset === preset && !x.done && x.id !== st.sid);
        const box = $(".rec-recover", el); if (!box || !ss.length) return;
        const s = ss[0];
        box.hidden = false;
        box.innerHTML = `<div class="prompt warnp"><b>Unsaved recording found</b> from ${fmtDT(new Date(s.start))}. The app closed before it was saved.<div class="btns"><button class="btn" data-recover="${s.id}">Save it now</button><button class="btn alt" data-discard="${s.id}">Discard</button></div></div>`;
      } catch (e) {}
    }
    async function camOn() {
      try {
        if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
        st.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: st.facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
        draw();
      } catch (e) { toast("Camera not allowed. Check the browser’s camera permission."); }
    }
    function fileName(d, ext) {
      const m = me(), bk = v("bk") ? "_" + v("bk").replace(/[^\w-]/g, "") : "";
      return `${preset === "suspect" ? "SuspectInterview" : "WitnessInterview"}${bk}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${hrs(d)}${m.last ? "_" + m.last.replace(/[^\w-]/g, "") : ""}.${ext}`;
    }
    async function startRec() {
      st.mime = pickMime(); st.start = Date.now(); st.sid = "s" + st.start; st.chunks = []; st.markers = [];
      let stream = st.stream;
      if (st.stamp) {
        const vid = $("video", el), cv = document.createElement("canvas");
        const vs = st.stream.getVideoTracks()[0].getSettings();
        cv.width = vs.width || 1280; cv.height = vs.height || 720;
        const ctx = cv.getContext("2d"), who = meIntro() || "";
        const drawF = () => {
          ctx.drawImage(vid, 0, 0, cv.width, cv.height);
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
      const ext = /mp4/.test(st.mime) ? "mp4" : "webm";
      const name = fileName(new Date(st.start), ext);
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
    el._tick = () => { const r = $(".rt", el); if (r && st.start) { const t = Math.floor((Date.now() - st.start) / 1000); r.textContent = `${Math.floor(t / 60)}:${pad(t % 60)}`; } };
    el._leave = () => { if (st.rec) { try { st.rec.stop(); } catch (e) {} } if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); };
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
      const sch = store.get("cfit", null);
      const ks = sch ? Object.keys(sch.months).sort() : [];
      const span = ks.length ? `${new Date(ks[0] + "-02").toLocaleDateString("en-US", { month: "short", year: "numeric" })} – ${new Date(ks[ks.length - 1] + "-02").toLocaleDateString("en-US", { month: "short", year: "numeric" })}` : "";
      let h = `<h3>CFIT on-call</h3>${cfitHTML().replace(/<a href="#\/card\/contacts">[^<]*<\/a>/, "")}`;
      if (sch) {
        const tm = new Date(Date.now() + 864e5), t2 = cfitToday(tm);
        if (t2.entry) h += `<p class="muted" style="margin:6px 0 0">Tomorrow: Sergeant ${esc(t2.entry.name)}</p>`;
        h += `<p class="muted" style="font-size:.82rem;margin:8px 0 0">Schedule loaded on this device: ${esc(span)} (${sch.count} days).</p>`;
      }
      h += `<div class="btns"><label class="btn alt filebtn">Load on-call schedule (.docx)<input type="file" accept=".docx" hidden></label>${sch ? `<button class="btn alt" data-rmcfit>Remove schedule</button>` : ""}</div>`;
      h += `<p class="muted" style="font-size:.8rem;margin:6px 0 0">The schedule stays on this device only. It is never uploaded or shared.</p>`;
      h += `<h3 style="margin-top:18px">Units</h3><div class="contacts">${CONTACTS.filter((c) => c.id !== "cfit").map((c) => `<div class="ct"><b>${esc(c.unit)}</b><div>${telLink(c.phone)}${c.hours ? ` <span class="muted">&middot; ${esc(c.hours)}</span>` : ""}</div>${c.email ? `<div class="muted">Email: ${esc(c.email)}</div>` : ""}${c.note ? `<div class="muted" style="font-size:.85rem">${esc(c.note)}</div>` : ""}${c.src ? `<div class="srcmini">Source: ${esc(c.src)}</div>` : ""}</div>`).join("")}</div>`;
      el.innerHTML = h;
    }
    el.addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { const xml = await unzipEntry(await f.arrayBuffer(), "word/document.xml"); const sch = parseCfit(xml); store.set("cfit", sch); toast(`Loaded ${sch.count} on-call days`); }
      catch (er) { toast("Couldn’t read that file: " + er.message); }
      draw();
    });
    el.addEventListener("click", (e) => { const b = e.target.closest("button[data-rmcfit]"); if (b) { if (!armed(b, "Tap again to remove")) return; store.del("cfit"); draw(); } });
    draw();
  }

  /* ---------- Settings ---------- */
  function toolSettings(el) {
    function draw() {
      const m = me(), c = voiceCfg();
      const voices = ("speechSynthesis" in window) ? speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)) : [];
      let h = `<h3>My Info</h3><p class="muted" style="margin:0 0 8px;font-size:.88rem">Used in interview introductions, file names, and timer logs. Stays on this device.</p>`;
      h += `<div class="formgrid"><label>Rank<select data-me="rank">${["Sergeant", "Lieutenant", "Captain", "Deputy", "Custody Assistant"].map((r) => `<option ${m.rank === r ? "selected" : ""}>${r}</option>`).join("")}</select></label><label>Last name<input data-me="last" value="${esc(m.last)}" placeholder="Smyth"></label><label>Employee #<input data-me="emp" value="${esc(m.emp)}" inputmode="numeric" placeholder="602041"></label><label>Facility<input data-me="facility" value="${esc(m.facility)}" placeholder="Optional"></label></div>`;
      h += `<p class="preview">Introduction preview: <b>${esc(meIntro() || "(fill in your info)")}</b>. It is ${longDate(new Date())} at ${hrs(new Date())} hours.</p>`;
      h += `<h3 style="margin-top:18px">Timer reminders</h3><div class="seg">${[["voice", "Voice"], ["beep", "Beep"], ["vibrate", "Vibrate only"], ["silent", "Silent"]].map(([v, l]) => `<button data-mode="${v}" class="${c.mode === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
      h += `<div class="formgrid" style="margin-top:10px"><label>Voice<select data-voice>${voices.length ? `<option value="">Device default</option>` + voices.map((x) => `<option value="${esc(x.voiceURI)}" ${c.uri === x.voiceURI ? "selected" : ""}>${esc(x.name)} (${esc(x.lang)})</option>`).join("") : `<option>Device default</option>`}</select></label><label>Speed <span class="muted">${(c.rate || 1).toFixed(1)}x</span><input type="range" min="0.6" max="1.6" step="0.1" value="${c.rate || 1}" data-rate></label></div>`;
      h += `<div class="btns"><button class="btn alt" data-test>Test voice</button></div><p class="muted" style="font-size:.82rem;margin-top:6px">Voices come from this device, so the list differs between phones. Reminders: 2 minutes before a check is due, when it’s due, then once a minute while overdue.</p>`;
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
    });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.mode) { const c = voiceCfg(); c.mode = b.dataset.mode; store.set("voice", c); draw(); }
      if (b.dataset.test != null) speak("WRAP. Safety check due in two minutes.", true);
      if (b.dataset.wipe != null) { if (!armed(b, "Tap again to erase everything on this device")) return; try { Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k)); } catch (er) {} toast("Cleared"); draw(); }
    });
    if ("speechSynthesis" in window) { try { speechSynthesis.onvoiceschanged = () => { if (el.isConnected) draw(); }; } catch (e) {} }
    draw();
  }

  /* ================= print pocket cards ================= */
  function renderPrint() {
    const pocket = CARDS.filter((c) => c.pocket && c.print);
    const sel = store.get("printsel", pocket.map((c) => c.id));
    let h = `<div class="noprint"><div class="crumbs"><a href="#/">Home</a></div><h1 style="margin:0 0 6px">Print pocket cards</h1><p class="muted" style="margin:0 0 12px">Each card prints front then back on 3&times;5 stock. Print double-sided, flip on the <b>short edge</b>. Set paper size to 3&times;5 / index card and margins to none. One-sided cards print a blank back so the pairs stay lined up.</p>`;
    h += `<div class="printbar">${pocket.map((c) => `<label><input type="checkbox" data-ps="${c.id}" ${sel.includes(c.id) ? "checked" : ""}> ${esc(c.title)}</label>`).join("")}<button class="btn gold" data-print>Print</button></div></div>`;
    const foot = `<span class="foot">WWASD? &middot; checked ${esc(APP.checked)}</span>`;
    h += `<div class="pcwrap">${pocket.filter((c) => sel.includes(c.id)).map((c) => `<div class="pcpair"><div class="pc">${c.print.front}${foot}</div><div class="pc ${c.print.back ? "" : "blank"}">${c.print.back || ""}${c.print.back ? foot : ""}</div></div>`).join("")}</div>`;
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
    else if (p === "print") renderPrint();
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
  }

  /* ================= boot ================= */
  splash();
  route();
  loadPolicyStatus();
  setInterval(announce, 1000);
  if ("serviceWorker" in navigator && location.protocol === "https:") { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {} }
})();
