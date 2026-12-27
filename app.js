/* Stuckwell app */
(function () {
  "use strict";
  var C = window.StuckwellCore;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- storage ---------- */
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function track(name) { try { if (typeof window.va === "function") window.va("event", { name: name }); } catch (e) {} }

  /* ---------- menu ---------- */
  var menuBtn = $(".menu-btn"), menuPanel = $(".menu-panel");
  if (menuBtn && menuPanel) {
    menuBtn.addEventListener("click", function () {
      var open = menuPanel.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------- service worker after a download ---------- */
  function enableOffline() {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function () {});
  }

  if (!C) return;
  var PT_MM = C.PT_MM;

  var tool = $("#tool");
  if (!tool) { if (lsGet("stuckwell.downloaded")) enableOffline(); return; }

  var body = document.body;
  var pageSheet = tool.getAttribute("data-sheet") || "";
  var job = tool.getAttribute("data-job") || "address";
  var isEmbed = body.classList.contains("embed");

  /* ---------- elements ---------- */
  var sheetSel = $("#sheet"), startSel = $("#start"), listEl = $("#list");
  var sizeSel = $("#size"), alignSel = $("#align");
  var countEl = $("#count"), rowsEl = $("#rows"), rowsWrap = $("#rows-wrap");
  var sheetBox = $("#sheet-box"), sheetFrame = $("#sheet-frame");
  var pageLabel = $("#page-label"), prevBtn = $("#prev-page"), nextBtn = $("#next-page");
  var dlBtn = $("#download"), dlBtn2 = $("#download-2"), stickyCount = $("#sticky-count");
  var alignBtn = $("#align-test"), wordBtn = $("#word"), printBtn = $("#print-btn");
  var sheetThumb = $("#sheet-thumb"), startStrip = $("#start-strip"), alignSeg = $("#align-seg"), sheetHint = $(".sheet-hint");
  var notice = $("#notice"), warnBox = $("#warns");
  var afterBox = $("#after");
  var saveChk = $("#save-list"), deleteSaved = $("#delete-saved");
  var exampleFlag = $("#example-flag");
  var editor = $("#editor"), editorText = $("#editor-text");
  var csvPanel = $("#csv-panel");
  var zoom = $("#zoom");

  /* ---------- examples ---------- */
  var EXAMPLES = {
    address: "Ana Ruiz\n14 Elm Street\nDayton, OH 45402\n\nBen Okafor\n8 King Street West\nToronto, ON M5H 1A1\n\nCy Lambert\n22 Bridge Road\nLeeds LS1 4AP\n\nDee Park\n5 Ocean Street\nBondi NSW 2026\n\nEli Martin\n90 Queen Street\nOttawa, ON K1P 5E2\n\nFay Chen\n3 Market Lane\nBristol BS1 5TR",
    small: "Ana Ruiz\nBen Okafor\nCy Lambert\nDee Park\nEli Martin\nFay Chen\nGus Bell\nHana Ito",
    product: "Wildflower Honey\n340 g jar\n\nSea Salt Caramels\nBox of 12\n\nLemon Curd\n220 g jar\n\nOat Biscuits\nPack of 6",
    return: "Ruiz & Co.\n14 Elm Street\nDayton, OH 45402",
    shipping: "From: Ruiz & Co., 14 Elm Street, Dayton, OH 45402 | Ana Ruiz | 8 King Street West | Toronto, ON M5H 1A1\nFrom: Ruiz & Co., 14 Elm Street, Dayton, OH 45402 | Ben Okafor | 22 Bridge Road | Leeds LS1 4AP",
    folder: "Invoices 2026\nContracts\nTax records\nInsurance\nReceipts, Q1\nStaff files",
    round: "Thank you!\nHandmade\nWith love\nFresh today\nOpen me\nSealed",
    badge: "Ana | Ruiz & Co.\nBen | Visitor\nCy | Volunteer\nDee | Speaker",
    school: "Ana Ruiz | Class 3B\nBen Okafor | Class 3B\nCy Lambert | Class 3B\nDee Park | Class 3B",
    moving: "Kitchen | Plates, mugs | 1\nKitchen | Pans | 2\nBedroom | Clothes | 3\nStudy | Books | 4"
  };

  /* ---------- state ---------- */
  var settings = lsGet("stuckwell.settings") || {};
  var state = {
    sheet: null,
    start: 1,
    size: "fit",
    align: job === "round" || job === "badge" ? "center" : "left",
    text: "",
    example: false,
    items: [],       // strings (raw label text)
    overrides: {},   // index -> edited text
    used: {},        // sheetId -> [positions]
    page: 0,
    offset: { x: 0, y: 0 },
    fromShare: false,
    saveList: false,
    lastPrinted: null
  };
  state.used = lsGet("stuckwell.used") || {};

  function regionPrefersLetter() {
    var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).map(function (l) { return String(l).toLowerCase(); });
    for (var i = 0; i < langs.length; i++) {
      var m = /-([a-z]{2})\b/.exec(langs[i]);
      if (m) return m[1] === "us" || m[1] === "ca";
    }
    return false;
  }
  function defaultSheet() {
    if (pageSheet && C.byId[pageSheet]) return pageSheet;
    return regionPrefersLetter() ? "5160" : "L7160";
  }

  /* ---------- share link ---------- */
  function readShare() {
    var q = new URLSearchParams(location.search);
    var out = {}, bad = false, any = false;
    if (q.has("sheet")) { any = true; var s = q.get("sheet"); if (C.byId[s]) out.sheet = s; else bad = true; }
    if (q.has("size")) { any = true; var z = q.get("size"); if (z === "fit" || /^(7|8|9|10|11|12|14|16|18|20|24)$/.test(z)) out.size = z; else bad = true; }
    if (q.has("align")) { any = true; var a = q.get("align"); if (a === "left" || a === "center" || a === "right") out.align = a; else bad = true; }
    if (q.has("start")) { any = true; var st = parseInt(q.get("start"), 10); if (st >= 1 && st <= 80) out.start = st; else bad = true; }
    return { any: any, bad: bad, vals: out };
  }

  function showNotice(kind, html, undo) {
    if (!notice) return;
    notice.className = "notice " + (kind || "");
    notice.innerHTML = "";
    var span = document.createElement("div");
    span.textContent = html;
    notice.appendChild(span);
    if (undo) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn btn-small"; b.textContent = undo.label;
      b.addEventListener("click", undo.fn);
      notice.appendChild(b);
    }
    notice.hidden = false;
  }

  /* ---------- init state ---------- */
  var share = readShare();
  var restoredBits = [];
  state.sheet = defaultSheet();
  if (settings.sheet && C.byId[settings.sheet] && !pageSheet) { state.sheet = settings.sheet; restoredBits.push("sheet"); }
  if (settings.size) state.size = settings.size;
  if (settings.align && job !== "round") state.align = settings.align;
  var fixes = lsGet("stuckwell.fixes") || {};
  var activeFix = lsGet("stuckwell.activeFix");
  if (activeFix && fixes[activeFix]) state.offset = { x: fixes[activeFix].x, y: fixes[activeFix].y };
  else if (settings.offset) state.offset = settings.offset;
  var hadSaved = !!(settings.sheet || settings.size || settings.align);
  if (share.any) {
    if (share.vals.sheet) state.sheet = share.vals.sheet;
    if (share.vals.size) state.size = share.vals.size;
    if (share.vals.align) state.align = share.vals.align;
    if (share.vals.start) state.start = share.vals.start;
    state.fromShare = true;
  }
  var savedList = lsGet("stuckwell.list");
  if (savedList && typeof savedList.text === "string" && savedList.text.trim()) {
    state.text = savedList.text; state.saveList = true;
  }

  /* ---------- sheet select options ---------- */
  function fillSheetOptions() {
    sheetSel.innerHTML = "";
    var groups = [["letter", "US Letter sheets"], ["a4", "A4 sheets"]];
    groups.forEach(function (g) {
      var og = document.createElement("optgroup"); og.label = g[1];
      C.SHEETS.filter(function (s) { return s.paper === g[0]; }).forEach(function (s) {
        var o = document.createElement("option"); o.value = s.id; o.textContent = s.name;
        og.appendChild(o);
      });
      sheetSel.appendChild(og);
    });
  }
  function fillStartOptions() {
    var s = C.byId[state.sheet];
    var cur = Math.min(state.start, s.per);
    startSel.innerHTML = "";
    for (var i = 1; i <= s.per; i++) {
      var o = document.createElement("option"); o.value = String(i);
      o.textContent = "label " + i;
      startSel.appendChild(o);
    }
    state.start = cur;
    startSel.value = String(cur);
  }
  fillSheetOptions();

  /* ---------- list handling ---------- */
  var csvState = null;
  function currentItems() {
    var raw;
    if (csvState && csvState.labels) raw = csvState.labels.slice();
    else raw = C.parseList(state.text);
    return raw.map(function (t, i) { return state.overrides[i] != null ? state.overrides[i] : t; });
  }

  function splitCols(line) { return line.split("|").map(function (x) { return x.trim(); }); }

  /* Turn raw label text into content for layout. */
  function contentFor(raw) {
    var s = C.byId[state.sheet];
    var lines = String(raw).split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    var align = state.align;
    var c = { lines: [], align: align };
    if (job === "return" || job === "folder") { /* plain */ }
    if (job === "folder") c.strip = true;
    if (job === "round") c.align = "center";
    if (job === "shipping") {
      var parts = String(raw).split("|").map(function (x) { return x.trim(); });
      if (parts.length >= 2) {
        c.lines.push({ text: parts[0], weight: "r", scale: 0.85 });
        c.lines.push({ text: "TO:", weight: "s", scale: 0.9 });
        parts.slice(1).forEach(function (p) { p.split(/\n|,/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x, i) { c.lines.push({ text: x, weight: i === 0 ? "s" : "r", scale: i === 0 ? 1.15 : 1 }); }); });
        return c;
      }
    }
    if (job === "badge" || job === "school" || job === "moving") {
      var p2 = splitCols(lines.join(" | "));
      if (job === "badge") {
        c.align = "center";
        c.lines.push({ text: p2[0] || "", weight: "s", scale: 2 });
        if (p2[1]) c.lines.push({ text: p2.slice(1).join(" · "), weight: "r", scale: 0.9 });
        c.maxSize = 16;
        return c;
      }
      if (job === "school") {
        c.lines.push({ text: p2[0] || "", weight: "s", scale: 1.2 });
        if (p2[1]) c.lines.push({ text: p2[1] });
        if (p2[0]) c.icon = p2[0].trim().charAt(0);
        return c;
      }
      if (job === "moving") {
        c.lines.push({ text: (p2[0] || "").toUpperCase(), weight: "s", scale: 1.6 });
        if (p2[1]) c.lines.push({ text: p2[1] });
        if (p2[2]) c.lines.push({ text: /^box/i.test(p2[2]) ? p2[2] : "Box " + p2[2], weight: "s" });
        c.maxSize = 18;
        return c;
      }
    }
    if (job === "product") {
      lines.forEach(function (l, i) { c.lines.push({ text: l, weight: i === 0 ? "s" : "r" }); });
      return c;
    }
    lines.forEach(function (l) { c.lines.push({ text: l }); });
    return c;
  }

  /* ---------- measuring ---------- */
  var mcanvas = document.createElement("canvas");
  var mctx = mcanvas.getContext("2d");
  function measure(text, size, weight) {
    mctx.font = (weight === "s" ? "600 " : "400 ") + size + "px 'IBM Plex Sans', sans-serif";
    return mctx.measureText(text).width;
  }

  /* ---------- demo part-used presentation & studio controls ---------- */
  function isDemoPartUsed() {
    var s = C.byId[state.sheet];
    if (!s) return false;
    var used = state.used[s.id] || [];
    return !!(state.example && !state.demoEnded && !used.length && state.start === 1 && !state.fromShare && s.per >= 6);
  }
  function effectiveStart() {
    if (isDemoPartUsed()) return Math.min(4, C.byId[state.sheet].per);
    return state.start;
  }
  function setBtnLabel(btn, text) {
    if (!btn) return;
    var sp = btn.querySelector(".btn-label");
    if (sp) sp.textContent = text;
    else btn.textContent = text;
  }
  function setDownloadLabels(override) {
    var txt = override || (state.example ? "Download sample PDF" : "Download PDF");
    setBtnLabel(dlBtn, txt);
    setBtnLabel(dlBtn2, txt);
  }
  function renderMiniThumb() {
    if (!sheetThumb) return;
    var s = C.byId[state.sheet];
    var cols = Math.min(s.cols, 4);
    var rows = Math.min(s.rows, 6);
    sheetThumb.className = "mini-thumb" + (s.circle ? " circle" : "");
    sheetThumb.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
    sheetThumb.style.gridTemplateRows = "repeat(" + rows + ", 1fr)";
    var html = "";
    for (var i = 0; i < cols * rows; i++) html += "<i></i>";
    sheetThumb.innerHTML = html;
  }
  function renderStartStrip() {
    if (!startStrip) return;
    var s = C.byId[state.sheet];
    var eff = effectiveStart();
    startSel.value = String(eff);
    if (s.per > 30) {
      startStrip.hidden = true;
      startSel.classList.remove("vh");
      return;
    }
    startStrip.hidden = false;
    startSel.classList.add("vh");
    var used = state.used[s.id] || [];
    var usedSet = {};
    used.forEach(function (u) { usedSet[u] = true; });
    startStrip.innerHTML = "";
    for (var i = 1; i <= s.per; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "start-cell";
      btn.textContent = String(i);
      btn.dataset.pos = String(i);
      btn.setAttribute("role", "radio");
      var isAct = i === eff;
      var isPeeled = !isAct && (usedSet[i] || i < eff);
      if (isAct) btn.classList.add("active");
      else if (isPeeled) btn.classList.add("peeled");
      btn.setAttribute("aria-checked", isAct ? "true" : "false");
      btn.setAttribute("aria-label", "Start at label " + i + (isPeeled ? " (used)" : ""));
      startStrip.appendChild(btn);
    }
  }
  function syncAlignSeg() {
    if (!alignSeg) return;
    $$("button[data-align]", alignSeg).forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.align === state.align ? "true" : "false");
    });
  }
  if (startStrip) {
    startStrip.addEventListener("click", function (e) {
      var b = e.target.closest(".start-cell");
      if (!b) return;
      state.demoEnded = true;
      state.start = Number(b.dataset.pos);
      startSel.value = String(state.start);
      state.page = 0;
      update();
    });
  }
  if (alignSeg) {
    alignSeg.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-align]");
      if (!b) return;
      state.align = b.dataset.align;
      alignSel.value = state.align;
      saveSettings();
      update();
    });
  }

  /* ---------- model ---------- */
  var model = null;
  function buildModel() {
    var s = C.byId[state.sheet];
    var items = state.example ? C.parseList(EXAMPLES[job] || EXAMPLES.address) : currentItems();
    var used = state.used[s.id] || [];
    var pages = C.place(s, items, effectiveStart(), used);
    var out = { sheet: s, items: items, pages: [], warnings: [], guides: [] };
    pages.forEach(function (pg, pi) {
      var cells = [];
      var slots = [];
      pg.forEach(function (cell, i) {
        var rect = C.slotRect(s, i, state.offset);
        var info = { i: i, n: i + 1, rect: rect, kind: "empty" };
        if (cell && cell.used) info.kind = "used";
        else if (cell && cell.skipped) info.kind = "skipped";
        else if (cell && cell.item != null) {
          info.kind = "item"; info.item = cell.item;
          var content = contentFor(items[cell.item]);
          info.content = content;
          info.layout = C.layoutLabel(s, rect, content, measure, state.size);
          if (!info.layout.fits) out.warnings.push({ item: cell.item, text: items[cell.item] });
        }
        slots.push(info);
      });
      out.pages.push(slots);
    });
    out.pagesPlaced = pages;
    return out;
  }

  /* ---------- render sheet ---------- */
  function pct(v, total) { return (v / total * 100) + "%"; }
  function renderSheet() {
    var s = model.sheet;
    var pg = model.pages[Math.min(state.page, model.pages.length - 1)] || [];
    sheetBox.innerHTML = "";
    if (exampleFlag && exampleFlag.parentNode !== sheetBox) sheetBox.appendChild(exampleFlag);
    sheetBox.style.aspectRatio = s.page_w + " / " + s.page_h;
    var warnSet = {};
    model.warnings.forEach(function (w) { warnSet[w.item] = true; });
    pg.forEach(function (sl) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "slot" + (s.circle ? " circle" : "") + (state.align === "center" || job === "round" || job === "badge" ? " center" : "");
      if (!s.circle && s.radius) b.style.borderRadius = (s.radius / s.w * 100) + "% / " + (s.radius / s.h * 100) + "%";
      b.style.left = pct(sl.rect.x, s.page_w);
      b.style.top = pct(sl.rect.y, s.page_h);
      b.style.width = pct(s.w, s.page_w);
      b.style.height = pct(s.h, s.page_h);
      b.dataset.n = String(sl.n);
      if (sl.kind === "item") {
        if (state.example) b.classList.add("example");
        if (warnSet[sl.item]) b.classList.add("over");
        if (sl.content.strip) b.classList.add("strip");
        var tx = document.createElement("span");
        tx.className = "tx";
        sl.layout.lines.forEach(function (ln) {
          var sp = document.createElement("span");
          sp.textContent = ln.text;
          sp.style.fontSize = (ln.size / s.page_w * 100) + "cqw";
          if (ln.weight === "s") sp.style.fontWeight = "600";
          if ((sl.content.align || state.align) === "right") sp.style.textAlign = "right";
          tx.appendChild(sp);
        });
        if (sl.content.icon) tx.style.paddingLeft = "16%";
        b.appendChild(tx);
        b.dataset.item = String(sl.item);
        var first = (sl.layout.lines[0] && sl.layout.lines[0].text) || "";
        b.setAttribute("aria-label", "Label " + sl.n + ", " + first + (state.example ? ", example" : ""));
      } else if (sl.kind === "used" || sl.kind === "skipped") {
        b.classList.add("bare");
        var bn = document.createElement("span"); bn.className = "bn"; bn.textContent = String(sl.n); bn.setAttribute("aria-hidden", "true");
        b.appendChild(bn);
        b.setAttribute("aria-label", "Label " + sl.n + ", " + (sl.kind === "used" ? "used" : "skipped"));
      } else {
        b.setAttribute("aria-label", "Label " + sl.n + ", empty");
      }
      sheetBox.appendChild(b);
    });
    if (exampleFlag) exampleFlag.hidden = !state.example;
    pageLabel.textContent = "Sheet " + (state.page + 1) + " of " + model.pages.length;
    prevBtn.disabled = state.page <= 0;
    nextBtn.disabled = state.page >= model.pages.length - 1;
  }

  function renderRows() {
    var items = state.example ? [] : currentItems();
    countEl.textContent = state.example ? "Example" : items.length + (items.length === 1 ? " label" : " labels");
    if (stickyCount) stickyCount.textContent = state.example ? "Example" : items.length + (items.length === 1 ? " label" : " labels");
    rowsEl.innerHTML = "";
    if (!items.length) { rowsWrap.hidden = true; return; }
    rowsWrap.hidden = false;
    var warnSet = {};
    model.warnings.forEach(function (w) { warnSet[w.item] = true; });
    items.forEach(function (t, i) {
      var li = document.createElement("li");
      li.id = "row-" + (i + 1);
      var n = document.createElement("span"); n.className = "num"; n.textContent = String(i + 1);
      var tx = document.createElement("span"); tx.className = "txt" + (warnSet[i] ? " bad" : ""); tx.textContent = t;
      var ed = document.createElement("button"); ed.type = "button"; ed.className = "icon-btn"; ed.setAttribute("aria-label", "Edit label " + (i + 1));
      ed.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      ed.addEventListener("click", function () { openEditorForItem(i, ed); });
      li.appendChild(n); li.appendChild(tx); li.appendChild(ed);
      rowsEl.appendChild(li);
    });
  }

  function renderWarnings() {
    warnBox.innerHTML = "";
    if (!model.warnings.length || state.example) { warnBox.hidden = true; return; }
    var seen = {};
    var ul = document.createElement("ul"); ul.className = "warn-list";
    model.warnings.forEach(function (w) {
      if (seen[w.item]) return; seen[w.item] = true;
      var li = document.createElement("li");
      var b = document.createElement("button"); b.type = "button";
      b.textContent = "Too long for this label: " + w.text.split("\n")[0];
      b.addEventListener("click", function () { var r = $("#row-" + (w.item + 1)); if (r) { rowsWrap.open = true; r.scrollIntoView({ block: "center" }); var btn = $("button", r); if (btn) btn.focus(); } });
      li.appendChild(b); ul.appendChild(li);
    });
    warnBox.appendChild(ul);
    warnBox.hidden = false;
  }

  function update() {
    if (state.page < 0) state.page = 0;
    model = buildModel();
    if (state.page >= model.pages.length) state.page = model.pages.length - 1;
    renderSheet();
    renderRows();
    renderWarnings();
    var blocked = !model.items.length;
    [dlBtn, dlBtn2, wordBtn, printBtn].forEach(function (b) { if (b) b.disabled = blocked; });
    if (!busy) setDownloadLabels();
    listEl.dataset.example = state.example ? "1" : "0";
    renderMiniThumb();
    renderStartStrip();
    syncAlignSeg();
    if (sheetHint) {
      sheetHint.textContent = isDemoPartUsed()
        ? "Labels 1–3 are already peeled on this example. Tap any label to mark it used."
        : "Tap a label to edit it or mark it as used. Blue liner spots are labels already used.";
    }
    fitCrop();
  }

  /* phone crop: show about top 4 rows */
  function fitCrop() {
    sheetBox.style.setProperty("--ar", (model.sheet.page_w / model.sheet.page_h).toFixed(4));
    if (!sheetFrame.classList.contains("crop")) return;
    var s = model.sheet;
    var rowsShown = Math.min(4, s.rows);
    var h = s.top + rowsShown * s.pitchY;
    var wpx = sheetBox.clientWidth;
    sheetFrame.style.maxHeight = Math.round(sheetFrame.getBoundingClientRect().top ? 0 : 0) + Math.round(wpx * h / s.page_w + 12) + "px";
  }

  /* ---------- persistence ---------- */
  function saveSettings() {
    if (state.fromShare) return; // a shared setup never replaces saved settings
    lsSet("stuckwell.settings", { sheet: state.sheet, size: state.size, align: state.align, offset: state.offset });
  }
  function saveListIfChosen() {
    if (state.saveList) lsSet("stuckwell.list", { text: state.text });
  }

  /* ---------- events: list ---------- */
  function setExample() {
    state.example = true;
    listEl.value = EXAMPLES[job] || EXAMPLES.address;
    listEl.dataset.example = "1";
  }
  if (!state.text) setExample(); else { listEl.value = state.text; state.example = false; }
  if (state.saveList) { saveChk.checked = true; deleteSaved.hidden = false; } else { deleteSaved.hidden = true; }

  listEl.addEventListener("focus", function () {
    if (state.example) { listEl.select(); }
  });
  listEl.addEventListener("input", function () {
    if (state.example && listEl.value === (EXAMPLES[job] || EXAMPLES.address)) return;
    state.example = false;
    state.demoEnded = true;
    state.text = listEl.value;
    state.overrides = {};
    if (csvState) { csvState = null; csvPanel.hidden = true; }
    if (C.looksTabular(state.text)) openCsv(state.text);
    state.page = 0;
    saveListIfChosen();
    update();
  });
  $("#paste-btn") && $("#paste-btn").addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) {
        if (t) { listEl.value = t; state.example = false; state.demoEnded = true; state.text = t; state.overrides = {}; if (C.looksTabular(t)) openCsv(t); update(); saveListIfChosen(); }
      }).catch(function () { listEl.focus(); showNotice("", "Paste into the list with Ctrl+V or a long press."); });
    } else { listEl.focus(); showNotice("", "Paste into the list with Ctrl+V or a long press."); }
  });
  var csvInput = $("#csv-file");
  $("#csv-btn").addEventListener("click", function () { csvInput.click(); });
  csvInput.addEventListener("change", function () {
    var f = csvInput.files && csvInput.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { openCsv(String(reader.result || "")); csvInput.value = ""; };
    reader.readAsText(f, "utf-8");
  });

  /* ---------- CSV ---------- */
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function looksLikeHeader(rows) {
    if (rows.length < 2) return false;
    var words = /^(name|names|full name|first name|last name|first|last|surname|address|address 1|address 2|address line 1|address line 2|street|city|town|state|province|zip|zip code|postcode|postal code|country|company|organisation|organization|email|phone|title|label|id)$/i;
    var first = rows[0].map(function (c) { return String(c == null ? "" : c).trim(); });
    if (first.some(function (c) { return words.test(c); })) return true;
    var laterHasDigit = rows.slice(1).some(function (r) { return r.some(function (c) { return /\d/.test(String(c)); }); });
    var firstHasDigit = first.some(function (c) { return /\d/.test(c); });
    var firstFilled = first.filter(Boolean).length;
    return laterHasDigit && !firstHasDigit && firstFilled >= 2;
  }
  function openCsv(text) {
    var go = window.Papa ? Promise.resolve() : loadScript("/papaparse.js");
    go.then(function () {
      var res = window.Papa.parse(C.cleanText(text).replace(/^\uFEFF/, "").trim(), { skipEmptyLines: "greedy" });
      var rows = res.data.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ""; }); });
      if (!rows.length) return;
      csvState = { rows: rows, header: false, cols: [] };
      var cols = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      var box = $("#csv-cols"); box.innerHTML = "";
      for (var c = 0; c < cols; c++) {
        var lab = document.createElement("label"); lab.className = "check";
        var inp = document.createElement("input"); inp.type = "checkbox"; inp.checked = true; inp.dataset.col = String(c);
        var sample = rows[0][c] != null ? String(rows[0][c]).slice(0, 24) : "";
        lab.appendChild(inp); lab.appendChild(document.createTextNode("Column " + (c + 1) + (sample ? " (" + sample + ")" : "")));
        box.appendChild(lab);
        inp.addEventListener("change", applyCsv);
      }
      csvPanel.hidden = false;
      $("#csv-header").checked = looksLikeHeader(rows);
      applyCsv();
    }).catch(function () { showNotice("err", "The CSV reader didn't load. Check your connection and try again."); });
  }
  function applyCsv() {
    if (!csvState) return;
    var chosen = $$("#csv-cols input:checked").map(function (i) { return Number(i.dataset.col); });
    var rows = csvState.rows.slice($("#csv-header").checked ? 1 : 0);
    csvState.labels = rows.map(function (r) {
      return chosen.map(function (c) { return r[c] == null ? "" : String(r[c]).trim(); }).filter(Boolean).join("\n");
    }).filter(function (t) { return t !== ""; });
    var first = csvState.labels[0] || "";
    $("#csv-preview").textContent = first || "No labels yet";
    state.example = false;
    state.demoEnded = true;
    state.overrides = {};
    state.text = csvState.labels.join("\n\n");
    listEl.value = state.text;
    update();
    saveListIfChosen();
  }
  $("#csv-header").addEventListener("change", applyCsv);
  $("#csv-done").addEventListener("click", function () { csvPanel.hidden = true; });

  /* ---------- selects ---------- */
  sheetSel.addEventListener("change", function () {
    state.demoEnded = true;
    state.sheet = sheetSel.value;
    state.page = 0;
    fillStartOptions();
    saveSettings();
    track("sheet selected");
    update();
  });
  startSel.addEventListener("change", function () { state.demoEnded = true; state.start = Number(startSel.value); state.page = 0; update(); });
  sizeSel.addEventListener("change", function () { state.size = sizeSel.value; saveSettings(); update(); });
  alignSel.addEventListener("change", function () { state.align = alignSel.value; saveSettings(); update(); });
  prevBtn.addEventListener("click", function () { state.page--; closeEditor(); update(); });
  nextBtn.addEventListener("click", function () { state.page++; closeEditor(); update(); });

  /* ---------- label editing ---------- */
  var editTarget = null;
  function openEditorForItem(idx, anchor) {
    editTarget = { item: idx };
    editorText.value = currentItems()[idx] || "";
    $("#editor-title").textContent = "Label text, row " + (idx + 1);
    var usedBtn = $("#editor-used");
    usedBtn.hidden = anchor && anchor.classList && !anchor.classList.contains("slot");
    editor.hidden = false;
    positionEditor(anchor);
    editorText.focus();
  }
  function positionEditor(anchor) {
    var fr = sheetFrame.getBoundingClientRect();
    var a = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : fr;
    var left = Math.max(0, Math.min(a.left - fr.left, fr.width - 240));
    var top = a.bottom - fr.top + 4;
    editor.style.left = left + "px";
    editor.style.top = top + "px";
    editor.style.width = Math.min(300, fr.width) + "px";
  }
  function closeEditor() { editor.hidden = true; editTarget = null; }
  sheetBox.addEventListener("click", function (e) {
    var b = e.target.closest(".slot");
    if (!b) return;
    if (sheetFrame.classList.contains("crop")) { sheetFrame.classList.remove("crop"); sheetFrame.style.maxHeight = ""; $("#crop-btn").hidden = false; return; }
    var n = Number(b.dataset.n);
    if (b.dataset.item != null && !state.example) { openEditorForItem(Number(b.dataset.item), b); editTarget.n = n; }
    else if (b.classList.contains("bare")) {
      // restore a used label
      var s = C.byId[state.sheet];
      var used = state.used[s.id] || [];
      if (used.indexOf(n) >= 0) {
        state.used[s.id] = used.filter(function (x) { return x !== n; });
        lsSet("stuckwell.used", state.used);
        if (state.start === n + 1 || state.start > n) { state.start = n; startSel.value = String(n); }
        update();
        showNotice("ok", "Label " + n + " is free again.");
      } else if (isDemoPartUsed()) {
        state.demoEnded = true; state.start = n; startSel.value = String(n); update();
      } else if (state.start > 1 && n < state.start) {
        state.start = n; startSel.value = String(n); update();
      }
    } else if (state.example) {
      if (isDemoPartUsed()) { state.demoEnded = true; update(); }
      showNotice("", "This is example text. Paste your own list to edit labels.");
    }
  });
  $("#editor-save").addEventListener("click", function () {
    if (!editTarget) return;
    state.overrides[editTarget.item] = C.cleanText(editorText.value).trim();
    closeEditor(); update();
  });
  $("#editor-cancel").addEventListener("click", closeEditor);
  $("#editor-repeat").addEventListener("click", function () {
    if (!editTarget) return;
    var items = currentItems();
    var t = C.cleanText(editorText.value).trim();
    items[editTarget.item] = t;
    items.splice(editTarget.item + 1, 0, t);
    commitItems(items);
    closeEditor(); update();
  });
  $("#editor-used").addEventListener("click", function () {
    if (!editTarget || !editTarget.n) { closeEditor(); return; }
    var s = C.byId[state.sheet];
    var used = state.used[s.id] || [];
    if (used.indexOf(editTarget.n) < 0) used.push(editTarget.n);
    state.used[s.id] = used;
    lsSet("stuckwell.used", state.used);
    var n = editTarget.n;
    closeEditor(); update();
    var slot = $('.slot[data-n="' + n + '"]', sheetBox); if (slot) slot.classList.add("peel");
    showNotice("ok", "Label " + n + " marked as used. Your list moved on to the next free label.", { label: "Undo", fn: function () {
      state.used[s.id] = (state.used[s.id] || []).filter(function (x) { return x !== n; }); lsSet("stuckwell.used", state.used); update(); notice.hidden = true;
    } });
  });
  function commitItems(items) {
    state.text = items.join("\n\n");
    state.overrides = {};
    csvState = null;
    listEl.value = state.text;
    saveListIfChosen();
  }
  $("#fill-btn").addEventListener("click", function () {
    var items = state.example ? [] : currentItems();
    if (!items.length) { showNotice("", "Type or paste the label you want repeated first."); listEl.focus(); return; }
    var s = C.byId[state.sheet];
    var one = items[0];
    var used = state.used[s.id] || [];
    var free = s.per - (state.start - 1) - used.filter(function (u) { return u >= state.start; }).length;
    var out = [];
    for (var i = 0; i < Math.max(1, free); i++) out.push(one);
    state.example = false;
    commitItems(out);
    update();
    showNotice("ok", "Filled the sheet with the first label (" + out.length + " copies).");
  });
  var cropBtn = $("#crop-btn");
  cropBtn.addEventListener("click", function () { sheetFrame.classList.add("crop"); cropBtn.hidden = true; fitCrop(); });

  /* hover zoom on desktop */
  sheetBox.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse" || !zoom) return;
    var b = e.target.closest(".slot");
    if (!b || b.dataset.item == null) return;
    var tx = $(".tx", b);
    zoom.textContent = tx ? tx.textContent.replace(/\n+/g, "\n") : "";
    zoom.hidden = false;
  });
  sheetBox.addEventListener("pointermove", function (e) {
    if (!zoom || zoom.hidden) return;
    var fr = sheetFrame.getBoundingClientRect();
    zoom.style.left = Math.min(fr.width - 120, e.clientX - fr.left + 14) + "px";
    zoom.style.top = (e.clientY - fr.top + 14) + "px";
  });
  sheetBox.addEventListener("pointerout", function () { if (zoom) zoom.hidden = true; });

  /* ---------- saved lists ---------- */
  saveChk.addEventListener("change", function () {
    state.saveList = saveChk.checked;
    if (state.saveList) { if (!state.example) lsSet("stuckwell.list", { text: state.text }); deleteSaved.hidden = false; showNotice("ok", "This list will be saved on this device only."); }
    else { lsDel("stuckwell.list"); deleteSaved.hidden = true; showNotice("", "This list won't be saved. Any saved copy was removed."); }
  });
  deleteSaved.addEventListener("click", function () {
    lsDel("stuckwell.list"); state.saveList = false; saveChk.checked = false; deleteSaved.hidden = true;
    showNotice("", "Saved list deleted from this device.");
  });

  /* ---------- share ---------- */
  $("#share-btn").addEventListener("click", function () {
    var q = new URLSearchParams();
    q.set("sheet", state.sheet); q.set("size", state.size); q.set("align", state.align);
    var url = location.origin + location.pathname + "?" + q.toString();
    var done = function () { showNotice("ok", "Setup link copied. It holds the sheet, text size and alignment, never your list."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done).catch(function () { prompt("Copy this link", url); });
    else prompt("Copy this link", url);
  });

  /* ---------- reset ---------- */
  $("#reset-btn") && $("#reset-btn").addEventListener("click", function () {
    lsDel("stuckwell.settings");
    state.fromShare = false;
    state.sheet = defaultSheet(); state.size = "fit"; state.align = job === "round" || job === "badge" ? "center" : "left"; state.start = 1;
    state.offset = { x: 0, y: 0 };
    sheetSel.value = state.sheet; sizeSel.value = state.size; alignSel.value = state.align;
    fillStartOptions();
    history.replaceState(null, "", location.pathname);
    update();
    showNotice("", "Settings reset to the defaults.");
  });

  /* ---------- engine loading ---------- */
  var enginePromise = null;
  function engine() {
    if (!enginePromise) enginePromise = loadScript("/engine.js").then(function () { return window.StuckwellEngine; });
    return enginePromise;
  }
  function download(bytes, name, type) {
    var blob = new Blob([bytes], { type: type });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function pdfModel(guides) {
    var s = model.sheet;
    return {
      pageW: s.page_w, pageH: s.page_h, title: "Stuckwell labels, " + s.short, guides: !!guides,
      pages: model.pages.map(function (pg) {
        return {
          items: pg.filter(function (sl) { return sl.kind === "item"; }).map(function (sl) { return { rect: sl.rect, layout: sl.layout, content: sl.content }; }),
          guides: pg.map(function (sl) { return { x: sl.rect.x, y: sl.rect.y, w: s.w, h: s.h, circle: !!s.circle }; })
        };
      })
    };
  }

  function checkMissing(E) {
    return E.charset().then(function (set) {
      var all = model.items.join("\n");
      return E.missingGlyphs(all, set);
    });
  }

  var busy = false;
  function doDownload() {
    if (busy) return;
    if (!model.items.length) { showNotice("warn", "Paste your list first so there is something to print."); return; }
    busy = true;
    var wasSample = !!state.example;
    var wasDemo = isDemoPartUsed();
    setDownloadLabels("Preparing PDF…");
    engine().then(function (E) {
      return checkMissing(E).then(function (missing) {
        if (missing.length) {
          showNotice("err", "Can't print " + missing.map(function (c) { return "“" + c + "”"; }).join(", ") + " with this font. Replace " + (missing.length > 1 ? "these characters" : "this character") + " and download again.");
          return null;
        }
        return E.buildPdf(pdfModel(false));
      });
    }).then(function (bytes) {
      if (!bytes) return;
      var s = model.sheet;
      var fname = wasSample ? "stuckwell-sample-labels.pdf" : "stuckwell-" + s.id.toLowerCase() + "-labels.pdf";
      download(bytes, fname, "application/pdf");
      track(wasSample ? "Sample PDF downloaded" : "PDF downloaded");
      lsSet("stuckwell.downloaded", true); enableOffline();
      if (wasSample) {
        showNotice("ok", wasDemo ? "Sample PDF downloaded with labels 1–3 left blank. Paste your own list to print yours." : "Sample PDF downloaded. Paste your own list to print yours.");
      } else {
        state.lastPrinted = { sheet: s.id, start: state.start, positions: C.printedPositions(s, model.pagesPlaced), pages: model.pages.length };
        showAfter();
      }
    }).catch(function () { showNotice("err", "The PDF couldn't be made. Reload the page and try again."); })
      .then(function () { busy = false; setDownloadLabels(); });
  }
  [dlBtn, dlBtn2].forEach(function (b) { if (b) b.addEventListener("click", doDownload); });

  function showAfter() {
    if (!afterBox) return;
    var lp = state.lastPrinted;
    afterBox.hidden = false;
    $("#after-text").textContent = "PDF downloaded (" + lp.pages + (lp.pages === 1 ? " page" : " pages") + "). Print at 100% or Actual size. Did it print?";
    $("#printed-yes").hidden = false; $("#printed-no").hidden = false;
    $("#after-next").hidden = true;
  }
  if (afterBox) {
    $("#printed-yes").addEventListener("click", function () {
      var lp = state.lastPrinted; if (!lp) return;
      var s = C.byId[lp.sheet];
      var before = (state.used[s.id] || []).slice();
      var used = before.slice();
      // labels before the chosen start were already used on this sheet
      var startAt = Math.max(1, Math.min(s.per, lp.start || 1));
      for (var pre = 1; pre < startAt; pre++) if (used.indexOf(pre) < 0) used.push(pre);
      lp.positions.forEach(function (p) { if (used.indexOf(p) < 0) used.push(p); });
      used.sort(function (a, b) { return a - b; });
      // if everything on the sheet is used, the next sheet is fresh
      if (used.length >= s.per) used = [];
      state.used[s.id] = used;
      lsSet("stuckwell.used", state.used);
      var next = C.firstFree(s, used);
      state.start = next; startSel.value = String(next);
      update();
      var left = s.per - used.length;
      $("#after-text").textContent = used.length ? "Saved. You have " + left + " left on this sheet, so next time starts at label " + next + "." : "Saved. That sheet is finished, so the next one starts at label 1.";
      $("#printed-yes").hidden = true; $("#printed-no").hidden = true;
      $("#after-next").hidden = false;
      $("#undo-printed").onclick = function () {
        state.used[s.id] = before; lsSet("stuckwell.used", state.used);
        state.start = C.firstFree(s, before); startSel.value = String(state.start);
        update(); $("#after-text").textContent = "Undone. The sheet is back to how it was.";
      };
    });
    $("#printed-no").addEventListener("click", function () { $("#after-text").textContent = "No problem. Nothing was marked as used."; $("#printed-yes").hidden = true; $("#printed-no").hidden = true; $("#after-next").hidden = false; });
  }

  /* Word */
  function docxPages() {
    return model.pages.map(function (pg) {
      return pg.map(function (sl) {
        if (sl.kind !== "item") return null;
        var size = sl.layout.size;
        return { lines: sl.content.lines.filter(function (l) { return l.text; }).map(function (l) { return { text: l.text, weight: l.weight, scale: l.scale }; }), size: size, align: sl.content.align || state.align };
      });
    });
  }
  function doWord(blank) {
    engine().then(function (E) {
      var s = model.sheet;
      var pages = blank ? [new Array(s.per).fill(null)] : docxPages();
      return E.buildDocx({ sheet: s, pageW: s.page_w, pageH: s.page_h, pages: pages, guides: !!blank, title: "Stuckwell labels" });
    }).then(function (bytes) {
      var s = model.sheet;
      var wname = blank ? "stuckwell-" + s.id.toLowerCase() + "-blank-template.docx" : (state.example ? "stuckwell-sample-labels.docx" : "stuckwell-" + s.id.toLowerCase() + "-labels.docx");
      download(bytes, wname, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      track("Word downloaded");
      showNotice("ok", "Word file downloaded for " + s.short + ".");
    }).catch(function () { showNotice("err", "The Word file couldn't be made. Reload the page and try again."); });
  }
  if (wordBtn) wordBtn.addEventListener("click", function () { doWord(false); });
  $$("[data-blank-docx]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-blank-docx");
      var prev = state.sheet;
      if (C.byId[id]) state.sheet = id;
      model = buildModel();
      doWord(true);
      state.sheet = prev; model = buildModel();
    });
  });

  /* Alignment test */
  function alignmentModel() {
    var s = C.byId[state.sheet];
    var slots = [];
    for (var i = 0; i < s.per; i++) { var r = C.slotRect(s, i, null); slots.push({ x: r.x, y: r.y, w: s.w, h: s.h, circle: !!s.circle, n: i + 1 }); }
    return { pageW: s.page_w, pageH: s.page_h, slots: slots, sheet: s };
  }
  if (alignBtn) alignBtn.addEventListener("click", function () {
    engine().then(function (E) { return E.buildAlignmentPdf(alignmentModel()); }).then(function (bytes) {
      download(bytes, "stuckwell-alignment-test-" + state.sheet.toLowerCase() + ".pdf", "application/pdf");
      track("alignment test");
      showNotice("", "Alignment test downloaded. Print it on plain paper at 100%, then hold it against a label sheet at a window.");
    }).catch(function () { showNotice("err", "The alignment test couldn't be made. Reload and try again."); });
  });

  /* alignment offset inputs */
  var offX = $("#off-x"), offY = $("#off-y");
  function syncOffsets() { if (offX) offX.value = String(-state.offset.x || 0); if (offY) offY.value = String(-state.offset.y || 0); }
  function clamp5(v) { v = Number(v) || 0; return Math.max(-5, Math.min(5, v)); }
  function applyMoved() {
    // visitor enters how far it moved right and down; save the opposite offset
    state.offset = { x: -clamp5(offX.value), y: -clamp5(offY.value) };
    saveSettings(); update();
    $("#off-status").textContent = "Printer fix applied: text moves " + describe(state.offset) + ".";
  }
  function describe(o) {
    var parts = [];
    if (o.x) parts.push(Math.abs(o.x) + " mm " + (o.x < 0 ? "left" : "right"));
    if (o.y) parts.push(Math.abs(o.y) + " mm " + (o.y < 0 ? "up" : "down"));
    return parts.length ? parts.join(" and ") : "nowhere (no fix)";
  }
  if (offX) { offX.addEventListener("change", applyMoved); offY.addEventListener("change", applyMoved); syncOffsets(); }
  var fixName = $("#fix-name");
  $("#fix-save") && $("#fix-save").addEventListener("click", function () {
    var n = (fixName.value || "").trim().slice(0, 40);
    if (!n) { fixName.focus(); return; }
    fixes[n] = { x: state.offset.x, y: state.offset.y };
    lsSet("stuckwell.fixes", fixes); lsSet("stuckwell.activeFix", n);
    renderFixes();
    showNotice("ok", "Saved printer fix “" + n + "”.");
  });
  function renderFixes() {
    var sel = $("#fix-pick"); if (!sel) return;
    sel.innerHTML = "";
    var o0 = document.createElement("option"); o0.value = ""; o0.textContent = "No saved fix"; sel.appendChild(o0);
    Object.keys(fixes).forEach(function (n) { var o = document.createElement("option"); o.value = n; o.textContent = n; sel.appendChild(o); });
    sel.value = activeFix && fixes[activeFix] ? activeFix : "";
  }
  $("#fix-pick") && $("#fix-pick").addEventListener("change", function () {
    activeFix = this.value;
    if (activeFix && fixes[activeFix]) { state.offset = { x: fixes[activeFix].x, y: fixes[activeFix].y }; lsSet("stuckwell.activeFix", activeFix); }
    else { state.offset = { x: 0, y: 0 }; lsDel("stuckwell.activeFix"); }
    syncOffsets(); saveSettings(); update();
  });
  renderFixes();

  /* ---------- browser print ---------- */
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function buildPrintRoot() {
    var root = $("#print-root");
    var s = model.sheet;
    root.innerHTML = model.pages.map(function (pg) {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s.page_w + " " + s.page_h + '">';
      pg.forEach(function (sl) {
        if (sl.kind !== "item") return;
        if (sl.content.strip) svg += '<rect x="' + (sl.rect.x + 3) + '" y="' + (sl.rect.y + 1.6) + '" width="' + (s.w - 6) + '" height="2.6" fill="#5B2A9D"/>';
        sl.layout.lines.forEach(function (ln) {
          svg += '<text x="' + ln.x.toFixed(3) + '" y="' + ln.baseline.toFixed(3) + '" font-family="IBM Plex Sans, sans-serif" font-size="' + ln.size.toFixed(3) + '"' + (ln.weight === "s" ? ' font-weight="600"' : "") + ' fill="#14222B" xml:space="preserve">' + esc(ln.text) + "</text>";
        });
      });
      svg += "</svg>";
      return '<div class="print-sheet" data-page="' + s.paper + '">' + svg + "</div>";
    }).join("");
  }
  $("#print-btn") && $("#print-btn").addEventListener("click", function () {
    if (!model.items.length) { showNotice("warn", "Paste your list first so there is something to print."); return; }
    buildPrintRoot();
    document.body.classList.add("printing");
    window.print();
  });
  window.addEventListener("afterprint", function () { document.body.classList.remove("printing"); });
  window.addEventListener("beforeprint", function () { if (document.body.classList.contains("has-tool") && !$("#print-root").innerHTML) { buildPrintRoot(); document.body.classList.add("printing"); } });

  /* ---------- keyboard: escape closes editor ---------- */
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !editor.hidden) closeEditor(); });

  /* ---------- phone keyboard hides sticky bar ---------- */
  if (window.visualViewport) {
    var baseH = window.visualViewport.height;
    window.visualViewport.addEventListener("resize", function () {
      var h = window.visualViewport.height;
      body.classList.toggle("kbd", h < baseH - 140);
    });
  }

  /* phone: crop sheet initially */
  
  window.addEventListener("resize", fitCrop);

  /* size finder */
  var finder = $("#finder");
  if (finder) {
    finder.addEventListener("submit", function (e) {
      e.preventDefault();
      var unit = $("#f-unit").value;
      var w = parseFloat($("#f-w").value), h = parseFloat($("#f-h").value), n = parseInt($("#f-n").value, 10);
      var out = $("#finder-result");
      if (!(w > 0 && h > 0)) { out.textContent = "Enter the label width and height."; return; }
      var toMm = unit === "in" ? 25.4 : 1;
      var wm = w * toMm, hm = h * toMm;
      var scored = C.SHEETS.map(function (s) {
        var sw = s.w / PT_MM, sh = s.h / PT_MM;
        if (s.circle) sh = sw;
        var d = Math.abs(sw - wm) + Math.abs(sh - hm) + (n > 0 ? Math.abs(s.per - n) * 1.5 : 0);
        // allow swapped orientation
        var d2 = Math.abs(sw - hm) + Math.abs(sh - wm) + (n > 0 ? Math.abs(s.per - n) * 1.5 : 0);
        return { s: s, d: Math.min(d, d2), sw: sw, sh: sh };
      }).sort(function (a, b) { return a.d - b.d; });
      var best = scored[0];
      out.innerHTML = "";
      var p = document.createElement("p");
      p.textContent = "Closest match: " + best.s.name + " (compatible with Avery® " + best.s.code + "), " + best.sw.toFixed(1) + " × " + best.sh.toFixed(1) + " mm, " + best.s.per + " per sheet. " + (best.d < 2 ? "That matches your measurements." : "None of the checked sheets matches exactly, so compare a printed alignment test before using a part sheet.");
      out.appendChild(p);
      var a = document.createElement("a"); a.className = "btn"; a.href = best.s.page; a.textContent = "Open " + best.s.short;
      out.appendChild(a);
      var ul = document.createElement("ul");
      scored.slice(1, 4).forEach(function (x) { var li = document.createElement("li"); var la = document.createElement("a"); la.href = x.s.page; la.textContent = x.s.name + ", " + x.sw.toFixed(1) + " × " + x.sh.toFixed(1) + " mm"; li.appendChild(la); ul.appendChild(li); });
      out.appendChild(ul);
    });
  }

  /* ---------- start ---------- */
  /* full sheet visible on mobile by default */
  sheetSel.value = state.sheet;
  sizeSel.value = state.size;
  alignSel.value = state.align;
  // used labels: start at first free if nothing chosen
  var usedNow = state.used[state.sheet] || [];
  if (!share.vals.start && usedNow.length) state.start = C.firstFree(C.byId[state.sheet], usedNow);
  fillStartOptions();
  update();

  if (share.any) {
    if (share.bad) showNotice("warn", "Part of that shared link couldn't be read, so those settings were left as they were.");
    else showNotice("", "Opened a shared setup: " + C.byId[state.sheet].short + ". Your saved settings weren't changed.");
  } else if (hadSaved) {
    showNotice("", "Restored your last sheet and settings.", { label: "Reset", fn: function () { $("#reset-btn").click(); } });
  }
  if (state.saveList && savedList && !(share.any && share.bad)) showNotice("", "Restored the list saved on this device.", { label: "Reset", fn: function () { lsDel("stuckwell.list"); state.saveList = false; saveChk.checked = false; setExample(); update(); notice.hidden = true; } });
  if (usedNow.length && !share.vals.start) showNotice("", "You have " + (C.byId[state.sheet].per - usedNow.length) + " left on this sheet. Starting at label " + state.start + ".", { label: "Start a fresh sheet", fn: function () { state.used[state.sheet] = []; lsSet("stuckwell.used", state.used); state.start = 1; fillStartOptions(); update(); notice.hidden = true; } });

  if (lsGet("stuckwell.downloaded")) enableOffline();

  /* expose for tests */
  window.StuckwellTest = { state: state, model: function () { return model; }, pdfModel: pdfModel, alignmentModel: alignmentModel, buildPrintRoot: buildPrintRoot };
})();
