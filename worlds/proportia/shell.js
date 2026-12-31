/* global window, document, performance, parent, setTimeout */
// The Proportia market-kitchen frame (shared by every Proportia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The feast is served!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Loupiot tastes it. Delicious!", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Le festin est servi !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Loupiot goûte. Délicieux !", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Loupiot, the soup cook: the same shapes as the friend on the app's cards, with a wooden ladle.
  function loupiot(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(2)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    o("ellipse", { cx: 0, cy: -23, rx: 27, ry: 20, fill: "var(--pot)" });
    o("path", { d: "M-28 -23h56l-5 18h-46Z", fill: "var(--pot-dark)" });
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--loupiot-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--loupiot)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    var y = pose === "shrug" ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.4, cy: y - 2, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: pose === "shrug" ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
    o("path", { class: "steam", d: "M-5 -44q-6 -6 0 -12", fill: "none", stroke: "var(--soft)", "stroke-width": 4, "stroke-linecap": "round" });
    var ladle = o("g", { class: "ladle" }), up = pose === "happy";
    o("path", { d: up ? "M26 -34L7 -19" : "M29 -46L20 -20", fill: "none", stroke: "var(--wood)", "stroke-width": 3.5, "stroke-linecap": "round" }, ladle);
    o("path", { d: up ? "M2 -20a6 6 0 0 0 11 3z" : "M14 -20a6 6 0 0 0 12 0z", fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 1 }, ladle);
    return s;
  }

  // Numbers as the child writes them: decimal comma and spaced thousands in French. Answers stay point-form strings.
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    if (st.lang !== "fr") return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }
  function money(v) { return st.lang === "fr" ? num(v, 2) + "\u00a0$" : "$" + num(v, 2); }
  function pct(v) { return num(v) + (st.lang === "fr" ? "\u00a0%" : "%"); }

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

  // A number line with a marker moved by buttons. o: { min, max, step, big?, labelEvery, start?, marks?: [{at, text}],
  // onChange? }. value() is the marker's number as a string, or null until it has been moved.
  function numberLine(o) {
    var steps = Math.round((o.max - o.min) / o.step), at = o.start === undefined ? 0 : Math.round((o.start - o.min) / o.step), moved = false;
    var every = Math.max(1, Math.round((o.labelEvery || o.step) / o.step));
    var node = el("div", "line"), s = svg("svg", { viewBox: "0 0 340 74", role: "img" }), x = function (i) { return 16 + (i / steps) * 308; };
    var at2 = function (v) { return Math.round((o.min + v * o.step) * 1000) / 1000; };
    svg("path", { d: "M16 38H324", stroke: "var(--ink)", "stroke-width": 3 }, s);
    for (var i = 0; i <= steps; i++) {
      var major = i % every === 0;
      svg("path", { d: "M" + x(i) + " " + (major ? 30 : 34) + "v" + (major ? 16 : 8), stroke: "var(--ink)", "stroke-width": major ? 2 : 1 }, s);
      if (major) svg("text", { x: x(i), y: 62, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, s).textContent = num(at2(i));
    }
    (o.marks || []).forEach(function (m) {
      var mx = x((m.at - o.min) / o.step);
      svg("circle", { cx: mx, cy: 38, r: 5, fill: "var(--purple)" }, s);
      svg("text", { x: mx, y: 72, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, s).textContent = m.text;
    });
    var pin = svg("path", { d: "M0 36l-10-20h20z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    function draw() { pin.setAttribute("transform", "translate(" + x(at) + " 0)"); s.setAttribute("aria-label", num(at2(at))); }
    function move(d) { at = Math.min(steps, Math.max(0, at + d)); moved = true; draw(); if (o.onChange) o.onChange(at2(at)); }
    var row = el("div", "row"), big = o.big ? Math.round(o.big / o.step) : 0;
    [[-big, "⏪"], [-1, "◀"], [1, "▶"], [big, "⏩"]].forEach(function (b) {
      if (!b[0]) return;
      var key = btn("", b[1], function () { move(b[0]); }); key.setAttribute("aria-label", b[1] + " " + num(Math.abs(at2(Math.abs(b[0])) - o.min))); add(row, key);
    });
    add(node, s, row); draw();
    return { node: node, value: function () { return moved ? String(at2(at)) : null; }, set: function (v) { at = Math.round((v - o.min) / o.step); draw(); } };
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
      cells.forEach(function (c2, i) { c2.setAttribute("fill", i < n ? "var(--pot)" : "var(--paper)"); });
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

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The market kitchen behind the opening and closing screens: awning, swinging tags, a bubbling pot.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    var ink = { stroke: "var(--ink)", "stroke-width": 2 };
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = ink.stroke; a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 344, cy: 72, r: 24 }, "glow");
    for (var i = 0; i < 10; i++) shape("path", { d: "M" + i * 40 + " 0h40v30q-20 22 -40 0z" }, i % 2 ? "paper" : "hot");
    // Shelf of spice jars with price tags.
    shape("rect", { x: 8, y: 138, width: 112, height: 8 }, "wood");
    [["green", "●"], ["yellow", "▲"], ["red", "■"]].forEach(function (j, i) {
      var x = 16 + i * 36;
      shape("rect", { x: x, y: 108, width: 26, height: 30, rx: 6 }, j[0]); shape("rect", { x: x + 3, y: 100, width: 20, height: 9, rx: 2 }, "wood");
      var tag = later(o("g", { class: "tag" }), i);
      o("path", { d: "M" + (x + 13) + " 146v12", stroke: "var(--ink)", "stroke-width": 2 }, tag);
      shape("rect", { x: x + 1, y: 158, width: 24, height: 20, rx: 4 }, "paper", tag);
      o("text", { x: x + 13, y: 173, "text-anchor": "middle", "font-size": 13, fill: "var(--ink)" }, tag).textContent = j[1];
    });
    // The big pot on its stove, bubbling and steaming.
    shape("rect", { x: 282, y: 214, width: 106, height: 48, rx: 6 }, "night");
    shape("path", { d: "M290 160h90l-7 50q-2 8 -12 8h-52q-10 0 -12 -8z" }, "pot");
    shape("rect", { x: 282, y: 150, width: 106, height: 14, rx: 7 }, "pot-dark");
    [[304, 152], [330, 148], [358, 153]].forEach(function (p, i) {
      later(shape("circle", { class: "bubble", cx: p[0], cy: p[1], r: 6 }, "soft"), i);
      later(o("path", { class: "steam", d: "M" + p[0] + " 132q-12 -14 0 -28t0 -28", fill: "none", stroke: "var(--paper)", "stroke-width": 6, "stroke-linecap": "round" }), i);
    });
    [314, 338].forEach(function (x) { shape("circle", { cx: x + 10, cy: 240, r: 6 }, "accent"); });
    o("path", { d: "M0 262Q200 228 400 262V300H0z", fill: "var(--ground)" });
    var hop = o("g", { class: "hop" }), friend = loupiot(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "♨"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = loupiot(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = loupiot(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, loupiot: loupiot, num: num, money: money, pct: pct, pad: pad, numberLine: numberLine, grid100: grid100, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
