/* global window, document, performance, parent, setTimeout */
// The Zoomia space-race frame (shared by every Zoomia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(tier, roundIndex) }) and only draws its own round. It talks to the app by messages only.
// No countdown and no time limit: nothing moves out of reach.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "Mission complete!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Zwip zooms ahead.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Mission accomplie !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Zwip file en avant.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Zwip, the lightning beetle: the same shapes as the friend on the app's cards. Sparks flash when happy.
  function zwip(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(1.2)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    function line(d, colour, width) { o("path", { d: d, fill: "none", stroke: "var(--" + (colour || "ink") + ")", "stroke-width": width || 4, "stroke-linecap": "round", "stroke-linejoin": "round" }); }
    function shape(tag, a, fill) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; a["stroke-width"] = 2; return o(tag, a); }
    ["M-8-34C-26-56-48-48-46-34-44-22-22-20-8-26Z", "M8-34C26-56 48-48 46-34 44-22 22-20 8-26Z"].forEach(function (d) { shape("path", { d: d }, "zwip-wing"); });
    line("M-15-6L-25 0M15-6L25 0M-21-15L-33-10M21-15L33-10");
    shape("ellipse", { cx: 0, cy: -21, rx: 22, ry: 21 }, "zwip");
    o("path", { d: "M2-42C28-40 28-2 2 0Z", fill: "var(--zwip-dark)" });
    shape("path", { d: "M5-36L-11-17H-2L-7-2 12-23H3Z" }, "zwip-spark");
    shape("ellipse", { cx: 0, cy: -46, rx: 17, ry: 13 }, "zwip-head");
    line("M-8-57L-18-64-10-66-14-71M8-57L18-64 10-66 14-71", "zwip-feeler", 5);
    var low = pose === "shrug" ? 1.5 : 0;
    [-1, 1].forEach(function (side) {
      o("ellipse", { cx: 7 * side, cy: -47 + low, rx: 7, ry: 8, fill: "var(--paper)" });
      o("ellipse", { cx: 6 * side, cy: -46 + low, rx: 4, ry: 4.6, fill: "var(--ink)" });
      o("circle", { cx: 6 * side - 1.4, cy: -48 + low, r: 1.4, fill: "var(--paper)" });
    });
    line(pose === "shrug" ? "M-4 -34q4 -4 8 0" : "M-4 -36q4 4 8 0", "paper", 2.4);
    if (pose === "happy") {
      var zap = o("g", { class: "zap" });
      [[-44, -52], [44, -54], [-46, -14], [46, -16]].forEach(function (p) {
        o("path", { d: "M" + p[0] + " " + (p[1] - 9) + "l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z", fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 1.5 }, zap);
      });
    }
    return s;
  }

  // Numbers as the child writes them: decimal comma and spaced thousands in French, thousands commas
  // in English (21,000). Answers, examples and ids stay point-form strings; only the screen is localised.
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    var parts = text.split("."), fr = st.lang === "fr";
    if (parts[0].replace("-", "").length > 3) parts[0] = parts[0].replace(/\B(?=(\d{3})+$)/g, fr ? "\u00a0" : ",");
    return parts[0] + (parts[1] !== undefined ? (fr ? "," : ".") + parts[1] : "");
  }
  // Whole amounts have no cents: $20 / 20 $.
  function money(v) { var s = num(v, Math.round(v * 100) % 100 === 0 ? 0 : 2); return st.lang === "fr" ? s + "\u00a0$" : "$" + s; }
  function pct(v) { return num(v) + (st.lang === "fr" ? "\u00a0%" : "%"); }

  // Difficulty of round n (0-9). The app starts a game at tier 3, so a tier 3 run climbs 1, 2, 3; lower tiers stay put.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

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

  function round(v) { return Math.round(v * 1000) / 1000; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function write(parentNode, x, y, text, size, anchor) { var e = svg("text", { x: x, y: y, "text-anchor": anchor || "middle", "font-size": size || 12, "font-weight": 700, fill: "var(--ink)" }, parentNode); e.textContent = text; return e; }

  // A minus / value / plus dial with a small and a big step. step is a number (big = 10 x) or [small, big]; a big step
  // wider than the range is left out. value() is the number as a string, or null until the child has moved it.
  function dial(label, min, max, start, step, onChange) {
    var small = Array.isArray(step) ? step[0] : step || 1, big = Array.isArray(step) ? step[1] : small * 10;
    var v = start, moved = false, node = el("div", "dial"), row = el("div", "row"), out = el("output", "chip screen", num(v));
    function move(d) { v = round(clamp(v + d, min, max)); moved = true; out.textContent = num(v); if (onChange) onChange(v); }
    function key(d) {
      var sign = d > 0 ? "+" : "−", b = btn("step", sign + num(Math.abs(d)), function () { move(d); });
      b.setAttribute("aria-label", (label ? label + " " : "") + sign + num(Math.abs(d))); return b;
    }
    var wide = big && big <= max - min;
    add(row, wide ? key(-big) : null, key(-small), out, key(small), wide ? key(big) : null);
    add(node, label ? el("span", "tag", label) : null, row);
    return { node: node, value: function () { return moved ? String(v) : null; }, get: function () { return v; }, set: function (x) { v = x; out.textContent = num(v); } };
  }

  // A number line with a marker moved by − / + buttons. o: { min, max, step? (1), big? (second jump), labelEvery?
  // (step), start? (min), marks?: [{at, text}], fixed? (true = a picture only, no buttons or marker), onChange?(value) }.
  // value() is the marker's number as a string, or null until it has been moved. arc(from, to, text, colour) draws a
  // hop above the line (to show the maths); clear() removes the hops.
  function numberLine(o) {
    var step = o.step || 1, steps = Math.round((o.max - o.min) / step), at = o.start === undefined ? 0 : Math.round((o.start - o.min) / step), moved = false;
    var every = Math.max(1, Math.round((o.labelEvery || step) / step));
    var node = el("div", "line"), s = svg("svg", { viewBox: "0 0 340 78", role: "img" }), x = function (i) { return 18 + (i / steps) * 304; };
    var xv = function (v) { return x((v - o.min) / step); };
    var at2 = function (i) { return round(o.min + i * step); };
    svg("path", { d: "M18 42H322", stroke: "var(--ink)", "stroke-width": 3 }, s);
    for (var i = 0; i <= steps; i++) {
      var major = i % every === 0;
      svg("path", { d: "M" + x(i) + " " + (major ? 34 : 38) + "v" + (major ? 16 : 8), stroke: "var(--ink)", "stroke-width": major ? 2 : 1 }, s);
      if (major) write(s, x(i), 64, num(at2(i)), 12);
    }
    (o.marks || []).forEach(function (mk) {
      svg("circle", { cx: xv(mk.at), cy: 42, r: 5, fill: "var(--purple)" }, s);
      if (mk.text !== undefined) write(s, xv(mk.at), 76, mk.text, 12);
    });
    var hops = svg("g", {}, s);
    var pin = o.fixed ? null : svg("path", { d: "M0 40l-10-20h20z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    function draw() { if (pin) pin.setAttribute("transform", "translate(" + x(at) + " 0)"); s.setAttribute("aria-label", pin ? num(at2(at)) : num(o.min) + " … " + num(o.max)); }
    function move(d) { at = clamp(at + d, 0, steps); moved = true; draw(); if (o.onChange) o.onChange(at2(at)); }
    add(node, s);
    if (!o.fixed) {
      var row = el("div", "row"), big = o.big ? Math.round(o.big / step) : 0;
      [[-big, "⏪"], [-1, "◀"], [1, "▶"], [big, "⏩"]].forEach(function (b) {
        if (!b[0]) return;
        var k = btn("", b[1], function () { move(b[0]); }); k.setAttribute("aria-label", (b[0] > 0 ? "+" : "−") + num(Math.abs(b[0]) * step)); add(row, k);
      });
      add(node, row);
    }
    draw();
    return {
      node: node, svg: s, x: xv, value: function () { return moved ? String(at2(at)) : null; }, get: function () { return at2(at); },
      set: function (v) { at = Math.round((v - o.min) / step); draw(); },
      arc: function (from, to, text, colour) {
        var a = xv(from), b = xv(to);
        svg("path", { d: "M" + a + " 40Q" + (a + b) / 2 + " 4 " + b + " 40", fill: "none", stroke: "var(--" + (colour || "hot") + ")", "stroke-width": 3 }, hops);
        if (text !== undefined) write(hops, (a + b) / 2, 16, text, 13);
      },
      clear: function () { hops.textContent = ""; }
    };
  }

  // A picture of a whole number as flats (100), rods (10) and unit cubes.
  function tens(n) {
    var flats = Math.floor(n / 100), rods = Math.floor((n % 100) / 10), ones = n % 10, node = el("div", "tens");
    node.setAttribute("role", "img"); node.setAttribute("aria-label", num(n));
    function block(w, h, fill, cols, rows) {
      var s = svg("svg", { width: w * 6 + 2, height: h * 6 + 2, viewBox: "-1 -1 " + (w * 6 + 2) + " " + (h * 6 + 2), "aria-hidden": "true" });
      svg("rect", { width: cols * 6, height: rows * 6, fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 1.5 }, s);
      var d = "";
      for (var i = 1; i < cols; i++) d += "M" + i * 6 + " 0v" + rows * 6;
      for (var j = 1; j < rows; j++) d += "M0 " + j * 6 + "h" + cols * 6;
      if (d) svg("path", { d: d, stroke: "var(--ink)", "stroke-width": 0.6 }, s);
      return s;
    }
    var i;
    for (i = 0; i < flats; i++) add(node, block(10, 10, "green", 10, 10));
    for (i = 0; i < rods; i++) add(node, block(1, 10, "blue", 1, 10));
    if (ones) { var box = el("div", "units"); for (i = 0; i < ones; i++) add(box, block(1, 1, "yellow", 1, 1)); add(node, box); }
    return node;
  }

  // A dot array that appears row by row (all at once with reduced motion). Every second block of five columns and rows
  // changes shape and colour, so the groups can be counted.
  function array(rows, cols) {
    var s = svg("svg", { viewBox: "0 0 " + cols * 20 + " " + rows * 20, class: "array", role: "img", "aria-label": rows + " × " + cols });
    s.style.width = Math.min(300, cols * 26) + "px";
    for (var r = 0; r < rows; r++) {
      var g = svg("g", { class: "arow" }, s); g.style.animationDelay = r * 0.18 + "s";
      for (var c = 0; c < cols; c++) {
        var odd = (Math.floor(r / 5) + Math.floor(c / 5)) % 2, x = c * 20 + 10, y = r * 20 + 10;
        if (odd) svg("rect", { x: x - 6, y: y - 6, width: 12, height: 12, fill: "var(--blue)" }, g);
        else svg("circle", { cx: x, cy: y, r: 7, fill: "var(--red)" }, g);
      }
    }
    return s;
  }

  // Cards switched on and off (all that match). cards: [{id, text?, node?, label?}]. value() is the chosen ids in card
  // order joined by ",", or null while none is chosen.
  function many(cards, onChange) {
    var on = {}, row = el("div", "row");
    function value() { var out = cards.filter(function (c) { return on[c.id]; }).map(function (c) { return c.id; }); return out.length ? out.join(",") : null; }
    cards.forEach(function (c) {
      var b = btn("card", undefined, function () { on[c.id] = !on[c.id]; b.setAttribute("aria-pressed", on[c.id] ? "true" : "false"); if (onChange) onChange(value()); });
      if (c.node) add(b, c.node);
      if (c.text !== undefined) add(b, el("span", "", c.text));
      if (c.label) b.setAttribute("aria-label", c.label);
      b.setAttribute("aria-pressed", "false"); add(row, b);
    });
    return { node: row, value: value };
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
      if (c.text !== undefined) add(b, el("span", "", c.text));
      b.setAttribute("aria-label", c.label || (c.text !== undefined ? c.text : c.id));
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
        if (p.label !== undefined) add(box, el("span", "tag", p.label));
        if (at[i] !== null) { var placed = face(byId(at[i]), function () { if (held !== null) at[i] = held; else at[i] = null; held = null; changed(); }); if (p.fixed !== undefined) placed.disabled = true; add(box, placed); }
        else { var empty = btn("empty", "…", function () { if (held === null) return; at[i] = held; held = null; changed(); }); empty.setAttribute("aria-label", "place " + (i + 1)); add(box, empty); }
        add(shelf, box);
      });
    }
    add(node, tray, shelf); draw();
    return { node: node, value: value, placed: function () { return at.slice(); } };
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

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The space race behind the opening and closing screens: stars, ringed planet, streaks, rocket, boost pads, comet.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; a["stroke-width"] = 2; return o(tag, a, to); }
    function star(x, y, r, to) { return shape("path", { d: "M" + x + " " + (y - r) + "l" + r * 0.3 + " " + r * 0.7 + " " + r * 0.7 + " " + r * 0.3 + " " + -r * 0.7 + " " + r * 0.3 + " " + -r * 0.3 + " " + r * 0.7 + " " + -r * 0.3 + " " + -r * 0.7 + " " + -r * 0.7 + " " + -r * 0.3 + " " + r * 0.7 + " " + -r * 0.3 + "z" }, "glow", to); }
    [[36, 34], [112, 62], [176, 24], [252, 52], [372, 30], [352, 108]].forEach(function (p, k) { later(star(p[0], p[1], 10), k).setAttribute("class", "twinkle"); });
    shape("circle", { cx: 310, cy: 66, r: 26 }, "purple");
    o("ellipse", { cx: 310, cy: 66, rx: 44, ry: 11, fill: "none", stroke: "var(--ink)", "stroke-width": 3, transform: "rotate(-18 310 66)" });
    [[130, 100], [210, 92]].forEach(function (p, k) { later(o("path", { class: "streak", d: "M" + p[0] + " " + p[1] + "h64", stroke: "var(--paper)", "stroke-width": 6, "stroke-linecap": "round" }), k * 3); });
    shape("rect", { x: -4, y: 254, width: 408, height: 50 }, "ground");
    // Rocket on its pad, left.
    shape("rect", { x: 26, y: 240, width: 76, height: 16, rx: 4 }, "wood");
    var ship = o("g", { class: "ship" });
    var flame = shape("path", { d: "M52 224q12 36 24 0z" }, "hot", ship); flame.setAttribute("class", "twinkle");
    shape("path", { d: "M46 190l-22 34h22zM82 190l22 34H82z" }, "red", ship);
    shape("path", { d: "M46 224v-70q4 -34 18 -46q14 12 18 46v70z" }, "paper", ship);
    shape("circle", { cx: 64, cy: 160, r: 11 }, "blue", ship);
    // Boost pads curving to the right, with a small comet.
    [[238, 270, 44], [296, 248, 36], [340, 220, 30], [368, 188, 24]].forEach(function (p, k) { shape("ellipse", { cx: p[0], cy: p[1], rx: p[2] / 2, ry: p[2] / 5 }, "glow"); later(star(p[0], p[1] - 12, 7), k).setAttribute("class", "twinkle"); });
    var comet = o("g", { class: "ship" });
    o("path", { d: "M282 150l44 -16M284 160l40 -6", stroke: "var(--hot)", "stroke-width": 5, "stroke-linecap": "round", fill: "none" }, comet);
    shape("circle", { cx: 280, cy: 156, r: 10 }, "glow", comet);
    var hop = o("g", { class: "hop" }), friend = zwip(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "⚡"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = zwip(""), check = btn("primary", ui("check"), judge);
    function tell(text) { say.textContent = text || ""; }
    function pose(p) { var f = zwip(p); foot.replaceChild(f, friend); friend = f; }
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
    // A game for children who do not read yet: the goal is spoken as the round opens.
    if (r.voice && st.sound) speak(r.goal);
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, choice: choice, many: many, slots: slots, level: level, num: num, money: money, pct: pct, pad: pad, dial: dial, numberLine: numberLine, tens: tens, array: array, zwip: zwip, speak: speak, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
