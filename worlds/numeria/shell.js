/* global window, document, performance, parent, setTimeout */
// The Numeria lantern-path frame (shared by every Numeria game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "Every lantern is lit!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! A lantern lights up for Tizon.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Toutes les lanternes sont allumées !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Une lanterne s’allume pour Tizon.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
  };
  // Every colour has its own shape, so colour is never the only clue.
  var MARK = { red: "●", blue: "■", green: "▲", yellow: "★", purple: "◆" };
  var cfg, S, app, st = { lang: "en", seed: 1, tier: 1, paused: false, sound: false };
  var items = [], at = 0, begun = 0, ended = null, pausedFor = 0, pausedAt = 0, seen = {}, rand, audio, kid = false;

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

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Numbers on screen: English 3,070,400 and 0.75; French 3 070 400 (narrow no-break space) and 0,75; true minus.
  // num(v, places?). For years, or anything that is never grouped, write String(v).
  function fr() { return st.lang === "fr"; }
  function group(digits) { return digits.replace(/\B(?=(\d{3})+$)/g, fr() ? "\u202f" : ","); }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(Math.abs(v) * 1e6) / 1e6) : Math.abs(v).toFixed(places);
    var parts = text.split(".");
    return (v < 0 && Number(text) !== 0 ? "\u2212" : "") + group(parts[0]) + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : "");
  }

  // A whole number in words, up to 999 999 999 999, in the current language.
  var EN_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  var EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  var FR_ONES = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf".split(" ");
  var FR_TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
  function enBelow1000(n) {
    var out = [], h = Math.floor(n / 100), r = n % 100;
    if (h) out.push(EN_ONES[h] + " hundred");
    if (r) out.push((h ? "and " : "") + (r < 20 ? EN_ONES[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? "-" + EN_ONES[r % 10] : "")));
    return out.join(" ");
  }
  function frBelow100(n, last) {
    if (n < 20) return FR_ONES[n];
    if (n < 70) { var u = n % 10, ten = FR_TENS[Math.floor(n / 10)]; return u === 0 ? ten : u === 1 ? ten + " et un" : ten + "-" + FR_ONES[u]; }
    if (n < 80) return n === 71 ? "soixante et onze" : "soixante-" + FR_ONES[n - 60];
    if (n === 80) return last ? "quatre-vingts" : "quatre-vingt";
    return "quatre-vingt-" + FR_ONES[n - 80];
  }
  function frBelow1000(n, last) {
    var out = [], h = Math.floor(n / 100), r = n % 100;
    if (h) out.push(h === 1 ? "cent" : FR_ONES[h] + " cent" + (r === 0 && last ? "s" : ""));
    if (r) out.push(frBelow100(r, last));
    return out.join(" ");
  }
  function words(n) {
    if (n < 0) return (fr() ? "moins " : "minus ") + words(-n);
    if (n === 0) return fr() ? "zéro" : "zero";
    var g = [Math.floor(n / 1e9), Math.floor(n / 1e6) % 1000, Math.floor(n / 1000) % 1000, n % 1000], out = [];
    if (!fr()) {
      ["billion", "million", "thousand", ""].forEach(function (s, i) { if (g[i]) out.push(enBelow1000(g[i]) + (s ? " " + s : "")); });
      return out.join(" ");
    }
    if (g[0]) out.push(frBelow1000(g[0], false) + " milliard" + (g[0] > 1 ? "s" : ""));
    if (g[1]) out.push(frBelow1000(g[1], false) + " million" + (g[1] > 1 ? "s" : ""));
    if (g[2]) out.push(g[2] === 1 ? "mille" : frBelow1000(g[2], false) + " mille");
    if (g[3]) out.push(frBelow1000(g[3], true));
    return out.join(" ");
  }
  // 1st 2nd 3rd 11th; French 1er, 1re (feminine), 2e.
  function ord(n, feminine) {
    if (fr()) return num(n) + (n === 1 ? (feminine ? "re" : "er") : "e");
    var t10 = n % 10, t100 = n % 100;
    return num(n) + (t10 === 1 && t100 !== 11 ? "st" : t10 === 2 && t100 !== 12 ? "nd" : t10 === 3 && t100 !== 13 ? "rd" : "th");
  }

  // A number pad. value() is a point-decimal string ("-12.5", ASCII minus) or null. o: { minus, decimal,
  // thousands (a 000 key), max (digits, default 10) }.
  function pad(onChange, o) {
    o = o || {};
    var typed = "", neg = false, node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function value() { return typed === "" ? null : (neg ? "-" : "") + typed.replace(/\.$/, ""); }
    function draw() {
      var parts = typed.split(".");
      out.textContent = (neg ? "\u2212" : "") + (typed === "" ? "?" : group(parts[0]) + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : ""));
      if (onChange) onChange(value());
    }
    function press(k) {
      var size = typed.replace(".", "").length, max = o.max || 10;
      if (k === "⌫") { if (typed) typed = typed.slice(0, -1); else neg = false; }
      else if (k === "−") neg = !neg;
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (k === "000") { if (typed && typed !== "0" && typed.indexOf(".") < 0 && size + 3 <= max) typed += k; }
      else if (size < max) typed = typed === "0" ? k : typed + k;
      draw();
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", o.minus && "−", o.decimal && ".", o.thousands && "000", "⌫"].forEach(function (k) {
      if (!k) return;
      var b = btn("key", k === "." && fr() ? "," : k, function () { press(k); });
      if (k === "⌫") b.setAttribute("aria-label", fr() ? "Effacer" : "Erase");
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; neg = false; draw(); } };
  }

  // A number line with a marker moved by buttons; the marker's value is never written. o: { min, max, step, big?,
  // tick? (spacing of drawn ticks, default step), label?(v) -> text or "" (default: the two ends), marks?: [{at,
  // text}], start?, vertical?, onChange? }. value() is the marker as a point-decimal string, or null until moved.
  function numberLine(o) {
    var clean = function (v) { return Math.round(v * 1e6) / 1e6; };
    var v = o.start === undefined ? o.min : o.start, moved = false, up = !!o.vertical, tick = o.tick || o.step, ticks = Math.round((o.max - o.min) / tick);
    var node = el("div", up ? "line tall" : "line"), s = svg("svg", { viewBox: up ? "0 0 120 300" : "0 0 340 74", role: "img", "aria-label": fr() ? "Droite graduée" : "Number line" });
    var at = function (x) { var r = (x - o.min) / (o.max - o.min); return up ? 284 - r * 268 : 16 + r * 308; };
    var label = o.label || function (x) { return x === o.min || x === o.max ? num(x) : ""; };
    function seg(d, w) { svg("path", { d: d, stroke: "var(--ink)", "stroke-width": w, fill: "none" }, s); }
    seg(up ? "M60 16V284" : "M16 38H324", 3);
    for (var i = 0; i <= ticks; i++) {
      var x = clean(o.min + i * tick), p = at(x), text = label(x), major = text !== "";
      seg(up ? "M" + (major ? 50 : 55) + " " + p + "h" + (major ? 20 : 10) : "M" + p + " " + (major ? 30 : 34) + "v" + (major ? 16 : 8), major ? 2 : 1);
      if (major) write(s, up ? 26 : p, up ? p + 4 : 62, text, 12);
    }
    (o.marks || []).forEach(function (m) {
      var p = at(m.at);
      svg("circle", { cx: up ? 60 : p, cy: up ? p : 38, r: 5, fill: "var(--purple)" }, s);
      write(s, up ? 98 : p, up ? p + 4 : 73, m.text, 12);
    });
    var pin = svg("path", { d: up ? "M58 0l22-10v20z" : "M0 36l-10-20h20z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    function draw() { pin.setAttribute("transform", up ? "translate(0 " + at(v) + ")" : "translate(" + at(v) + " 0)"); }
    function move(d) { v = Math.min(o.max, Math.max(o.min, clean(v + d))); moved = true; draw(); if (o.onChange) o.onChange(v); }
    var row = el("div", "row");
    [[-(o.big || 0), up ? "⏬" : "⏪"], [-o.step, up ? "▼" : "◀"], [o.step, up ? "▲" : "▶"], [o.big || 0, up ? "⏫" : "⏩"]].forEach(function (b) {
      if (!b[0]) return;
      var key = btn("", b[1], function () { move(b[0]); });
      key.setAttribute("aria-label", (b[0] < 0 ? "\u2212" : "+") + num(Math.abs(b[0]))); add(row, key);
    });
    add(node, s, row); draw();
    return { node: node, value: function () { return moved ? String(v) : null; }, set: function (x) { v = x; draw(); } };
  }

  // Base-ten blocks. o: { thousands, hundreds, tens, ones, label? }. Returns a wrapping row of drawings.
  function blocks(o) {
    var node = el("div", "blocks");
    if (o.label) { node.setAttribute("role", "img"); node.setAttribute("aria-label", o.label); }
    function piece(w, h, fill, lines, top) {
      var s = svg("svg", { viewBox: "-1 -1 " + (w + 2) + " " + (h + 2), width: w + 2, height: h + 2, "aria-hidden": "true" }, node);
      var look = { fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 1.2 };
      if (top) svg("path", Object.assign({ d: "M0 10L10 0H" + w + "V" + (h - 10) + "L" + (w - 10) + " " + h + "V10ZM" + (w - 10) + " 10L" + w + " 0M0 10" }, look), s);
      svg("rect", Object.assign({ x: 0, y: top ? 10 : 0, width: top ? w - 10 : w, height: top ? h - 10 : h }, look), s);
      if (lines) svg("path", { d: lines, stroke: "var(--ink)", "stroke-width": 0.5, fill: "none" }, s);
    }
    var grid = "", cube = "", rod = "";
    for (var k = 4; k < 40; k += 4) { grid += "M" + k + " 0v40M0 " + k + "h40"; cube += "M" + k + " 10v40M0 " + (k + 10) + "h40"; rod += "M0 " + k + "h6"; }
    for (var a = 0; a < (o.thousands || 0); a++) piece(50, 50, "purple", cube, true);
    for (var b = 0; b < (o.hundreds || 0); b++) piece(40, 40, "soft", grid);
    for (var c = 0; c < (o.tens || 0); c++) piece(6, 40, "glow", rod);
    for (var d = 0; d < (o.ones || 0); d++) piece(7, 7, "accent");
    return node;
  }

  // A quantity to see. layout: "row" (rows of five, default), "die" (two dice above 6), "fingers" (1 to 10),
  // "frame" (ten-frames), "scatter" (seeded). o: { label?, scale? }. Without a label it is hidden from readers.
  function dots(n, layout, o) {
    o = o || {};
    var w = 110, h = 24, s = svg("svg", { class: "dots" });
    function dot(x, y, r) { svg("circle", { cx: x, cy: y, r: r || 8, fill: "var(--ink)" }, s); }
    function box(x, y, bw, bh) { svg("rect", { x: x, y: y, width: bw, height: bh, rx: 5, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 }, s); }
    if (layout === "die") {
      var faces = n > 6 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
      w = faces.length * 76 - 4; h = 72;
      faces.forEach(function (f, k) {
        var x = k * 76; box(x + 1, 1, 70, 70);
        [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][f].forEach(function (c) { dot(x + 18 + (c % 3) * 18, 18 + Math.floor(c / 3) * 18, 7); });
      });
    } else if (layout === "fingers") {
      var hands = n > 5 ? [5, n - 5] : [n];
      w = hands.length * 90; h = 100;
      hands.forEach(function (up, k) {
        var x = k * 90, skin = { fill: "var(--ground)", stroke: "var(--ink)", "stroke-width": 2 };
        for (var i = 0; i < 5; i++) svg("rect", Object.assign({ x: x + 8 + i * 15, y: i < up ? (i === 0 || i === 4 ? 24 : 8) : 52, width: 13, height: i < up ? 60 : 30, rx: 6.5 }, skin), s);
        svg("rect", Object.assign({ x: x + 8, y: 60, width: 73, height: 38, rx: 16 }, skin), s);
      });
    } else if (layout === "frame") {
      var frames = Math.max(1, Math.ceil(n / 10));
      w = frames * 160; h = 66;
      for (var f = 0; f < frames; f++) for (var c = 0; c < 10; c++) {
        var cx = f * 160 + 2 + (c % 5) * 30, cy = 2 + Math.floor(c / 5) * 30;
        box(cx, cy, 30, 30); if (f * 10 + c < n) dot(cx + 15, cy + 15, 10);
      }
    } else if (layout === "scatter") {
      w = 150; h = 100;
      var cells = []; for (var q = 0; q < Math.max(12, n); q++) cells.push(q);
      var cols = Math.ceil(Math.sqrt(cells.length * 1.5)), rows = Math.ceil(cells.length / cols);
      shuffle(cells).slice(0, n).forEach(function (q) { dot((q % cols + 0.5) * (w / cols) + int(-3, 3), (Math.floor(q / cols) + 0.5) * (h / rows) + int(-3, 3), 8); });
    } else {
      h = Math.max(1, Math.ceil(n / 5)) * 22;
      for (var i = 0; i < n; i++) dot(11 + (i % 5) * 22, 11 + Math.floor(i / 5) * 22);
    }
    var k = o.scale || 1;
    s.setAttribute("viewBox", "0 0 " + w + " " + h); s.setAttribute("width", w * k); s.setAttribute("height", h * k);
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); } else s.setAttribute("aria-hidden", "true");
    return s;
  }

  // The reward lantern: lit or dim.
  function lantern(on) {
    var s = svg("svg", { viewBox: "0 0 24 32", class: "lantern" + (on ? " on" : ""), "aria-hidden": "true" });
    var ink = { stroke: "var(--ink)", "stroke-width": 2 };
    svg("path", Object.assign({ d: "M8 7Q12 0 16 7", fill: "none" }, ink), s);
    svg("path", Object.assign({ d: "M6 7h12l3 6-3 14H6L3 13Z", fill: on ? "var(--glow)" : "var(--paper)" }, ink), s);
    svg("path", Object.assign({ d: "M5 28h14v3H5z", fill: "var(--wood)" }, ink), s);
    if (on) svg("path", { d: "M12 12q5 6 0 11q-5-5 0-11z", fill: "var(--hot)" }, s);
    return s;
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  // Tizon, the fire sheep: the same shapes as the friend on the app's cards. Colours are theme classes.
  function tizon(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var all = svg("g", { transform: "translate(60 100) scale(1.35)" }, s), body = svg("g", { class: "body" }, all);
    function o(tag, a, to) { return svg(tag, a, to || body); }
    function circle(c, cls) { o("circle", { cx: c[0], cy: c[1], r: c[2], class: cls }); }
    [[30, -34, 0.95], [6, -44, 0.55]].forEach(function (f) {
      var at = o("g", { transform: "translate(" + f[0] + " " + f[1] + ") scale(" + f[2] * (pose === "shrug" ? 0.6 : 1) + ")" }), flame = o("g", { class: "flame" }, at);
      o("path", { d: "M0 0C-12-2-11-14-5-20-5-14-1-15 1-27 10-18 14-4 0 0Z", class: "tz-flame" }, flame);
      o("path", { d: "M0-1C-6-3-5-9 0-14 5-9 6-3 0-1Z", class: "tz-flame2" }, flame);
    });
    [-20, -9, 8, 18].forEach(function (x) { o("rect", { x: x, y: -18, width: 8, height: 18, rx: 3, class: "tz-ink" }); });
    [[-12, -28, 14], [2, -36, 15], [18, -31, 15], [4, -22, 16], [-10, -20, 11], [23, -21, 11]].forEach(function (c) { circle(c, "tz-wool"); });
    [[20, -25, 11], [11, -17, 9]].forEach(function (c) { circle(c, "tz-shade"); });
    var head = o("g", pose === "shrug" ? { transform: "rotate(6 -20 -43)" } : {});
    o("ellipse", { cx: -20, cy: -43, rx: 16, ry: 15, class: "tz-head" }, head);
    o("path", { d: "M-14-57C0-54 0-30-13-28-8-36-8-49-14-57Z", class: "tz-brow" }, head);
    o("path", { d: "M-28-54C-38-58-42-48-36-44M-10-56C0-62 8-54 2-47", class: "tz-horn", "stroke-width": 6, "stroke-linecap": "round" }, head);
    [-26, -13].forEach(function (x) { o("ellipse", { cx: x, cy: -44, rx: 4.5, ry: 5.2, class: "tz-ink" }, head); o("circle", { cx: x - 1.35, cy: -45.8, r: 1.6, class: "tz-glint" }, head); });
    o("path", { d: pose === "shrug" ? "M-25-31q5-5 10 0" : "M-25-34q5 5 10 0", class: "tz-mouth", "stroke-width": 2.4, "stroke-linecap": "round" }, head);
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

  // Cards put in order: tap a card to send it to the first empty place, tap it there to take it back. o: { slots?
  // (default: one per card), onChange? }. value() is "id,id,..." once every place is filled, else null.
  function order(cards, o) {
    o = o || {};
    var slots = [], node = el("div", "order"), shelf = el("div", "row"), tray = el("div", "row");
    for (var i = 0; i < (o.slots || cards.length); i++) slots.push(null);
    function value() { return slots.indexOf(null) < 0 ? slots.map(function (c) { return c.id; }).join(",") : null; }
    function face(c, onclick) {
      var b = btn("card", undefined, onclick);
      if (c.pic !== undefined) add(b, typeof c.pic === "string" ? el("span", "pic", c.pic) : c.pic);
      if (c.text !== undefined) add(b, el("span", "", c.text));
      if (c.label) b.setAttribute("aria-label", c.label);
      return b;
    }
    function put(to, c) { slots[to] = c; draw(); if (o.onChange) o.onChange(value()); }
    function draw() {
      shelf.textContent = ""; tray.textContent = "";
      slots.forEach(function (c, i) { add(shelf, c ? face(c, function () { put(i, null); }) : el("span", "slot", num(i + 1))); });
      cards.forEach(function (c) { if (slots.indexOf(c) < 0) add(tray, face(c, function () { var at = slots.indexOf(null); if (at >= 0) put(at, c); })); });
    }
    add(node, shelf, tray); draw();
    return { node: node, value: value };
  }

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // Count objects one after another (the slow replay after a wrong answer): each gets its number, said aloud when
  // sound is on. HTML elements only. With reduced motion they are all numbered at once.
  function count(nodes) {
    Array.prototype.forEach.call(nodes, function (node, i) {
      function mark() { node.setAttribute("data-n", num(i + 1)); node.classList.add("counted"); if (st.sound) speak(words(i + 1)); }
      if (document.body.classList.contains("rm")) { node.setAttribute("data-n", num(i + 1)); node.classList.add("counted"); }
      else setTimeout(function () { if (node.isConnected) mark(); }, i * 650);
    });
  }

  // The toy village, the stone bridge and the lanterns behind the opening and closing screens.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; if (!a["stroke-width"]) a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 350, cy: 42, r: 24 }, "glow");
    [[88, 40], [228, 28]].forEach(function (p, i) {
      shape("path", { d: "M" + p[0] + " " + p[1] + "q4-18 22-12q14-14 28 2q18-2 16 14h-64q-12 0-2-4z" }, "paper", later(o("g", { class: "cloud" }), i));
    });
    // The toy village, with number plates on the doors.
    [[8, 188, "red", 1], [62, 204, "blue", 2]].forEach(function (h) {
      shape("rect", { x: h[0], y: h[1], width: 46, height: 250 - h[1] }, "paper");
      shape("path", { d: "M" + (h[0] - 7) + " " + h[1] + "l30-32 30 32z" }, h[2]);
      shape("rect", { x: h[0] + 13, y: 222, width: 20, height: 28, rx: 9 }, "wood");
      shape("rect", { x: h[0] + 16, y: 207, width: 14, height: 13, rx: 3 }, "glow");
      write(s, h[0] + 23, 217, String(h[3]), 11);
    });
    o("path", { d: "M0 250Q200 232 400 250V300H0z", fill: "var(--ground)" });
    o("path", { d: "M0 272q50-12 100 0t100 0t100 0t100 0v28H0z", fill: "var(--blue)", opacity: 0.55 });
    shape("path", { d: "M96 280Q200 208 304 280H276Q266 254 246 280H222Q200 248 178 280H154Q134 254 124 280Z" }, "soft");
    // Lanterns swaying on poles.
    [[322, 130], [370, 154]].forEach(function (p, i) {
      o("path", { d: "M" + (p[0] + 14) + " 262V" + p[1] + "h-14", fill: "none", stroke: "var(--wood)", "stroke-width": 5, "stroke-linecap": "round" });
      var lamp = later(o("g", { class: "lamp" }), i), l = lantern(true);
      l.setAttribute("x", p[0] - 14); l.setAttribute("y", p[1]); l.setAttribute("width", 28); l.setAttribute("height", 37); lamp.appendChild(l);
    });
    [[46, 88, "red", 1], [96, 122, "green", 2], [292, 82, "purple", 3]].forEach(function (b, i) {
      var g = later(o("g", { class: "note" }), i);
      o("path", { d: "M" + b[0] + " " + (b[1] + 20) + "q8 14 0 30", fill: "none", stroke: "var(--ink)", "stroke-width": 1.5 }, g);
      shape("ellipse", { cx: b[0], cy: b[1], rx: 17, ry: 21 }, b[2], g);
      write(g, b[0], b[1] + 6, String(b[3]), 17, "paper");
    });
    var hop = o("g", { class: "hop" }), friend = tizon(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, lantern(i < at));
    var goal = el("div", kid ? "goal panel kid" : "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = tizon(""), check = btn("primary", (kid ? "✔ " : "") + ui("check"), judge);
    function pose(p) { var f = tizon(p); foot.replaceChild(f, friend); friend = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { say.textContent = ui("more"); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); say.textContent = ui("again"); if (r.explain) { var w = r.explain(given); if (w) say.textContent = w; } return; }
      over = true; check.disabled = true; pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); lights.replaceChild(lantern(true), lights.children[at]); } else tone(200, 0.3);
      if (!ok && r.explain) r.explain(given);
      say.textContent = ok ? (r.praise || ui("yes")) : ui("reveal") + " " + (r.solution || "");
      if (r.celebrate) r.celebrate(ok);
      var item = { type: "item", competencyId: r.competency || cfg.competency, questionId: r.id, correct: ok, attempts: tries, hintsUsed: 0, correctAnswer: ok ? String(given) : String(r.example), submittedAnswer: String(given), timeMs: Math.round(clock() - asked) };
      items.push(item); send(item);
      var next = btn("primary", (kid ? "▶ " : "") + ui("next"), function () { at++; if (at < TOTAL) show(); else finish(); });
      add(actions, next); next.focus();
    }
    add(actions, check); add(foot, friend, say);
    add(app, lights, goal, board, actions, foot);
    r.show(board, function (text) { say.textContent = text; });
    // Counting Creek (K) plays without reading: the goal is said when the round opens.
    if (st.sound && (kid || r.voice)) speak(r.goal);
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
    var theme = document.getElementById("world-theme"); kid = !!theme && theme.getAttribute("data-variant") === "k";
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, order: order, stepper: stepper, choice: choice, bar: bar, level: level, num: num, words: words, ord: ord, say: speak, pad: pad, numberLine: numberLine, blocks: blocks, dots: dots, lantern: lantern, count: count, tizon: tizon, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
