/* global window, document, performance, parent, setTimeout */
// The Fractopia bakery frame (shared by every Fractopia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "Everyone has a fair share!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Miettou nibbles. Fair shares!", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Chacun a sa juste part !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Miettou grignote. Des parts justes !", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Miettou, the bread mouse: the same shapes as the friend on the app's cards, plus the crumb it is given.
  function miettou(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(56 100) scale(1.75)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    [-15, 15].forEach(function (x) { o("circle", { cx: x, cy: -37, r: 9, fill: "var(--miettou)" }); o("circle", { cx: x, cy: -37, r: 4.95, fill: "var(--miettou-ear)" }); });
    o("path", { d: "M17 -8q18 2 14 -22", fill: "none", stroke: "var(--miettou-dark)", "stroke-width": 4, "stroke-linecap": "round" });
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--miettou-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--miettou)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    var y = pose === "shrug" ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.4, cy: y - 2, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: pose === "shrug" ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
    o("path", { d: "M-8 -35l4 5M0 -35l4 5", fill: "none", stroke: "var(--miettou-dark)", "stroke-width": 3, "stroke-linecap": "round" });
    var crumb = o("g", { class: "crumb" });
    o("rect", { x: pose === "happy" ? -4 : 17, y: pose === "happy" ? -16 : -10, width: 9, height: 8, rx: 2.5, fill: "var(--soft)", stroke: "var(--miettou-dark)", "stroke-width": 1.5 }, crumb);
    return s;
  }

  // Numbers as the child writes them: decimal comma and spaced thousands in French. Answers stay point-form strings.
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    if (st.lang !== "fr") return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }
  // A number pad. value() is a point-form string ("3.45") or null; o.decimal false hides the decimal key.
  function pad(onChange, o) {
    var typed = "", node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function draw() { out.textContent = typed === "" ? "?" : st.lang === "fr" ? typed.replace(".", ",") : typed; if (onChange) onChange(value()); }
    function value() { return typed === "" || typed === "." ? null : typed.replace(/\.$/, ""); }
    function press(k) {
      if (k === "⌫") typed = typed.slice(0, -1);
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (typed.length < 9) typed = typed === "0" ? k : typed + k;
      draw();
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].forEach(function (k) {
      var b = btn("key", k === "." && st.lang === "fr" ? "," : k, function () { press(k); });
      if (k === "⌫") b.setAttribute("aria-label", "⌫");
      if (k === "." && o && o.decimal === false) b.style.visibility = "hidden";
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; draw(); } };
  }

  // Fractions in words, for goals, labels and the speaker button.
  var DEN = {
    en: ["", "", "half", "third", "quarter", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"],
    fr: ["", "", "demi", "tiers", "quart", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième"]
  };
  var NUM = { en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze"] };
  function count(n) { return NUM[st.lang][n] || String(n); }
  function denName(d, many) {
    var name = DEN[st.lang][d];
    if (!name) {
      if (st.lang === "fr") name = d === 20 ? "vingtième" : d === 100 ? "centième" : d === 1000 ? "millième" : d + "ième";
      else name = d === 100 ? "hundredth" : d === 1000 ? "thousandth" : d + (d % 100 > 10 && d % 100 < 14 ? "th" : d % 10 === 1 ? "st" : d % 10 === 2 ? "nd" : d % 10 === 3 ? "rd" : "th");
    }
    if (!many) return name;
    if (st.lang === "en") return name === "half" ? "halves" : name + "s";
    return name === "tiers" ? name : name + "s";
  }
  // words(3, 4) "three quarters"; words(1, 2, 1) "one and one half"; a minus sign on n or w is read.
  function words(n, d, w) {
    var minus = n < 0 || w < 0 || Object.is(n, -0) || Object.is(w, -0), a = Math.abs(n), whole = w ? Math.abs(w) : 0;
    var part = d === 1 ? count(a) : count(a) + " " + denName(d, a !== 1);
    var text = !whole ? part : a ? count(whole) + (st.lang === "fr" ? " et " : " and ") + part : count(whole);
    return (minus ? (st.lang === "fr" ? "moins " : "minus ") : "") + text;
  }
  // A stacked fraction, with an optional whole. n, d and w are numbers (or "?" for a blank box).
  function frac(n, d, w) {
    var node = el("span", "frac"), minus = n < 0 || w < 0, hasWhole = w !== undefined && w !== null && w !== 0 && w !== "";
    var show = function (v) { return typeof v === "number" ? String(Math.abs(v)) : String(v); };
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", typeof n === "number" && typeof d === "number" ? words(n, d, hasWhole ? Number(w) : 0) : n + " / " + d);
    var stack = el("span", "stack"); add(stack, el("span", "", show(n)), el("span", "", show(d)));
    add(node, minus ? el("span", "whole", "−") : null, hasWhole ? el("span", "whole", show(w)) : null, stack);
    return node;
  }
  var FRACTION = /([−-])?(?:(\d+) )?(\d+|\?)\/(\d+|\?)/g;
  // Writes a sentence into a node, drawing every "3/4" or "1 1/2" in it stacked.
  function rich(node, text) {
    var from = 0, m; text = String(text); node.textContent = ""; FRACTION.lastIndex = 0;
    var value = function (x) { return x === "?" ? x : Number(x); };
    while ((m = FRACTION.exec(text))) {
      if (m.index > from) node.appendChild(document.createTextNode(text.slice(from, m.index)));
      var f = frac(value(m[3]), value(m[4]), m[2] ? Number(m[2]) : 0);
      if (m[1]) f.insertBefore(el("span", "whole", "−"), f.firstChild);
      node.appendChild(f); from = FRACTION.lastIndex;
    }
    node.appendChild(document.createTextNode(text.slice(from)));
    return node;
  }
  function spoken(text) {
    return String(text).replace(FRACTION, function (all, minus, w, n, d) {
      if (n === "?" || d === "?") return all;
      return (minus ? (st.lang === "fr" ? "moins " : "minus ") : "") + words(Number(n), Number(d), w ? Number(w) : 0);
    });
  }

  // Minus / plus dials for the top and bottom (and the whole when o.mixed, a sign button when o.signed).
  // o: { dens?: [allowed bottoms], maxTop?, maxWhole?, mixed?, signed?, locked?: {w, n, d}, start?: {w, n, d}, onChange? }.
  // value() is "n/d" or "w n/d" (a bare "w" when the top is 0), or null until a dial has been touched.
  function fracDial(o) {
    o = o || {};
    var dens = o.dens || [2, 3, 4, 5, 6, 8, 10, 12], lock = o.locked || {}, start = o.start || {}, minus = false, touched = false;
    var v = { w: lock.w !== undefined ? lock.w : start.w || 0, n: lock.n !== undefined ? lock.n : start.n || 0, d: lock.d !== undefined ? lock.d : start.d || dens[0] };
    var top = o.maxTop || Math.max.apply(null, dens), node = el("div", "dials"), outs = {};
    var names = st.lang === "fr" ? { w: "entiers", n: "haut", d: "bas" } : { w: "wholes", n: "top", d: "bottom" };
    function value() {
      if (!touched) return null;
      var sign = minus && (v.n || v.w) ? "-" : "";
      if (o.mixed && v.w) return sign + v.w + (v.n ? " " + v.n + "/" + v.d : "");
      return sign + v.n + "/" + v.d;
    }
    function changed() { touched = true; for (var k in outs) outs[k].textContent = String(v[k]); if (o.onChange) o.onChange(value()); }
    function move(k, step) {
      if (k === "d") { var i = dens.indexOf(v.d); v.d = dens[Math.min(dens.length - 1, Math.max(0, i + step))]; }
      else v[k] = Math.min(k === "w" ? o.maxWhole || 9 : top, Math.max(0, v[k] + step));
      changed();
    }
    function dial(k, cls) {
      var row = el("div", cls), out = el("span", "chip", String(v[k])); outs[k] = out;
      if (lock[k] !== undefined) { out.className = "chip locked"; add(row, out); return row; }
      var less = btn("", "−", function () { move(k, -1); }), more = btn("", "+", function () { move(k, 1); });
      less.setAttribute("aria-label", names[k] + " −"); more.setAttribute("aria-label", names[k] + " +");
      if (cls === "tall") add(row, more, out, less); else add(row, less, out, more);
      return row;
    }
    if (o.signed) { var sg = btn("sign-key", "±", function () { minus = !minus; sg.setAttribute("aria-pressed", minus ? "true" : "false"); changed(); }); sg.setAttribute("aria-pressed", "false"); add(node, sg); }
    if (o.mixed) add(node, dial("w", "tall"));
    var stack = el("div", "stack"); add(stack, dial("n", "dial"), el("span", "rule"), dial("d", "dial")); add(node, stack);
    return { node: node, value: value, set: function (x) { if (x.w !== undefined) v.w = x.w; if (x.n !== undefined) v.n = x.n; if (x.d !== undefined) v.d = x.d; for (var k in outs) outs[k].textContent = String(v[k]); } };
  }

  // Food cut in parts, shared by pizza and strip. Shaded (or lifted) parts are hatched as well as coloured.
  function inside(p, x, y) { var hit = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; }
  function path(p) { return "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "Z"; }
  // o: { shaded?: number|[indices], mode?: "shade"|"lift", colour?, tap? (false = picture only), buttons? (false = no
  // minus/plus row), onTap?(i) (replaces the toggle), onChange?(count) }.
  function food(o, polys, s, radial) {
    var mode = o.mode || "shade", touched = false, on = polys.map(function (_, i) { return Array.isArray(o.shaded) ? o.shaded.indexOf(i) >= 0 : i < (o.shaded || 0); });
    var groups = polys.map(function (p, i) {
      var g = svg("g", { class: "part" }, s), c = [0, 0];
      var shape = svg("path", { d: path(p), stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" }, g);
      var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; }), lines = "";
      for (var x = Math.min.apply(null, xs) + 7, row = 0; x < Math.max.apply(null, xs); x += 13, row++)
        for (var y = Math.min.apply(null, ys) + 7 + (row % 2) * 6; y < Math.max.apply(null, ys); y += 13)
          if (inside(p, x - 5, y + 5) && inside(p, x + 5, y - 5) && inside(p, x, y)) lines += "M" + (x - 4).toFixed(1) + " " + (y + 4).toFixed(1) + "l8 -8";
      var hatch = svg("path", { d: lines, stroke: "var(--ink)", "stroke-width": 2, "stroke-linecap": "round", "pointer-events": "none" }, g);
      p.forEach(function (q) { c[0] += q[0] / p.length; c[1] += q[1] / p.length; });
      if (o.tap !== false) { shape.style.cursor = "pointer"; shape.addEventListener("click", function () { if (st.paused) return; if (o.onTap) o.onTap(i); else flip(i); }); }
      return { g: g, shape: shape, hatch: hatch, mid: c };
    });
    function list() { var out = []; on.forEach(function (v, i) { if (v) out.push(i); }); return out; }
    function draw() {
      groups.forEach(function (q, i) {
        q.shape.setAttribute("fill", on[i] ? "var(--" + (o.colour || "miettou") + ")" : "var(--soft)");
        q.hatch.style.display = on[i] ? "" : "none";
        var away = on[i] && mode === "lift";
        q.g.setAttribute("transform", away ? "translate(" + (radial ? (q.mid[0] * 0.3).toFixed(1) + " " + (q.mid[1] * 0.3).toFixed(1) : "0 -10") + ")" : "");
      });
      s.setAttribute("aria-label", list().length + " / " + polys.length);
      if (o.tap === false) s.setAttribute("aria-label", (st.lang === "fr" ? "dessin en parts" : "picture in parts"));
    }
    function changed() { touched = true; draw(); if (o.onChange) o.onChange(list().length); }
    function flip(i) { on[i] = !on[i]; changed(); }
    var node = el("div", "food"); add(node, s);
    if (o.tap !== false && o.buttons !== false && !o.onTap) {
      var row = el("div", "row"), word = mode === "lift" ? (st.lang === "fr" ? "enlever" : "lift") : (st.lang === "fr" ? "colorier" : "shade");
      var less = btn("", "−", function () { var l = list(); if (l.length) on[l[l.length - 1]] = false; changed(); });
      var more = btn("", "+", function () { var i = on.indexOf(false); if (i >= 0) on[i] = true; changed(); });
      less.setAttribute("aria-label", word + " −"); more.setAttribute("aria-label", word + " +");
      add(row, less, more); add(node, row);
    }
    draw();
    return { node: node, svg: s, size: polys.length, value: function () { return touched ? String(list().length) : null; }, shaded: list, toggle: flip, set: function (v) { on = polys.map(function (_, i) { return Array.isArray(v) ? v.indexOf(i) >= 0 : i < v; }); draw(); } };
  }
  function cumulate(parts) {
    var sizes = typeof parts === "number" ? Array.from({ length: parts }, function () { return 1; }) : parts, sum = sizes.reduce(function (a, b) { return a + b; }, 0), at = 0;
    return sizes.map(function (w) { var a = at / sum; at += w; return [a, at / sum]; });
  }
  // Round (default) or square food. parts: a number of equal parts, or a list of sizes. A square with equal parts is a
  // grid (o.cols sets the columns); with given sizes it is cut in upright pieces.
  function pizza(o) {
    var square = o.shape === "square", s = svg("svg", { viewBox: square ? "-106 -116 212 222" : "-132 -132 264 264", class: "pizza", role: "img" }), polys;
    if (!square) {
      if (o.mode !== "lift") s.setAttribute("viewBox", "-106 -106 212 212");
      polys = cumulate(o.parts).map(function (p) {
        var whole = p[1] - p[0] > 0.999, out = whole ? [] : [[0, 0]], steps = Math.max(2, Math.ceil((p[1] - p[0]) * 60));
        for (var i = 0; i <= steps; i++) { var a = (p[0] + (p[1] - p[0]) * (i / steps)) * 2 * Math.PI; out.push([100 * Math.sin(a), -100 * Math.cos(a)]); }
        return out;
      });
    } else if (typeof o.parts === "number") {
      var n = o.parts, cols = o.cols || ({ 4: 2, 6: 3, 8: 4, 9: 3, 10: 5, 12: 4, 16: 4, 100: 10 })[n] || n, rows = Math.ceil(n / cols), w = 200 / cols, h = 200 / rows;
      polys = Array.from({ length: n }, function (_, i) { var x = -100 + (i % cols) * w, y = -100 + Math.floor(i / cols) * h; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; });
    } else polys = cumulate(o.parts).map(function (p) { var a = -100 + p[0] * 200, b = -100 + p[1] * 200; return [[a, -100], [b, -100], [b, 100], [a, 100]]; });
    return food(o, polys, s, !square);
  }
  // A bar in parts. o.ruler: true (ticks at the part edges, ends 0 and 1) or { den } (ticks cut in den, ends 0 and 1).
  // o.whole (0 to 1) draws the bar shorter than the full width, to compare lengths.
  function strip(o) {
    var width = 320 * (o.whole || 1), s = svg("svg", { viewBox: "-4 -14 328 " + (o.ruler ? 100 : 72), class: "strip", role: "img" });
    var polys = cumulate(o.parts).map(function (p) { var a = p[0] * width, b = p[1] * width; return [[a, 0], [b, 0], [b, 52], [a, 52]]; });
    var f = food(o, polys, s, false);
    if (o.ruler) {
      var den = o.ruler.den || polys.length;
      svg("path", { d: "M0 62H" + width, stroke: "var(--ink)", "stroke-width": 2 }, s);
      for (var i = 0; i <= den; i++) svg("path", { d: "M" + ((i / den) * width).toFixed(1) + " 58v8", stroke: "var(--ink)", "stroke-width": 2 }, s);
      [[0, "0"], [width, "1"]].forEach(function (e) { svg("text", { x: e[0], y: 82, "text-anchor": "middle", "font-size": 14, fill: "var(--ink)" }, s).textContent = e[1]; });
    }
    return f;
  }

  // A number line cut in den steps per whole, from o.min (default 0) to o.max (default 1) wholes.
  // o: { den, min?, max?, labels?: "all"|"faint"|"wholes"|"ends"|"none", skip?: [ticks never labelled], mixed?,
  // flags?: [{at (ticks), text?, colour?}], marker? (false = picture only), start? (ticks), jump? (whole-step keys),
  // onChange?(ticks) }. Ticks count from 0, so tick 3 with den 4 is 3/4. value() is "ticks/den" or null until moved.
  function line(o) {
    var den = o.den, lo = (o.min || 0) * den, hi = (o.max === undefined ? 1 : o.max) * den, mode = o.labels || "ends", skip = o.skip || [];
    var at = o.start === undefined ? lo : o.start, moved = false, x = function (t) { return 20 + ((t - lo) / (hi - lo)) * 300; };
    var node = el("div", "line"), s = svg("svg", { viewBox: "0 -34 340 118", role: "img" });
    function text(tx, y, value, size, g) { var e = svg("text", { x: tx, y: y, "text-anchor": "middle", "font-size": size, "font-weight": 700, fill: "var(--ink)" }, g); e.textContent = value; return e; }
    function label(t, faint) {
      var g = svg("g", faint ? { opacity: 0.45 } : {}, s), a = Math.abs(t), w = o.mixed ? Math.floor(a / den) : 0, n = a - w * den, minus = t < 0 ? "−" : "";
      var size = hi - lo > 14 ? 10 : 14, tx = x(t);
      if (a % den === 0) { text(tx, 62, minus + a / den, 15, g); return; }
      text(tx, 58, String(n), size, g); text(tx, 60 + size, String(den), size, g);
      svg("path", { d: "M" + (tx - size * 0.55) + " 61h" + size * 1.1, stroke: "var(--ink)", "stroke-width": 1.5 }, g);
      if (minus || w) text(tx - size, 66, minus + (w || ""), size + 2, g);
    }
    svg("path", { d: "M20 38H320", stroke: "var(--ink)", "stroke-width": 3 }, s);
    for (var t = lo; t <= hi; t++) {
      var major = t % den === 0, end = t === lo || t === hi;
      svg("path", { d: "M" + x(t) + " " + (major ? 28 : 32) + "v" + (major ? 20 : 12), stroke: "var(--ink)", "stroke-width": major ? 3 : 1.5 }, s);
      if (skip.indexOf(t) >= 0) continue;
      if (mode === "all" || mode === "faint" && !end) label(t, mode === "faint");
      else if (mode === "faint" || mode === "ends" && end || mode === "wholes" && (major || end)) label(t, false);
    }
    var taken = {};
    (o.flags || []).forEach(function (f) {
      var fx = x(f.at), k = taken[f.at] = (taken[f.at] || 0) + 1, y = 30 - k * 20;
      svg("path", { d: "M" + fx + " 38V" + y, stroke: "var(--ink)", "stroke-width": 2 }, s);
      svg("path", { d: "M" + fx + " " + y + "h22l-5 8l5 8h-22z", fill: "var(--" + (f.colour || "yellow") + ")", stroke: "var(--ink)", "stroke-width": 1.5 }, s);
      if (f.text !== undefined) text(fx + 9, y + 12, f.text, 12, s);
    });
    var pin = null;
    if (o.marker !== false) { pin = svg("g", {}, s); svg("path", { d: "M0 36l-11 -16a13 13 0 1 1 22 0z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, pin); svg("circle", { cx: 0, cy: 12, r: 4, fill: "var(--paper)" }, pin); }
    function draw() { if (pin) pin.setAttribute("transform", "translate(" + x(at) + " 0)"); s.setAttribute("aria-label", (st.lang === "fr" ? "règle, repère au cran " : "ruler, marker on step ") + (at - lo)); }
    function set(t) { at = Math.min(hi, Math.max(lo, t)); draw(); }
    function move(d) { set(at + d); moved = true; if (o.onChange) o.onChange(at); }
    add(node, s); draw();
    if (pin) {
      var row = el("div", "row");
      [[-den, "⏪"], [-1, "◀"], [1, "▶"], [den, "⏩"]].forEach(function (b) {
        if (Math.abs(b[0]) > 1 && !o.jump) return;
        var key = btn("", b[1], function () { move(b[0]); }); key.setAttribute("aria-label", (b[0] < 0 ? "−" : "+") + Math.abs(b[0])); add(row, key);
      });
      add(node, row);
    }
    return { node: node, svg: s, value: function () { return moved ? at + "/" + den : null; }, at: function () { return at; }, set: set, move: move };
  }

  // Tap a card, then a place: ordering, ladders, washing lines, links. Tap a placed card to send it back.
  // o: { cards: [{id, text?, node?, label?}], places: number | [{label?, fixed?: cardId}], column?, onChange? }.
  // value() is the card ids in place order joined by ",", or null while a place is empty and a card still waits.
  function slots(o) {
    var places = typeof o.places === "number" ? Array.from({ length: o.places }, function () { return {}; }) : o.places;
    var at = places.map(function (p) { return p.fixed === undefined ? null : p.fixed; }), held = null, moved = false;
    var node = el("div", "slots"), tray = el("div", "row"), shelf = el("div", o.column ? "shelf column" : "shelf");
    var byId = function (id) { return o.cards.filter(function (c) { return c.id === id; })[0]; };
    function value() {
      var free = o.cards.filter(function (c) { return at.indexOf(c.id) < 0; }).length;
      if (!moved || free && at.indexOf(null) >= 0) return null;
      return at.filter(function (id) { return id !== null; }).join(",");
    }
    function face(c, onTap) {
      var b = btn("card", undefined, onTap);
      // A node can live in one place only, so it is moved along with its card.
      if (c.node) add(b, c.node);
      if (c.text !== undefined) add(b, rich(el("span"), c.text));
      b.setAttribute("aria-label", c.label || (c.text !== undefined ? spoken(c.text) : c.id));
      return b;
    }
    function changed() { moved = true; draw(); if (o.onChange) o.onChange(value()); }
    function draw() {
      tray.textContent = ""; shelf.textContent = "";
      o.cards.forEach(function (c) {
        if (at.indexOf(c.id) >= 0) return;
        var b = face(c, function () { held = held === c.id ? null : c.id; draw(); }); b.setAttribute("aria-pressed", held === c.id ? "true" : "false"); add(tray, b);
      });
      places.forEach(function (p, i) {
        var box = el("div", "slot");
        if (p.label !== undefined) add(box, rich(el("span", "tag"), p.label));
        if (at[i] !== null) { var placed = face(byId(at[i]), function () { if (held !== null) at[i] = held; else at[i] = null; held = null; changed(); }); if (p.fixed !== undefined) placed.disabled = true; add(box, placed); }
        else { var empty = btn("empty", "…", function () { if (held === null) return; at[i] = held; held = null; changed(); }); empty.setAttribute("aria-label", (st.lang === "fr" ? "place " : "place ") + (i + 1)); add(box, empty); }
        add(shelf, box);
      });
    }
    add(node, tray, shelf); draw();
    return { node: node, value: value, placed: function () { return at.slice(); } };
  }

  // A hundred square, filled column by column: tap a square, or use the buttons. value() is the count or null.
  function grid100(o) {
    var n = (o && o.start) || 0, moved = false, node = el("div", "hundred"), s = svg("svg", { viewBox: "-2 -2 204 204", role: "img" }), cells = [];
    for (var i = 0; i < 100; i++) {
      var c = svg("rect", { x: Math.floor(i / 10) * 20, y: (i % 10) * 20, width: 20, height: 20, stroke: "var(--ink)", "stroke-width": 1 }, s);
      (function (k) { c.onclick = function () { if (!st.paused) set(k + 1, true); }; })(i);
      cells.push(c);
    }
    function set(v, byChild) {
      n = Math.min(100, Math.max(0, v)); if (byChild) moved = true;
      cells.forEach(function (c2, i) { c2.setAttribute("fill", i < n ? "var(--miettou)" : "var(--paper)"); });
      s.setAttribute("aria-label", n + " / 100");
      if (byChild && o && o.onChange) o.onChange(n);
    }
    var row = el("div", "row");
    [-10, -1, 1, 10].forEach(function (d) { add(row, btn("", (d > 0 ? "+" : "−") + Math.abs(d), function () { set(n + d, true); })); });
    add(node, s, row); set(n);
    return { node: node, value: function () { return moved ? String(n) : null; }, set: set };
  }

  // A round wheel of equal (or weighted) parts. colors: array of colour names or "" for blank.
  function wheel(colors, onTap, weights) {
    var s = svg("svg", { viewBox: "-105 -105 210 210", class: "wheel", role: "group" });
    var w = weights || colors.map(function () { return 1; }), sum = w.reduce(function (a, b) { return a + b; }, 0), from = 0;
    colors.forEach(function (c, i) {
      var a0 = (from / sum) * 2 * Math.PI, a1 = ((from += w[i]) / sum) * 2 * Math.PI;
      var p = function (a) { return (100 * Math.sin(a)).toFixed(2) + " " + (-100 * Math.cos(a)).toFixed(2); };
      var path = svg("path", { d: "M0 0L" + p(a0) + "A100 100 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + p(a1) + "Z", fill: c ? "var(--" + c + ")" : "var(--paper)", "aria-label": (i + 1) + " " + (c ? t(c) : "") }, s);
      if (onTap) { path.setAttribute("tabindex", "0"); path.setAttribute("role", "button"); path.onclick = function () { if (!st.paused) onTap(i); }; path.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); path.onclick(); } }; }
      var mid = (a0 + a1) / 2;
      if (c) { var tx = svg("text", { x: (62 * Math.sin(mid)).toFixed(1), y: (-62 * Math.cos(mid) + 7).toFixed(1), "text-anchor": "middle", "font-size": 20, fill: "var(--paper)", "pointer-events": "none" }, s); tx.textContent = MARK[c]; }
    });
    return s;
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

  // A row of minus / value / plus.
  function stepper(label, min, max, start, step, onChange) {
    var v = start, row = el("div", "row"), out = el("span", "chip", String(v));
    function move(d) { v = Math.min(max, Math.max(min, v + d)); out.textContent = String(v); if (onChange) onChange(v); }
    var less = btn("", "−", function () { move(-step); }), more = btn("", "+", function () { move(step); });
    less.setAttribute("aria-label", label + " −"); more.setAttribute("aria-label", label + " +");
    add(row, el("span", "", label), less, out, more);
    return { node: row, value: function () { return v; } };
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

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; u.text = spoken(text); window.speechSynthesis.speak(u); } }

  // The bakery behind the opening and closing screens: awning, brick oven, loaves, a pizza with bobbing slices.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 200, cy: 66, r: 24 }, "glow");
    for (var i = 0; i < 10; i++) shape("path", { d: "M" + i * 40 + " 0h40v30q-20 22 -40 0z" }, i % 2 ? "paper" : "hot");
    // Brick oven, left, with three curls of steam.
    shape("path", { d: "M8 262V168q0 -52 56 -52t56 52v94z" }, "wood");
    o("path", { d: "M14 172h100M8 198h112M8 224h112M36 134v38M80 130v42M58 172v26M30 198v26M96 198v26", stroke: "var(--ink)", "stroke-width": 1.5, fill: "none" });
    shape("path", { d: "M36 252v-32q0 -24 28 -24t28 24v32z" }, "night");
    shape("path", { d: "M46 252q-4 -22 12 -30q-2 14 8 10q14 6 8 20z" }, "yellow");
    [44, 66, 88].forEach(function (x, k) { later(o("path", { class: "steam", d: "M" + x + " 112q-12 -14 0 -26t0 -26", fill: "none", stroke: "var(--paper)", "stroke-width": 6, "stroke-linecap": "round" }), k); });
    // Window shelf: round loaves and a cut pizza.
    shape("rect", { x: 270, y: 100, width: 122, height: 140, rx: 8 }, "soft");
    shape("rect", { x: 264, y: 160, width: 134, height: 10, rx: 3 }, "wood");
    [296, 330, 364].forEach(function (x) { shape("path", { d: "M" + (x - 15) + " 160q0 -28 15 -28t15 28z" }, "miettou"); o("path", { d: "M" + (x - 6) + " 142l5 6M" + (x + 3) + " 140l5 6", stroke: "var(--miettou-dark)", "stroke-width": 3, "stroke-linecap": "round" }); });
    for (var k = 0; k < 6; k++) {
      var a = (k / 6) * 2 * Math.PI, b = ((k + 1) / 6) * 2 * Math.PI, slice = later(o("g", { class: "tag" }), k);
      slice.setAttribute("class", "sway");
      shape("path", { d: "M331 208L" + (331 + 28 * Math.cos(a)).toFixed(1) + " " + (208 + 28 * Math.sin(a)).toFixed(1) + "A28 28 0 0 1 " + (331 + 28 * Math.cos(b)).toFixed(1) + " " + (208 + 28 * Math.sin(b)).toFixed(1) + "Z" }, k % 2 ? "yellow" : "accent", slice);
      o("circle", { cx: 331 + 17 * Math.cos((a + b) / 2), cy: 208 + 17 * Math.sin((a + b) / 2), r: 3.5, fill: "var(--red)" }, slice);
    }
    // Hanging wooden sign.
    o("path", { d: "M168 34v18M232 34v18", stroke: "var(--ink)", "stroke-width": 2 });
    shape("rect", { x: 156, y: 52, width: 88, height: 34, rx: 8 }, "wood");
    o("text", { x: 200, y: 76, "text-anchor": "middle", "font-size": 20 }).textContent = "🍞 🍕";
    o("path", { d: "M0 262Q200 236 400 262V300H0z", fill: "var(--ground)" });
    for (var c = 0; c < 10; c++) shape("rect", { x: 100 + c * 20, y: 264, width: 20, height: 14 }, c % 2 ? "paper" : "hot");
    var hop = o("g", { class: "hop" }), friend = miettou(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "◒"));
    var goal = el("div", "goal panel"), words = rich(el("p"), r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = miettou(""), check = btn("primary", ui("check"), judge);
    function tell(text) { rich(say, text); }
    function pose(p) { var f = miettou(p); foot.replaceChild(f, friend); friend = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { tell(ui("more")); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); tell(ui("again")); if (r.explain) { var w = r.explain(given); if (w) tell(w); } return; }
      over = true; check.disabled = true; pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); } else tone(200, 0.3);
      if (!ok && r.explain) r.explain(given);
      tell(ok ? (r.praise || ui("yes")) : ui("reveal") + " " + (r.solution || ""));
      if (r.celebrate) r.celebrate(ok);
      var item = { type: "item", competencyId: cfg.competency, questionId: r.id, correct: ok, attempts: tries, hintsUsed: 0, correctAnswer: ok ? String(given) : String(r.example), submittedAnswer: String(given), timeMs: Math.round(clock() - asked) };
      items.push(item); send(item);
      var next = btn("primary", ui("next"), function () { at++; if (at < TOTAL) show(); else finish(); });
      add(actions, next); next.focus();
    }
    add(actions, check); add(foot, friend, say);
    add(app, lights, goal, board, actions, foot);
    r.show(board, tell);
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, frac: frac, words: words, rich: rich, fracDial: fracDial, pizza: pizza, strip: strip, line: line, slots: slots, miettou: miettou, num: num, pad: pad, grid100: grid100, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
