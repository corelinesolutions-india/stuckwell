/* Stuckwell core: sheet geometry, list parsing, layout. Shared by preview, PDF, print and Word. */
(function () {
  "use strict";
  var PT_MM = 72 / 25.4;
  var LETTER = { w: 612, h: 792 };
  var A4 = { w: 595.2756, h: 841.8898 };

  /* Geometry in PDF points, measured from the manufacturer's blank templates (see /how-we-check-sizes). */
  var SHEETS = [
    { id: "5160", code: "5160", paper: "letter", cols: 3, rows: 10, w: 189.36, h: 72, left: 13.5, top: 36, pitchX: 198, pitchY: 72, radius: 7.2, size: "2\u215D \u00D7 1 in", metric: "66.7 \u00D7 25.4 mm", name: "30 per sheet, 2\u215D \u00D7 1 in", short: "30 per sheet", page: "/30-labels-per-sheet" },
    { id: "5161", code: "5161", paper: "letter", cols: 2, rows: 10, w: 288, h: 72, left: 12.0, top: 36, pitchX: 301.55, pitchY: 72, radius: 7.2, size: "4 \u00D7 1 in", metric: "101.6 \u00D7 25.4 mm", name: "20 per sheet, 4 \u00D7 1 in", short: "20 per sheet", page: "/20-labels-per-sheet" },
    { id: "5163", code: "5163", paper: "letter", cols: 2, rows: 5, w: 288, h: 144, left: 11.2, top: 36, pitchX: 301.55, pitchY: 144, radius: 14.4, size: "4 \u00D7 2 in", metric: "101.6 \u00D7 50.8 mm", name: "10 per sheet, 4 \u00D7 2 in", short: "10 per sheet", page: "/10-labels-per-sheet" },
    { id: "5164", code: "5164", paper: "letter", cols: 2, rows: 3, w: 288, h: 240, left: 11.2, top: 36.05, pitchX: 301.55, pitchY: 239.975, radius: 13.68, size: "4 \u00D7 3\u2153 in", metric: "101.6 \u00D7 84.7 mm", name: "6 per sheet, 4 \u00D7 3\u2153 in", short: "6 per sheet", page: "/6-labels-per-sheet" },
    { id: "5167", code: "5167", paper: "letter", cols: 4, rows: 20, w: 126, h: 36, left: 21.6, top: 36, pitchX: 147.6, pitchY: 36, radius: 3.6, size: "1\u00BE \u00D7 \u00BD in", metric: "44.5 \u00D7 12.7 mm", name: "80 per sheet, 1\u00BE \u00D7 \u00BD in", short: "80 per sheet", page: "/80-labels-per-sheet" },
    { id: "5366", code: "5366", paper: "letter", cols: 2, rows: 15, w: 247.536, h: 47.952, left: 38.2, top: 36.0, pitchX: 288, pitchY: 47.95, radius: 7.2, size: "3\u2157 \u00D7 \u2154 in", metric: "87.3 \u00D7 16.9 mm", name: "File folder, 30 per sheet, 3\u2157 \u00D7 \u2154 in", short: "File folder, 30 per sheet", page: "/file-folder-labels" },
    { id: "5395", code: "5395", paper: "letter", cols: 2, rows: 4, w: 243, h: 167.976, left: 49.5, top: 40.5, pitchX: 270, pitchY: 181.474, radius: 0, size: "3\u215C \u00D7 2\u2153 in", metric: "85.7 \u00D7 59.3 mm", name: "Name badges, 8 per sheet, 3\u215C \u00D7 2\u2153 in", short: "Name badges, 8 per sheet", page: "/name-badges" },
    { id: "22807", code: "22807", paper: "letter", cols: 3, rows: 4, w: 144, h: 144, left: 45, top: 45, pitchX: 189, pitchY: 185.9502, radius: 72, circle: true, size: "2 in round", metric: "50.8 mm round", name: "Round, 12 per sheet, 2 in", short: "Round, 12 per sheet", page: "/round-labels" },
    { id: "L7159", code: "L7159", paper: "a4", cols: 3, rows: 8, w: 180, h: 96, left: 20.4, top: 37.1, pitchX: 187.2, pitchY: 95.983, radius: 8.507, size: "63.5 \u00D7 33.9 mm", metric: "63.5 \u00D7 33.9 mm", name: "24 per sheet A4, 63.5 \u00D7 33.9 mm", short: "24 per sheet A4", page: "/24-labels-per-sheet-a4" },
    { id: "L7160", code: "L7160", paper: "a4", cols: 3, rows: 7, w: 180, h: 108, left: 20.4, top: 43.05, pitchX: 187.2, pitchY: 108, radius: 8.505, size: "63.5 \u00D7 38.1 mm", metric: "63.5 \u00D7 38.1 mm", name: "21 per sheet A4, 63.5 \u00D7 38.1 mm", short: "21 per sheet A4", page: "/21-labels-per-sheet-a4" },
    { id: "L7162", code: "L7162", paper: "a4", cols: 2, rows: 8, w: 280.8, h: 96, left: 13.25, top: 37.0, pitchX: 288, pitchY: 96.007, radius: 8.503, size: "99.1 \u00D7 33.9 mm", metric: "99.1 \u00D7 33.9 mm", name: "16 per sheet A4, 99.1 \u00D7 33.9 mm", short: "16 per sheet A4", page: "/16-labels-per-sheet-a4" },
    { id: "L7163", code: "L7163", paper: "a4", cols: 2, rows: 7, w: 280.8, h: 108, left: 13.25, top: 43.05, pitchX: 288, pitchY: 108, radius: 8.505, size: "99.1 \u00D7 38.1 mm", metric: "99.1 \u00D7 38.1 mm", name: "14 per sheet A4, 99.1 \u00D7 38.1 mm", short: "14 per sheet A4", page: "/14-labels-per-sheet-a4" },
    { id: "L7165", code: "L7165", paper: "a4", cols: 2, rows: 4, w: 280.8, h: 191.99055, left: 13.2378, top: 36.86819, pitchX: 288, pitchY: 191.99055, radius: 8.501, size: "99.1 \u00D7 67.7 mm", metric: "99.1 \u00D7 67.7 mm", name: "8 per sheet A4, 99.1 \u00D7 67.7 mm", short: "8 per sheet A4", page: "/8-labels-per-sheet-a4" },
    { id: "L7651", code: "L7651", paper: "a4", cols: 5, rows: 13, w: 108, h: 60, left: 13.25, top: 31.0, pitchX: 115.2, pitchY: 60.008, radius: 8.503, size: "38.1 \u00D7 21.2 mm", metric: "38.1 \u00D7 21.2 mm", name: "65 per sheet A4, 38.1 \u00D7 21.2 mm", short: "65 per sheet A4", page: "/65-labels-per-sheet-a4" }
  ];
  var byId = {};
  SHEETS.forEach(function (s) { byId[s.id] = s; s.per = s.cols * s.rows; s.page_w = s.paper === "a4" ? A4.w : LETTER.w; s.page_h = s.paper === "a4" ? A4.h : LETTER.h; });

  function paperOf(s) { return { w: s.page_w, h: s.page_h }; }

  /* Position of label index (0-based, row-major) on a page, in points from the top-left of the page. */
  function slotRect(s, i, off) {
    var col = i % s.cols, row = Math.floor(i / s.cols);
    var dx = off ? (off.x || 0) * PT_MM : 0;
    var dy = off ? (off.y || 0) * PT_MM : 0;
    return { x: s.left + col * s.pitchX + dx, y: s.top + row * s.pitchY + dy, w: s.w, h: s.h, col: col, row: row };
  }

  /* ---------- text ---------- */
  function cleanText(t) {
    return String(t == null ? "" : t).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\t/g, " ");
  }

  /* Plain pasted text: blank line separates labels; if there is no blank line, each line is a label. */
  function parseList(text) {
    text = cleanText(text);
    var lines = text.split("\n");
    var hasBlank = false, seenContent = false, prevBlank = false;
    for (var i = 0; i < lines.length; i++) {
      var blank = lines[i].trim() === "";
      if (blank && seenContent) prevBlank = true;
      if (!blank && prevBlank) { hasBlank = true; break; }
      if (!blank) seenContent = true;
    }
    var out = [];
    if (hasBlank) {
      var cur = [];
      lines.forEach(function (l) {
        if (l.trim() === "") { if (cur.length) { out.push(cur.join("\n")); cur = []; } }
        else cur.push(l.replace(/\s+$/, "").replace(/^\s+/, ""));
      });
      if (cur.length) out.push(cur.join("\n"));
    } else {
      lines.forEach(function (l) { if (l.trim() !== "") out.push(l.trim()); });
    }
    return out;
  }

  function looksTabular(text) {
    text = cleanText(text);
    var lines = text.split("\n").filter(function (l) { return l.trim() !== ""; });
    if (!lines.length) return false;
    var tabs = lines.filter(function (l) { return l.indexOf("\t") >= 0; }).length;
    if (tabs >= 1 && tabs >= lines.length * 0.5) return true;
    return false;
  }

  /* ---------- placement ---------- */
  /* items: array of label contents. used: array of 1-based positions on sheet 1 that are already used.
     Returns pages: each page is an array of length per, entries null (empty), {used:true} or {item:index}. */
  function place(s, items, startAt, used) {
    var per = s.per;
    var usedSet = {};
    (used || []).forEach(function (n) { usedSet[n] = true; });
    var pages = [];
    var page = new Array(per).fill(null);
    var pos = Math.max(1, Math.min(per, startAt || 1)) - 1;
    var pageIndex = 0;
    for (var u = 1; u < (startAt || 1) && u <= per; u++) page[u - 1] = { skipped: true };
    Object.keys(usedSet).forEach(function (n) { var k = Number(n) - 1; if (k >= 0 && k < per && !page[k]) page[k] = { used: true }; if (k >= 0 && k < per && page[k] && page[k].skipped) page[k] = { used: true }; });
    var idx = 0;
    var guard = 0;
    while (idx < items.length && guard < 100000) {
      guard++;
      if (pos >= per) { pages.push(page); page = new Array(per).fill(null); pos = 0; pageIndex++; }
      var occupied = pageIndex === 0 && page[pos] && (page[pos].used);
      if (occupied) { pos++; continue; }
      page[pos] = { item: idx };
      idx++; pos++;
    }
    pages.push(page);
    return pages;
  }

  /* Which positions on sheet 1 a placement used (for "Did it print?"). */
  function printedPositions(s, pages) {
    var out = [];
    if (!pages.length) return out;
    pages[0].forEach(function (c, i) { if (c && c.item != null) out.push(i + 1); });
    return out;
  }

  function firstFree(s, used) {
    var set = {};
    (used || []).forEach(function (n) { set[n] = true; });
    for (var i = 1; i <= s.per; i++) if (!set[i]) return i;
    return 1;
  }

  /* ---------- fitting ---------- */
  var LINE = 1.18;
  function padFor(s) {
    if (s.circle) return 0;
    var p = Math.max(4.5, Math.min(9, s.h * 0.09));
    return p;
  }
  /* content: {lines:[{text, weight:'r'|'s', scale:number}], align:'left'|'center', strip:bool, icon:string} */
  function fitLabel(s, content, measure, sizePref) {
    var lines = content.lines.filter(function (l) { return l.text !== ""; });
    var pad = padFor(s);
    var boxW, boxH;
    if (s.circle) { boxW = s.w * 0.72; boxH = s.h * 0.72; }
    else { boxW = s.w - 2 * pad; boxH = s.h - 2 * pad - (content.strip ? 5 : 0); }
    if (content.icon) boxW -= Math.min(s.h * 0.5, 22);
    var maxSize = Math.min(content.maxSize || 12, Math.max(7, s.h * 0.34));
    if (content.maxSize) maxSize = content.maxSize;
    var start = sizePref && sizePref !== "fit" ? Number(sizePref) : maxSize;
    var size = start;
    var result = null;
    for (; size >= 7 - 1e-6; size -= 0.25) {
      var ok = true, total = 0, widths = [];
      for (var i = 0; i < lines.length; i++) {
        var fs = size * (lines[i].scale || 1);
        var wpx = measure(lines[i].text, fs, lines[i].weight || "r");
        widths.push(wpx);
        if (wpx > boxW + 0.01) ok = false;
        total += fs * LINE;
      }
      if (total > boxH + 0.01) ok = false;
      if (ok || (sizePref && sizePref !== "fit")) { result = { size: size, fits: ok, widths: widths, total: total }; break; }
    }
    if (!result) {
      var widths2 = lines.map(function (l) { return measure(l.text, 7 * (l.scale || 1), l.weight || "r"); });
      result = { size: 7, fits: false, widths: widths2, total: lines.reduce(function (a, l) { return a + 7 * (l.scale || 1) * LINE; }, 0) };
    }
    result.lines = lines;
    result.boxW = boxW; result.boxH = boxH; result.pad = pad;
    return result;
  }

  /* Lay out text inside a label rect. Returns positioned lines (baseline from top of page, x in pt). */
  function layoutLabel(s, rect, content, measure, sizePref) {
    var fit = fitLabel(s, content, measure, sizePref);
    var lines = fit.lines;
    var out = [];
    var align = content.align || "left";
    var iconW = content.icon ? Math.min(s.h * 0.5, 22) : 0;
    var areaX = rect.x + (s.circle ? (s.w - fit.boxW) / 2 : fit.pad) + iconW;
    var areaW = fit.boxW;
    var top = rect.y + (s.h - fit.total) / 2 - (content.strip ? 2 : 0);
    if (content.strip) top = rect.y + (s.h - 4 - fit.total) / 2 + 1;
    var y = top;
    lines.forEach(function (l, i) {
      var fs = fit.size * (l.scale || 1);
      var baseline = y + fs * 0.92;
      var w = fit.widths[i];
      var x = areaX;
      var a = l.align || align;
      if (a === "center") x = areaX + (areaW - w) / 2;
      else if (a === "right") x = areaX + areaW - w;
      out.push({ text: l.text, size: fs, weight: l.weight || "r", x: x, baseline: baseline, w: w });
      y += fs * LINE;
    });
    return { lines: out, size: fit.size, fits: fit.fits, icon: content.icon ? { x: rect.x + fit.pad, cx: rect.x + fit.pad + iconW / 2, cy: rect.y + s.h / 2, r: iconW * 0.38 } : null };
  }

  window.StuckwellCore = {
    SHEETS: SHEETS, byId: byId, PT_MM: PT_MM, LETTER: LETTER, A4: A4,
    paperOf: paperOf, slotRect: slotRect, parseList: parseList, looksTabular: looksTabular, cleanText: cleanText,
    place: place, printedPositions: printedPositions, firstFree: firstFree, fitLabel: fitLabel, layoutLabel: layoutLabel, padFor: padFor, LINE: LINE
  };
})();
