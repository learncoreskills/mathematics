/* global window, document, performance, parent, setTimeout */
// The Blockopolis city frame (shared by every Blockopolis game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(tier, roundIndex) }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The city is built!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Splash! The tower rises.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", erase: "Erase", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "La ville est construite !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Plouf ! La tour monte.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", erase: "Effacer", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
  };
  // Every colour has its own shape, so colour is never the only clue.
  var MARK = { red: "●", blue: "■", green: "▲", yellow: "★", purple: "◆" };
  var cfg, S, app, st = { lang: "en", seed: 1, tier: 1, paused: false, sound: false };
  var items = [], at = 0, begun = 0, ended = null, pausedFor = 0, pausedAt = 0, seen = {}, rand, audio;

  function send(m) { m.v = V; parent.postMessage(m, "*"); }
  function t(key, o) {
    var own = S[st.lang] || {}, s = own[key] !== undefined ? own[key] : COMMON[st.lang][key];
    return String(s === undefined ? key : s).replace(/\{(\w+)\}/g, function (_, n) { return o && o[n] !== undefined ? o[n] : ""; });
  }
  // The frame's own words. A game changes one only on purpose, with a "ui_" key, never by reusing a name.
  function ui(key, o) {
    var s = (S[st.lang] || {})["ui_" + key];
    return String(s === undefined ? COMMON[st.lang][key] : s).replace(/\{(\w+)\}/g, function (_, n) { return o && o[n] !== undefined ? o[n] : ""; });
  }
  function clock() { return performance.now() - pausedFor - (st.paused ? performance.now() - pausedAt : 0); }
  function random(seed) { var s = seed >>> 0; return function () { s = (s + 0x6d2b79f5) >>> 0; var x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function int(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(list) { return list[Math.floor(rand() * list.length)]; }
  function shuffle(list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function add(parentNode) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parentNode.appendChild(arguments[i]); return parentNode; }
  function btn(cls, text, onclick) { var b = el("button", cls, text); b.type = "button"; b.onclick = function (e) { if (!st.paused && onclick) { tone(440, 0.04); onclick.call(b, e); } }; return b; }
  function tone(freq, secs, after) {
    if (!st.sound || !window.AudioContext) return;
    audio = audio || new window.AudioContext();
    var o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = 0.05; o.connect(g); g.connect(audio.destination); var from = audio.currentTime + (after || 0); o.start(from); o.stop(from + secs);
  }

  // A right answer is seen and heard without reading: a big tick, fireworks and a rising chime. With reduced
  // motion only the still tick shows.
  function chime() { [523.25, 659.25, 783.99].forEach(function (f, i) { tone(f, 0.22, i * 0.12); }); }
  function party() {
    var box = el("div", "party"); box.setAttribute("aria-hidden", "true");
    add(box, el("span", "tick", "✔"));
    if (!document.body.classList.contains("rm")) {
      var colors = ["red", "yellow", "blue", "green", "purple", "hot"];
      [[50, 36], [22, 24], [78, 30]].forEach(function (at, k) {
        for (var i = 0; i < 16; i++) {
          var a = (i / 16) * 2 * Math.PI, far = 60 + (i % 3) * 24, s = el("span", "spark");
          s.style.left = at[0] + "%"; s.style.top = at[1] + "%"; s.style.animationDelay = k * 0.22 + "s";
          s.style.background = "var(--" + colors[(i + k) % colors.length] + ")";
          s.style.setProperty("--dx", Math.round(Math.cos(a) * far) + "px");
          s.style.setProperty("--dy", Math.round(Math.sin(a) * far) + "px");
          add(box, s);
        }
      });
    }
    add(document.body, box);
    setTimeout(function () { box.remove(); }, 1500);
  }

  var NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, parentNode) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parentNode) parentNode.appendChild(e); return e; }

  // Plouf, the water friend: the same shapes as the middle form of the creature in the app.
  function plouf(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(1.2)" }, s), shrug = pose === "shrug";
    function fill(d, color) { svg("path", { d: d, fill: "var(--" + color + ")", stroke: "var(--ink)", "stroke-width": 1.6, "stroke-linejoin": "round" }, g); }
    function line(d, color, width) { svg("path", { d: d, fill: "none", stroke: "var(--" + color + ")", "stroke-width": width, "stroke-linecap": "round" }, g); }
    if (shrug) svg("ellipse", { cx: -6, cy: 2, rx: 34, ry: 5, fill: "var(--plouf)", stroke: "var(--ink)", "stroke-width": 1.2 }, g);
    fill("M22-18C34-18 34-38 47-46 44-32 48-28 49-18 44-4 28 0 16-6Z", "plouf-dark");
    fill("M-40-24C-40-54 4-58 24-30 34-12 22 0-4 0-30 0-40-8-40-24Z", "plouf");
    fill("M6-48C26-36 34-10 10-1 24 0 32-12 24-30 19-39 12-45 6-48Z", "plouf-dark");
    fill("M-39-18C-24-9-4-9 10-16 8-3-2 0-8 0-28 0-37-7-39-18Z", "foam");
    fill("M0-49C2-62 14-64 22-60 16-54 16-46 14-42Z", "plouf-dark");
    fill("M-2-14C10-10 14 2 4 6-8 2-12-6-2-14Z", "plouf-dark");
    fill("M-30-44L-44-70-17-50Z", "horn");
    line("M-37-57L-31-59M-33-50L-25-53", "horn-line", 3);
    var y = shrug ? -28.5 : -30;
    [[-28, y], [-12, y - 1]].forEach(function (e) {
      svg("ellipse", { cx: e[0], cy: e[1], rx: 4.5, ry: 5.2, fill: "var(--ink)" }, g);
      svg("circle", { cx: e[0] - 1.4, cy: e[1] - 1.8, r: 1.6, fill: "var(--paper)" }, g);
    });
    line(shrug ? "M-27-17q6-6 12 0" : "M-27-20q6 6 12 0", "ink", 2.4);
    if (pose === "happy") {
      var drops = svg("g", { class: "drops" }, g);
      [[-6, -66], [16, -74], [36, -62]].forEach(function (p) { svg("path", { d: "M" + p[0] + " " + p[1] + "q7 10 0 13q-7-3 0-13z", fill: "var(--foam)", stroke: "var(--ink)", "stroke-width": 1.5 }, drops); });
    }
    return s;
  }

  // Blocks. Sizes: "o" ones (cube), "t" ten (rod), "h" hundred (flat), "k" thousand (kube). A unit is opts.unit px (6),
  // so a flat is 60 px and a rod 6 x 60. Size and markings tell them apart; colour only helps.
  var SIZES = { k: 1000, h: 100, t: 10, o: 1 };
  var BLOCK = { o: "cube", t: "rod", h: "flat", k: "kube" };
  var COLOR = { o: "blue", t: "green", h: "red", k: "purple" };
  var NAMES = { en: { o: "cube", t: "ten-rod", h: "hundred flat", k: "thousand block" }, fr: { o: "cube", t: "barre de dix", h: "plaque de cent", k: "cube de mille" } };
  function block(kind, unit) {
    var u = unit || 6, w = kind === "o" || kind === "t" ? 1 : 10, h = kind === "o" ? 1 : 10, d = kind === "k" ? 3 : 0, pad = 1 / u;
    var s = svg("svg", { viewBox: -pad + " " + -pad + " " + (w + d + 2 * pad) + " " + (h + d + 2 * pad), width: (w + d) * u + 2, height: (h + d) * u + 2, class: BLOCK[kind], role: "img", "aria-label": NAMES[st.lang][kind] });
    var edge = { fill: "var(--" + COLOR[kind] + ")", stroke: "var(--ink)", "stroke-width": 1.5 / u, "stroke-linejoin": "round" };
    function shape(tag, a) { for (var k in edge) a[k] = edge[k]; svg(tag, a, s); }
    if (d) { shape("path", { d: "M0 3L3 0H13L10 3Z" }); shape("path", { d: "M10 3L13 0V10L10 13Z" }); }
    shape("rect", { x: 0, y: d, width: w, height: h });
    var marks = "";
    if (w > 1) for (var x = 1; x < w; x++) marks += "M" + x + " " + d + "v" + h;
    if (h > 1) for (var y = 1; y < h; y++) marks += "M0 " + (y + d) + "h" + w;
    if (marks) svg("path", { d: marks, fill: "none", stroke: "var(--paper)", "stroke-width": 0.8 / u }, s);
    return s;
  }
  // The blocks of counts = {k,h,t,o}, biggest first. opts: { unit, scatter: ones and rods strewn about (otherwise
  // ones stand in columns of five), onTap(kind, i): every block is a button }. Never shows a number.
  function blocks(counts, opts) {
    var o = opts || {}, node = el("div", "blocks");
    ["k", "h", "t", "o"].forEach(function (kind) {
      var n = counts[kind] || 0;
      if (!n) return;
      var group = el("div", "group " + kind + (o.scatter ? " scatter" : ""));
      for (var i = 0; i < n; i++) {
        (function (k) {
          var piece = block(kind, o.unit), holder = o.onTap ? btn("piece", undefined, function () { o.onTap(kind, k); }) : el("span", "piece");
          if (o.scatter && kind === "o") holder.style.transform = "translate(" + int(-4, 4) + "px," + int(-7, 7) + "px) rotate(" + int(-25, 25) + "deg)";
          add(holder, piece); add(group, holder);
        })(i);
      }
      add(node, group);
    });
    return node;
  }

  // A building plot with - / + buttons for each block size. o: { sizes: ["t","o"] (any of k h t o), unit, max: per
  // size (19) or { t: 9, o: 19 }, start: {t:2}, onChange(counts) }. No total and no count is ever shown.
  // value() is the counts in the order of o.sizes ("3;4"), or null until the child has changed something.
  function tray(o) {
    var sizes = o.sizes || ["t", "o"], held = {}, touched = false;
    var node = el("div", "tray"), plot = el("div", "plot"), keys = el("div", "row"), buttons = {};
    sizes.forEach(function (k) { held[k] = (o.start && o.start[k]) || 0; });
    function cap(k) { var m = o.max; return typeof m === "number" ? m : m && m[k] !== undefined ? m[k] : 19; }
    function counts() { var out = {}; sizes.forEach(function (k) { out[k] = held[k]; }); return out; }
    function draw() {
      plot.textContent = ""; add(plot, blocks(held, { unit: o.unit }));
      sizes.forEach(function (k) { buttons[k].less.disabled = held[k] <= 0; buttons[k].more.disabled = held[k] >= cap(k); });
    }
    function set(k, n) { held[k] = Math.max(0, Math.min(cap(k), n)); touched = true; draw(); if (o.onChange) o.onChange(counts()); }
    sizes.forEach(function (k) {
      var group = el("div", "size"), name = NAMES[st.lang][k];
      var less = btn("key", "−", function () { set(k, held[k] - 1); }), more = btn("key", "+", function () { set(k, held[k] + 1); });
      less.setAttribute("aria-label", name + " −"); more.setAttribute("aria-label", name + " +");
      var icon = el("span", "icon"); add(icon, block(k, k === "o" ? 12 : k === "t" ? 4 : k === "h" ? 3 : 2.6));
      buttons[k] = { less: less, more: more }; add(group, less, icon, more); add(keys, group);
    });
    add(node, plot, keys); draw();
    return {
      node: node, plot: plot, counts: counts, set: set,
      value: function () { return touched ? sizes.map(function (k) { return held[k]; }).join(";") : null; },
      clear: function () { sizes.forEach(function (k) { held[k] = 0; }); touched = false; draw(); }
    };
  }

  // Place-value column names, by power of ten.
  var SHORT = { en: { "7": "TM", "6": "M", "5": "HTh", "4": "TTh", "3": "Th", "2": "H", "1": "T", "0": "O", "-1": "1/10", "-2": "1/100", "-3": "1/1000" }, fr: { "7": "DMi", "6": "Mi", "5": "CM", "4": "DM", "3": "M", "2": "C", "1": "D", "0": "U", "-1": "1/10", "-2": "1/100", "-3": "1/1000" } };
  var FULL = { en: { "7": "ten millions", "6": "millions", "5": "hundred thousands", "4": "ten thousands", "3": "thousands", "2": "hundreds", "1": "tens", "0": "ones", "-1": "tenths", "-2": "hundredths", "-3": "thousandths" }, fr: { "7": "dizaines de millions", "6": "millions", "5": "centaines de mille", "4": "dizaines de mille", "3": "milliers", "2": "centaines", "1": "dizaines", "0": "unités", "-1": "dixièmes", "-2": "centièmes", "-3": "millièmes" } };
  function colName(exp, full) { return (full ? FULL : SHORT)[st.lang][String(exp)]; }

  // A place-value chart. o: { cols: [3,2,1,0,-1] powers of ten, biggest first, digits: { "1": 4, "0": 7 }, fixed:
  // [cols the child cannot change] or true, full: long names (4 columns at most), onTap(exp) replaces the tap,
  // onChange(value) }. A tap turns a cell: empty, 0 to 9, empty. shift(n) moves every digit n columns to the left
  // (false if one would fall off). value() is the number in point form with "_" for a whole column left empty, or
  // null when every cell is empty.
  function columns(o) {
    var cols = o.cols, got = {}, cells = {}, node = el("div", "columns");
    cols.forEach(function (e) { var d = o.digits ? o.digits[String(e)] : null; got[e] = d === undefined || d === null ? null : d; });
    function digits() { var out = {}; cols.forEach(function (e) { out[e] = got[e]; }); return out; }
    function value() {
      var full = cols.filter(function (e) { return got[e] !== null; });
      if (!full.length) return null;
      var high = Math.max(0, full[0]), low = Math.min(0, full[full.length - 1]), text = "";
      for (var e = high; e >= low; e--) { if (e === -1) text += "."; text += got[e] === null || got[e] === undefined ? "_" : got[e]; }
      return text;
    }
    function draw() {
      cols.forEach(function (e) {
        var c = cells[e]; c.textContent = got[e] === null ? "" : String(got[e]);
        c.setAttribute("aria-label", colName(e, true) + " " + (got[e] === null ? "?" : got[e]));
      });
    }
    function changed() { draw(); if (o.onChange) o.onChange(value()); }
    function set(e, d) { got[e] = d; changed(); }
    function shift(n) {
      var next = {}, i, e;
      for (i = 0; i < cols.length; i++) next[cols[i]] = null;
      for (i = 0; i < cols.length; i++) { e = cols[i]; if (got[e] === null) continue; if (cols.indexOf(e + n) < 0) return false; next[e + n] = got[e]; }
      got = next; changed(); return true;
    }
    cols.forEach(function (e) {
      var col = el("div", "col" + (e === -1 ? " point" : ""));
      var locked = o.fixed === true || (o.fixed && o.fixed.indexOf(e) >= 0);
      var c = locked ? el("span", "cell fixed") : btn("cell", undefined, function () { if (o.onTap) o.onTap(e); else set(e, got[e] === null ? 0 : got[e] === 9 ? null : got[e] + 1); });
      cells[e] = c; add(col, el("span", "head", colName(e, o.full)), c); add(node, col);
    });
    draw();
    return { node: node, cells: cells, digits: digits, value: value, get: function (e) { return got[e]; }, set: set, shift: shift, mark: function (e, cls) { cells[e].classList.add(cls); } };
  }

  // Ten places in two rows of five. o: { on: how many are lit from the first, or [bool x10], toggle: a tap lights or
  // darkens, onTap(i) replaces the toggle, fixed: [bool x10] not tappable, crossed: [indexes] not usable, kind:
  // "window" | "dot", onChange(count) }. Without toggle or onTap the cells are not buttons.
  function tenFrame(o) {
    var on = [], cells = [], node = el("div", "frame10 " + (o.kind || "window"));
    for (var i = 0; i < 10; i++) on.push(Array.isArray(o.on) ? !!o.on[i] : i < (o.on || 0));
    function count() { return on.filter(Boolean).length; }
    function draw() { cells.forEach(function (c, k) { c.classList.toggle("on", on[k]); if (o.toggle) c.setAttribute("aria-pressed", on[k] ? "true" : "false"); }); }
    function set(k, v) { on[k] = !!v; draw(); }
    for (var j = 0; j < 10; j++) {
      (function (k) {
        var crossed = o.crossed && o.crossed.indexOf(k) >= 0, live = (o.toggle || o.onTap) && !crossed && !(o.fixed && o.fixed[k]);
        var c = live ? btn("cell", undefined, function () { if (o.onTap) return o.onTap(k); set(k, !on[k]); if (o.onChange) o.onChange(count()); }) : el("span", "cell" + (crossed ? " crossed" : ""));
        c.setAttribute("aria-label", String(k + 1)); cells.push(c); add(node, c);
      })(j);
    }
    draw();
    return { node: node, cells: cells, get: function () { return on.slice(); }, set: set, count: count };
  }

  // A number line with a marker moved by - / + buttons. o: { min, max, tick (1), labels: [values written] (the two
  // ends), start (min), moves: [1] or [1, 10], marker: false hides marker and buttons, onChange(v) }. value() is the
  // marker's number, or null until it is moved. mark(v, text, cls) adds a flag (for explain); set(v) moves quietly.
  function numberLine(o) {
    var min = o.min, max = o.max, tick = o.tick || 1, v = o.start === undefined ? min : o.start, moved = false;
    var node = el("div", "line"), s = svg("svg", { viewBox: "0 0 360 70", class: "ruler" }, node);
    function x(n) { return 20 + ((n - min) / (max - min)) * 320; }
    function clean(n) { return Math.round(n * 10000) / 10000; }
    svg("path", { d: "M12 40H348", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" }, s);
    var steps = Math.round((max - min) / tick);
    for (var i = 0; i <= steps; i++) svg("path", { d: "M" + x(min + i * tick) + " " + (steps > 20 && i % 10 && i % 5 ? 36 : 33) + "V" + (steps > 20 && i % 10 && i % 5 ? 44 : 47), stroke: "var(--ink)", "stroke-width": steps > 50 ? 1 : 2 }, s);
    (o.labels || [min, max]).forEach(function (n) { write(s, x(n), 64, num(n), 14); });
    var marker = o.marker === false ? null : svg("path", { d: "M0 38l-9-16a10 10 0 1 1 18 0z", fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    function draw() { if (marker) marker.setAttribute("transform", "translate(" + x(v) + " 0)"); }
    function set(n) { v = clean(Math.max(min, Math.min(max, n))); draw(); }
    if (marker) {
      var row = el("div", "row"), moves = o.moves || [tick];
      var key = function (d) {
        var text = (d < 0 ? "−" : "+") + (moves.length > 1 ? num(Math.abs(d)) : ""), b = btn("key", text, function () { set(v + d); moved = true; if (o.onChange) o.onChange(v); });
        b.setAttribute("aria-label", (d < 0 ? "−" : "+") + num(Math.abs(d))); add(row, b);
      };
      moves.slice().reverse().forEach(function (m) { key(-m); }); moves.forEach(function (m) { key(m); });
      add(node, row);
    }
    draw();
    return {
      node: node, svg: s, set: set,
      value: function () { return moved ? v : null; },
      mark: function (n, text, cls) {
        var g = svg("g", { class: cls || "flag" }, s);
        svg("circle", { cx: x(n), cy: 40, r: 6, fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, g);
        write(g, x(n), 14, text === undefined ? num(n) : text, 14);
      }
    };
  }

  // 10⁴ with a real superscript.
  function pow(base, exp) { var s = el("span", "pow", num(base)); add(s, el("sup", "", num(exp))); return s; }

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Numbers as the child reads them (French: decimal comma, thousands spaced with a no-break space, a true minus). Answers stay point-form.
  function fr() { return st.lang === "fr"; }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(Math.abs(v) * 1000) / 1000) : Math.abs(v).toFixed(places), parts = text.split(".");
    return (v < 0 && Number(text) !== 0 ? "\u2212" : "") + parts[0].replace(/\B(?=(\d{3})+$)/g, fr() ? "\u00a0" : ",") + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : "");
  }
  // A number pad. value() is a point-form string ("-3", ASCII minus) or null. o: { neg: true adds a minus key,
  // decimal: true adds a decimal key, max: digits (9) }. set(v) shows another value without calling onChange.
  function pad(onChange, o) {
    o = o || {};
    var typed = "", neg = false, node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function value() { return typed === "" ? null : (neg ? "-" : "") + typed.replace(/\.$/, ""); }
    function show() { out.textContent = (neg ? "\u2212" : "") + (typed === "" ? "?" : fr() ? typed.replace(".", ",") : typed); }
    function press(k) {
      if (k === "⌫") { if (typed) typed = typed.slice(0, -1); else neg = false; }
      else if (k === "−") neg = !neg;
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (typed.replace(".", "").length < (o.max || 9)) typed = typed === "0" ? k : typed + k;
      show(); if (onChange) onChange(value());
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", o.neg && "−", o.decimal && ".", "0", "⌫"].forEach(function (k) {
      if (!k) return;
      var b = btn("key", k === "." && fr() ? "," : k, function () { press(k); });
      if (k === "⌫") b.setAttribute("aria-label", t("erase"));
      add(keys, b);
    });
    add(node, out, keys);
    function set(v) { typed = v === null || v === undefined ? "" : String(v).replace("-", ""); neg = String(v).charAt(0) === "-"; show(); }
    return { node: node, value: value, set: set, clear: function () { set(null); if (onChange) onChange(null); } };
  }

  // Several holes filled from one pad: tap a hole, then type. The game places cells[i] where the hole belongs and
  // node (the pad) under it. o: { neg, max, label(i), onChange }. values() has null for an empty hole; value() is
  // null until every hole is filled.
  function blanks(n, o) {
    o = o || {};
    var got = [], cells = [], at = 0;
    var p = pad(function (v) { got[at] = v; draw(); if (o.onChange) o.onChange(got.slice()); }, { neg: o.neg, decimal: o.decimal, max: o.max });
    p.node.classList.add("shared");
    function draw() {
      cells.forEach(function (c, i) {
        c.textContent = got[i] === null ? "?" : num(Number(got[i]));
        c.setAttribute("aria-pressed", i === at ? "true" : "false");
        c.setAttribute("aria-label", (o.label ? o.label(i) + " " : "") + c.textContent);
      });
    }
    function choose(i) { at = i; p.set(got[i]); draw(); }
    for (var i = 0; i < n; i++) { got.push(null); (function (k) { cells.push(btn("blank", "?", function () { choose(k); })); })(i); }
    draw();
    return { node: p.node, cells: cells, values: function () { return got.slice(); }, value: function () { return got.indexOf(null) < 0 ? got.slice() : null; }, select: choose, mark: function (i, cls) { cells[i].classList.add(cls); } };
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  // Cards sorted into bins: tap a card, then a bin (also works by drag). Returns { node, value() } where value is
  // "cardId:binId,..." in card order, or null while a card is still waiting.
  function sorter(cards, bins) {
    var where = {}, held = null, node = el("div"), tray = el("div", "row"), shelf = el("div", "row");
    node.style.width = "100%"; node.style.display = "flex"; node.style.flexDirection = "column"; node.style.gap = "10px";
    function place(bin) { if (held === null) return; where[held] = bin; held = null; draw(); }
    function face(c) {
      var b = btn("card", undefined, function () { held = held === c.id ? null : c.id; draw(); });
      if (c.pic !== undefined) add(b, typeof c.pic === "string" ? el("span", "pic", c.pic) : c.pic);
      if (c.text) add(b, el("span", "", c.text));
      if (c.label) b.setAttribute("aria-label", c.label);
      b.setAttribute("aria-pressed", held === c.id ? "true" : "false"); b.draggable = true;
      b.ondragstart = function (e) { held = c.id; if (e.dataTransfer) e.dataTransfer.setData("text/plain", c.id); };
      return b;
    }
    function draw() {
      tray.textContent = ""; shelf.textContent = "";
      cards.forEach(function (c) { if (where[c.id] === undefined) add(tray, face(c)); });
      bins.forEach(function (bin) {
        var box = el("div", "bin"), head = btn("head", bin.label, function () { place(bin.id); });
        box.ondragover = function (e) { e.preventDefault(); }; box.ondrop = function (e) { e.preventDefault(); place(bin.id); };
        add(box, head);
        cards.forEach(function (c) { if (where[c.id] === bin.id) add(box, face(c)); });
        add(shelf, box);
      });
    }
    add(node, tray, shelf); draw();
    return { node: node, value: function () { var out = []; for (var i = 0; i < cards.length; i++) { if (where[cards[i].id] === undefined) return null; out.push(cards[i].id + ":" + where[cards[i].id]); } return out.join(","); } };
  }

  // A row of minus / value / plus. step: a number, or several (e.g. [1, 10]).
  function stepper(label, min, max, start, step, onChange) {
    var v = start, row = el("div", "row dial"), out = el("span", "chip", num(v));
    function move(d) { v = Math.min(max, Math.max(min, v + d)); out.textContent = num(v); if (onChange) onChange(v); }
    var steps = [].concat(step || 1).slice().sort(function (a, b) { return a - b; });
    function key(d) { var text = (d < 0 ? "−" : "+") + (steps.length > 1 ? num(Math.abs(d)) : ""); var b = btn("", text, function () { move(d); }); b.setAttribute("aria-label", label + " " + (d < 0 ? "−" : "+") + num(Math.abs(d))); add(row, b); }
    if (label) add(row, el("span", "", label));
    steps.slice().reverse().forEach(function (d) { key(-d); }); add(row, out); steps.forEach(key);
    return { node: row, value: function () { return v; }, set: function (x) { v = x; out.textContent = num(v); } };
  }

  // A choice among a few buttons; value() is the chosen id or null.
  function choice(options, onChange) {
    var v = null, row = el("div", "row");
    options.forEach(function (o) {
      var b = btn("card", undefined, function () { v = o.id; Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); if (onChange) onChange(v); });
      if (o.pic !== undefined) add(b, typeof o.pic === "string" ? el("span", "pic", o.pic) : o.pic);
      if (o.text !== undefined) add(b, el("span", "", o.text));
      b.setAttribute("aria-pressed", "false"); add(row, b);
    });
    return { node: row, value: function () { return v; } };
  }

  // A strip of equal units, for showing shares side by side.
  function bar(colors) { var b = el("div", "bar"); colors.forEach(function (c) { var s = el("span"); s.style.flex = "1"; if (c) s.style.background = "var(--" + c + ")"; add(b, s); }); return b; }

  // A small table: head is a list of texts, rows a list of lists of texts or nodes.
  function table(head, rows) {
    var t2 = el("table", "sheet"), tr = el("tr");
    head.forEach(function (h) { add(tr, el("th", "", String(h))); }); add(t2, tr);
    rows.forEach(function (r) { var line = el("tr"); r.forEach(function (c, i) { var cell = el(i ? "td" : "th"); if (typeof c === "object") add(cell, c); else cell.textContent = String(c); add(line, cell); }); add(t2, line); });
    return t2;
  }

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The building city on the water behind the opening and closing screens.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function box(x, y, w, h, fill, to) { return o("rect", { x: x, y: y, width: w, height: h, fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 2 }, to); }
    o("circle", { cx: 200, cy: 40, r: 22, fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 2 });
    // Towers of cubes, flats and rods, with lit windows.
    [[10, 96, 46, "red"], [60, 150, 40, "purple"], [104, 184, 30, "green"]].forEach(function (t, k) {
      for (var y = 246 - 22; y >= t[1]; y -= 22) {
        box(t[0], y, t[2], 22, t[3]);
        o("rect", { x: t[0] + 7, y: y + 6, width: 9, height: 10, rx: 2, fill: "var(--" + ((y / 22 + k) % 3 < 1 ? "paper" : "glow") + ")" });
        o("rect", { x: t[0] + t[2] - 16, y: y + 6, width: 9, height: 10, rx: 2, fill: "var(--glow)" });
      }
    });
    for (var r = 0; r < 5; r++) box(138, 236 - r * 10, 10, 10, "blue");
    // The crane swinging a block.
    o("path", { d: "M330 250V40M300 40H390M330 40l-22-0M330 24L300 40M330 24L390 40M330 24v16", fill: "none", stroke: "var(--wood)", "stroke-width": 5, "stroke-linecap": "round" });
    var crane = o("g", { class: "crane" });
    o("path", { d: "M306 42v46", stroke: "var(--ink)", "stroke-width": 2 }, crane);
    box(290, 88, 32, 32, "accent", crane);
    o("path", { d: "M290 99h32M290 109h32M301 88v32M311 88v32", stroke: "var(--ink)", "stroke-width": 1 }, crane);
    // The lighthouse.
    o("path", { d: "M352 250l6-104h24l6 104z", fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 });
    o("path", { d: "M356 180h28l1 22h-30z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 });
    box(358, 130, 24, 16, "glow");
    o("path", { d: "M354 130l16-14 16 14z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 });
    // Water with two moving wave bands and a little boat.
    o("rect", { x: -20, y: 248, width: 440, height: 52, fill: "var(--plouf)" });
    [[254, "plouf"], [278, "plouf-dark"]].forEach(function (w, k) {
      var d = "M-60 " + w[0];
      for (var i = 0; i < 13; i++) d += "q20-12 40 0";
      later(o("path", { class: "wave", d: d + "V300H-60z", fill: "var(--" + w[1] + ")", stroke: "var(--foam)", "stroke-width": 3 }), k * 4);
    });
    var boat = later(o("g", { class: "wave" }), 2);
    o("path", { d: "M44 256h56l-10 16h-36z", fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 }, boat);
    o("path", { d: "M72 256v-34l22 26z", fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 }, boat);
    // The jetty Plouf hops on.
    o("path", { d: "M130 258h140v12H130zM146 270v30M254 270v30", fill: "var(--ground)", stroke: "var(--ink)", "stroke-width": 3 });
    var hop = o("g", { class: "hop" }), friend = plouf(pose || "happy");
    friend.setAttribute("x", 115); friend.setAttribute("y", 108); friend.setAttribute("width", 170); friend.setAttribute("height", 156);
    hop.appendChild(friend);
    return s;
  }

  function centre(title, text, action, onclick, pose) {
    var c = el("div", "center"); app.textContent = ""; document.body.classList.add("intro");
    add(c, fairScene(pose), el("h1", "sign", title), el("p", "panel", text), btn("primary play", "▶ " + action, onclick)); add(app, c);
  }

  function firstTry() { return items.filter(function (i) { return i.correct && i.attempts === 1; }).length; }
  function result(final) { return { type: "result", score: items.length ? firstTry() / items.length : 0, items: items.length, correct: firstTry(), total: TOTAL, durationMs: begun ? Math.ceil((ended === null ? clock() : ended) - begun) : 0, final: final }; }

  function start() { items = []; at = 0; ended = null; seen = {}; rand = random(st.seed); begun = clock(); show(); }

  function nextRound() {
    var r, n = 0;
    do r = cfg.make(st.tier, at); while (seen[r.id] && ++n < 200);
    if (seen[r.id]) r.id = r.id + "~" + at;
    seen[r.id] = 1; return r;
  }

  function show() {
    var r = nextRound(), tries = 0, asked = clock(), over = false;
    app.textContent = ""; document.body.classList.remove("intro");
    var lights = el("div", "lights"); lights.setAttribute("aria-label", ui("round", { n: at + 1, total: TOTAL }));
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "▰"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = plouf(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = plouf(p); foot.replaceChild(f, friend); friend = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { say.textContent = ui("more"); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); say.textContent = ui("again"); if (r.explain) { var w = r.explain(given); if (w) say.textContent = w; } return; }
      over = true; check.disabled = true; board.classList.add("done"); pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); } else tone(200, 0.3);
      if (!ok && r.explain) r.explain(given);
      say.textContent = ok ? (r.praise || ui("yes")) : ui("reveal") + " " + (r.solution || "");
      if (r.celebrate) r.celebrate(ok);
      var item = { type: "item", competencyId: cfg.competency, questionId: r.id, correct: ok, attempts: tries, hintsUsed: 0, correctAnswer: ok ? String(given) : String(r.example), submittedAnswer: String(given), timeMs: Math.round(clock() - asked) };
      items.push(item); send(item);
      var next = btn("primary", ui("next"), function () { at++; if (at < TOTAL) show(); else finish(); });
      add(actions, next); next.focus();
    }
    add(actions, check); add(foot, friend, say);
    add(app, lights, goal, board, actions, foot);
    r.show(board, function (text) { say.textContent = text; });
    // A game for children who cannot read yet has its goal spoken as the round opens.
    if (r.say && st.sound) speak(r.goal);
  }

  function finish() { ended = clock(); centre(ui("done"), ui("score", { correct: firstTry(), total: TOTAL }), ui("replay"), start, "happy"); send(result(true)); }

  function pause(on) {
    if (on === st.paused) return;
    if (on) pausedAt = performance.now(); else pausedFor += performance.now() - pausedAt;
    st.paused = on;
    if (on) { var o = el("div", "overlay", ui("paused")); o.id = "overlay"; o.setAttribute("role", "status"); document.body.appendChild(o); }
    else { var x = document.getElementById("overlay"); if (x) x.remove(); }
  }

  function play(config) {
    cfg = config; app = document.getElementById("app");
    S = JSON.parse(document.getElementById("strings").textContent);
    window.addEventListener("message", function (e) {
      var m = e.data; if (e.source !== parent || !m || m.v !== V) return;
      if (m.type === "init") {
        st.lang = m.lang === "fr" ? "fr" : "en"; st.seed = m.seed | 0; st.tier = Math.min(3, Math.max(1, m.tier | 0)); st.sound = !!m.sound;
        document.documentElement.lang = st.lang; document.title = t("label"); document.body.className = m.reducedMotion ? "rm" : "";
        rand = random(st.seed);
        centre(t("label"), t("intro"), ui("start"), start); send({ type: "ready" });
      } else if (m.type === "sound") st.sound = !!m.sound;
      else if (m.type === "pause") pause(true);
      else if (m.type === "resume") pause(false);
      else if (m.type === "getResult") send(result(ended !== null));
    });
    window.addEventListener("error", function (e) { send({ type: "error", message: String(e.message || "error") }); });
    send({ type: "hello" });
  }

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, plouf: plouf, level: level, num: num, pad: pad, blanks: blanks, block: block, blocks: blocks, tray: tray, columns: columns, colName: colName, tenFrame: tenFrame, numberLine: numberLine, pow: pow, SIZES: SIZES, speak: speak, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
