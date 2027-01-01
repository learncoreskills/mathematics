/* global window, document, performance, parent, setTimeout */
// The Primoria crystal-cave frame (shared by every Primoria game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The great door is open!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! The crystals ring.", again: "Not yet. Look at the dark crystal, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "La grande porte est ouverte !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Les cristaux tintent.", again: "Pas encore. Regarde le cristal éteint, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Krista, the crystal friend: the same shapes as the friend on the app's cards.
  function krista(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(1.8)" }, s), down = pose === "shrug";
    function o(tag, a, to) { return svg(tag, a, to || g); }
    var spikes = o("g", { class: "spikes" });
    for (var i = 0; i < 6; i++) {
      var a = Math.PI * (0.08 + 0.168 * i), x = -20 * Math.cos(a), y = -21 - 18 * Math.sin(a);
      o("path", { d: "M" + (x - 4).toFixed(1) + " " + (y + 3).toFixed(1) + "L" + (-32 * Math.cos(a)).toFixed(1) + " " + (-21 - 30 * Math.sin(a)).toFixed(1) + "L" + (x + 4).toFixed(1) + " " + (y + 3).toFixed(1) + "Z", fill: "var(--spike)" }, spikes);
    }
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--krista-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--krista)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    var eye = down ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: eye, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.35, cy: eye - 1.8, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: down ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
    if (pose === "happy") [[-28, -46], [0, -55], [28, -46]].forEach(function (p) { o("path", { d: "M" + p[0] + " " + (p[1] - 5) + "l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z", fill: "var(--glow)", stroke: "var(--krista-dark)", "stroke-width": 0.7 }); });
    return s;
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

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Numbers as shown on screen only (answers and ids keep the plain point form): decimal comma and a space between
  // thousands in French.
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    if (st.lang !== "fr") return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }

  // A number pad. value() is a point-form string ("3.5") or null; o.decimal false hides the decimal key.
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
      if (k === "." && o && o.decimal === false) b.style.visibility = "hidden";
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; draw(); } };
  }

  // A stepper with several step sizes, e.g. dial("Number", 1, 100, 1, [1, 10], fn): −10 −1 value +1 +10.
  // value() is always a number.
  function dial(label, min, max, start, steps, onChange) {
    var v = start, node = el("div", "dial"), head = el("div", "row"), keys = el("div", "row"), out = el("span", "chip", num(v));
    function move(d) { v = Math.round(Math.min(max, Math.max(min, v + d)) * 1000) / 1000; out.textContent = num(v); if (onChange) onChange(v); }
    function key(d) { var b = btn("", (d < 0 ? "−" : "+") + num(Math.abs(d)), function () { move(d); }); b.setAttribute("aria-label", label + " " + b.textContent); add(keys, b); }
    var up = (steps || [1]).slice().sort(function (a, b) { return a - b; });
    if (label) add(head, el("span", "", label));
    add(head, out); up.slice().reverse().forEach(function (d) { key(-d); }); up.forEach(key); add(node, head, keys);
    return { node: node, value: function () { return v; }, set: function (x) { v = x; out.textContent = num(v); } };
  }

  // A power as text: pow(2, 3) is "2³".
  function pow(b, e) { return num(b) + String(e).replace(/\d/g, function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(Number(d)); }); }

  // n gems. o: { per: 2 (pairs, the default) | 10 (rows of ten), dark: how many of the last gems are dark, or a list
  // of their indexes, size: pixels across one gem, label }. In pairs the gems run left to right, two rows high.
  function gems(n, o) {
    o = o || {};
    var per = o.per || 2, cell = 24, cols = per === 2 ? Math.max(1, Math.ceil(n / 2)) : Math.max(1, Math.min(10, n)), rows = per === 2 ? 2 : Math.max(1, Math.ceil(n / 10));
    var s = svg("svg", { viewBox: "0 0 " + cols * cell + " " + rows * cell, class: "gems", role: "img", "aria-label": o.label || String(n) });
    var k = (o.size || 24) / cell; s.setAttribute("width", cols * cell * k); s.setAttribute("height", rows * cell * k);
    for (var i = 0; i < n; i++) {
      var x = (per === 2 ? Math.floor(i / 2) : i % 10) * cell + 12, y = (per === 2 ? i % 2 : Math.floor(i / 10)) * cell + 12;
      var dark = typeof o.dark === "number" ? i >= n - o.dark : !!o.dark && o.dark.indexOf(i) >= 0;
      svg("path", { d: "M" + x + " " + (y - 10) + "l9 7-9 13-9-13z", fill: dark ? "var(--night)" : "var(--krista)", stroke: "var(--ink)", "stroke-width": 1.5, "stroke-linejoin": "round", class: dark ? "gem dark" : "gem" }, s);
    }
    return s;
  }

  // A rectangle of tiles. o: { onTap(r, c, i): makes every tile a real button, text(r, c), label(r, c), cell: widest
  // tile in pixels (44) }. Returns { node, cell(r, c) } so a game can restyle or rewrite a tile.
  function grid(rows, cols, o) {
    o = o || {};
    var node = el("div", "tiles"), cells = [];
    node.style.gridTemplateColumns = "repeat(" + cols + ",minmax(0," + (o.cell || 44) + "px))";
    function tile(r, c) {
      var i = r * cols + c, text = o.text ? String(o.text(r, c)) : "";
      var e = o.onTap ? btn("", text, function () { o.onTap(r, c, i); }) : el("span", "", text);
      if (o.label) e.setAttribute("aria-label", o.label(r, c)); else if (o.onTap && !text) e.setAttribute("aria-label", r + 1 + " × " + (c + 1));
      cells.push(e); add(node, e);
    }
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) tile(r, c);
    return { node: node, cell: function (r, c) { return cells[r * cols + c]; } };
  }

  // Toggle buttons. items: [{ id, text?, pic?, label?, cls? }]. value() is the chosen ids in ascending order joined by
  // ",", or null. button(id) gives a button back; set(ids) chooses from the code.
  function picks(items, onChange) {
    var on = {}, keys = {}, node = el("div", "row");
    function chosen() { return items.map(function (it) { return it.id; }).filter(function (id) { return on[id]; }).sort(function (a, b) { return isNaN(a) || isNaN(b) ? String(a).localeCompare(String(b)) : a - b; }); }
    function mark(id, yes) { on[id] = yes; keys[id].setAttribute("aria-pressed", yes ? "true" : "false"); }
    function value() { var c = chosen(); return c.length ? c.join(",") : null; }
    items.forEach(function (it) {
      var b = btn("card" + (it.cls ? " " + it.cls : ""), undefined, function () { mark(it.id, !on[it.id]); if (onChange) onChange(value()); });
      if (it.pic !== undefined) add(b, typeof it.pic === "string" ? el("span", "pic", it.pic) : it.pic);
      if (it.text !== undefined) add(b, el("span", "", String(it.text)));
      if (it.label) b.setAttribute("aria-label", it.label);
      keys[it.id] = b; mark(it.id, false); add(node, b);
    });
    return { node: node, value: value, button: function (id) { return keys[id]; }, set: function (ids) { items.forEach(function (it) { mark(it.id, ids.indexOf(it.id) >= 0); }); } };
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The crystal cave behind the opening and closing screens. The round stone door stands ajar, lit, at the end.
  function fairScene(pose, open) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; if (!a["stroke-width"]) a["stroke-width"] = 2; return o(tag, a, to); }
    // Cave rock around a mouth that frames the sky.
    shape("path", { d: "M0 0H400V300H0z", "stroke-width": 0 }, "night");
    o("path", { d: "M34 262C20 120 90 22 200 22S380 120 366 262z", fill: "var(--bg-mid)", stroke: "var(--krista-dark)", "stroke-width": 8, "stroke-linejoin": "round" });
    [[96, 74], [168, 52], [238, 70], [300, 104], [132, 106]].forEach(function (p, i) { later(shape("path", { class: "glint", d: "M" + p[0] + " " + (p[1] - 8) + "l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z", "stroke-width": 1 }, "glow"), i); });
    [[112, 40], [206, 24], [276, 44]].forEach(function (p, i) {
      shape("path", { d: "M" + (p[0] - 9) + " " + (p[1] - 12) + "h18l-9 30z" }, "krista-dark");
      later(shape("path", { class: "drip", d: "M" + p[0] + " " + (p[1] + 22) + "q5 8 0 10q-5-2 0-10z", "stroke-width": 1 }, "spike"), i);
    });
    var lamp = o("g", { class: "lamp" });
    o("path", { d: "M58 0v66", stroke: "var(--wood)", "stroke-width": 4 }, lamp);
    shape("rect", { x: 44, y: 64, width: 28, height: 8, rx: 3 }, "wood", lamp);
    shape("path", { d: "M46 72h24l-3 30h-18z" }, "glow", lamp);
    shape("rect", { x: 46, y: 100, width: 24, height: 8, rx: 3 }, "wood", lamp);
    // The round stone door.
    shape("circle", { cx: 330, cy: 196, r: 58 }, "krista-dark");
    if (open) { shape("circle", { cx: 330, cy: 196, r: 48 }, "glow"); [-40, 0, 40].forEach(function (y, i) { later(o("path", { class: "glint", d: "M294 " + (196 + y / 2) + "l-34 " + y / 2, stroke: "var(--glow)", "stroke-width": 5, "stroke-linecap": "round" }), i); }); }
    var door = o("g", open ? { transform: "translate(26 0)" } : {});
    shape("circle", { cx: 330, cy: 196, r: 48 }, "soft", door); shape("circle", { cx: 330, cy: 196, r: 30 }, "paper", door);
    shape("path", { d: "M330 178l14 18-14 18-14-18z" }, "krista", door);
    function crystal(x, h, w, fill, i) { later(shape("path", { class: "glint", d: "M" + x + " 262l" + -w + " " + -h * 0.7 + " " + w + " " + -h * 0.3 + " " + w + " " + h * 0.3 + "z", "stroke-linejoin": "round" }, fill), i); }
    o("path", { d: "M0 262Q200 236 400 262V300H0z", fill: "var(--ground)" });
    crystal(24, 66, 13, "spike", 1); crystal(52, 90, 15, "krista", 3); crystal(82, 48, 11, "belly", 5);
    crystal(300, 38, 10, "belly", 2); crystal(378, 72, 14, "spike", 4); crystal(356, 44, 11, "krista", 6);
    var hop = o("g", { class: "hop" }), friend = krista(pose || "happy");
    friend.setAttribute("x", 115); friend.setAttribute("y", 108); friend.setAttribute("width", 170); friend.setAttribute("height", 156);
    hop.appendChild(friend);
    return s;
  }

  function centre(title, text, action, onclick, pose) {
    var c = el("div", "center"); app.textContent = ""; document.body.classList.add("intro");
    add(c, fairScene(pose, pose === "happy"), el("h1", "sign", title), el("p", "panel", text), btn("primary play", "▶ " + action, onclick)); add(app, c);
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "◆"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = krista(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = krista(p); foot.replaceChild(f, friend); friend = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { say.textContent = ui("more"); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); say.textContent = ui("again"); if (r.explain) { var w = r.explain(given); if (w) say.textContent = w; } return; }
      over = true; check.disabled = true; pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); } else tone(200, 0.3);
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
    // say: true (all K games) reads the goal aloud when the round opens.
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, level: level, num: num, pad: pad, dial: dial, pow: pow, gems: gems, grid: grid, picks: picks, write: write, speak: speak, krista: krista, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
