/* global window, document, performance, parent, setTimeout */
// The Chartlands notebook frame (shared by every Chartlands game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The notebook is full!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Barbu stamps the page.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Le carnet est rempli !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Barbu tamponne la page.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Barbu, the ink octopus: the same shapes as the friend on the app's cards.
  function barbu(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function arm(d, cls) { o("path", { d: d, class: cls || "", fill: "none", stroke: "var(--barbu-dark)", "stroke-width": 8, "stroke-linecap": "round" }); }
    [-1, 1].forEach(function (k) {
      arm("M" + (60 + k * 30) + " 80q" + k * 14 + " 6 " + k * 20 + " 20");
      arm("M" + (60 + k * 18) + " 92q" + k * 6 + " 10 " + k * 16 + " 12");
    });
    // The right arm holds the stamp: it lifts and presses when the answer is right.
    var hand = o("g", { class: "stamp" });
    o("path", { d: pose === "happy" ? "M90 66q18-2 18-30" : "M90 68q16 2 20 14", fill: "none", stroke: "var(--barbu-dark)", "stroke-width": 8, "stroke-linecap": "round" }, hand);
    var y = pose === "happy" ? 20 : 80;
    o("rect", { x: 100, y: y, width: 16, height: 10, rx: 3, fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 }, hand);
    o("rect", { x: 98, y: y + 10, width: 20, height: 6, rx: 2, fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, hand);
    o("path", { d: "M26 76C22 8 98 8 94 76Q92 96 60 96T26 76Z", fill: "var(--barbu)", stroke: "var(--ink)", "stroke-width": 2 });
    o("ellipse", { cx: 60, cy: 81, rx: 21, ry: 13, fill: "var(--belly)" });
    [52, 60, 68].forEach(function (x) { o("circle", { cx: x, cy: x === 60 ? 27 : 30, r: 3, fill: "var(--belly)" }); });
    [47, 73].forEach(function (x) { var cy = pose === "shrug" ? 56 : 52; o("ellipse", { cx: x, cy: cy, rx: 6, ry: 7, fill: "var(--ink)" }); o("circle", { cx: x - 2, cy: cy - 3, r: 2.2, fill: "var(--paper)" }); });
    o("path", { d: pose === "shrug" ? "M51 72q9-6 18 0" : "M50 67q10 10 20 0", fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" });
    if (pose === "shrug") o("path", { d: "M14 96q-8 2-6 8t12 3q10 3 11-4t-8-6q-2-6-9-1z", fill: "var(--ink)" });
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

  // A bar chart: cats = [{label, color?}], values, max, step between axis numbers. With onBar(i) every column is a
  // button. Returns { node, set(i, v), get(i), blot(i), clear() }.
  function chart(o) {
    var colors = ["red", "blue", "yellow", "green", "purple"], values = o.values.slice(), cols = [], bars = [], nums = [];
    var node = el("div", "chart"), axis = el("div", "axis"), step = o.step || 1;
    for (var v = 0; v <= o.max; v += step) { var tick = el("span", "", String(v)); tick.style.bottom = (v / o.max) * 100 + "%"; add(axis, tick); }
    var plot = el("div", "plot"); plot.style.backgroundSize = "100% " + (step / o.max) * 100 + "%"; add(node, axis, plot);
    o.cats.forEach(function (c, i) {
      var color = c.color || colors[i % colors.length], col = o.onBar ? btn("col", undefined, function () { o.onBar(i); }) : el("div", "col");
      var well = el("span", "well"), fill = el("span", "fill"), num = el("span", "num"), name = el("span", "name", MARK[color] + " " + c.label);
      fill.style.background = "var(--" + color + ")"; add(fill, num); add(well, fill); add(col, well, name); add(plot, col);
      cols.push(col); bars.push(fill); nums.push(num);
    });
    function set(i, v) { values[i] = v; bars[i].style.height = (v / o.max) * 100 + "%"; nums[i].textContent = o.numbers ? String(v) : ""; if (o.onBar) cols[i].setAttribute("aria-label", o.cats[i].label + " " + v); }
    values.forEach(function (v, i) { set(i, v); });
    return { node: node, set: set, get: function (i) { return values[i]; }, blot: function (i) { cols[i].classList.add("blot"); }, clear: function () { cols.forEach(function (c) { c.classList.remove("blot"); }); } };
  }

  // Tally marks: groups of five, the fifth struck across.
  function tally(n) {
    var groups = Math.max(1, Math.ceil(n / 5)), s = svg("svg", { viewBox: "0 0 " + groups * 46 + " 36", class: "tally", role: "img", "aria-label": String(n) });
    s.style.width = groups * 40 + "px";
    for (var i = 0; i < n; i++) {
      var g = Math.floor(i / 5) * 46, k = i % 5;
      svg("path", { d: k < 4 ? "M" + (g + 8 + k * 9) + " 5v26" : "M" + (g + 2) + " 28L" + (g + 42) + " 8", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round", fill: "none" }, s);
    }
    return s;
  }

  // A small table: head is a list of texts, rows a list of lists of texts or nodes.
  function table(head, rows) {
    var t2 = el("table", "sheet"), tr = el("tr");
    head.forEach(function (h) { add(tr, el("th", "", String(h))); }); add(t2, tr);
    rows.forEach(function (r) { var line = el("tr"); r.forEach(function (c, i) { var cell = el(i ? "td" : "th"); if (typeof c === "object") add(cell, c); else cell.textContent = String(c); add(line, cell); }); add(t2, line); });
    return t2;
  }

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The survey town behind the opening and closing screens: growing bars, drifting notes, turning weather vane.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    o("circle", { cx: 356, cy: 44, r: 22, fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 2 });
    [[60, 44], [196, 30], [292, 80]].forEach(function (p, i) {
      var c = later(o("g", { class: "cloud" }), i);
      o("path", { d: "M" + p[0] + " " + p[1] + "q4-18 22-12q14-14 28 2q18-2 16 14h-64q-12 0-2-4z", fill: "var(--paper)", opacity: 0.9 }, c);
    });
    [[22, 92, "●"], [96, 70, "▲"], [268, 40, "■"], [374, 100, "★"]].forEach(function (p, i) {
      var n = later(o("g", { class: "note" }), i);
      o("rect", { x: p[0] - 14, y: p[1] - 16, width: 28, height: 32, rx: 4, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 }, n);
      var tx = o("text", { x: p[0], y: p[1] + 6, "text-anchor": "middle", "font-size": 16, fill: "var(--accent-ink)" }, n); tx.textContent = p[2];
    });
    // Survey houses on the left, with a turning weather vane.
    [[14, 196, "red"], [70, 214, "purple"]].forEach(function (h) {
      o("rect", { x: h[0], y: h[1], width: 50, height: 262 - h[1], fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 });
      o("path", { d: "M" + (h[0] - 8) + " " + h[1] + "l33-30 33 30z", fill: "var(--" + h[2] + ")", stroke: "var(--ink)", "stroke-width": 2 });
      o("rect", { x: h[0] + 17, y: h[1] + 14, width: 16, height: 16, rx: 3, fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 2 });
    });
    o("path", { d: "M39 166v-22", stroke: "var(--ink)", "stroke-width": 3 });
    var vane = o("g", { class: "turn" });
    o("path", { d: "M39 136l5 8 8 0-8 5 0 7-5-6-5 6 0-7-8-5 8 0z", fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 1.5 }, vane);
    // The town's big bar chart on the right.
    o("rect", { x: 286, y: 132, width: 108, height: 122, rx: 8, fill: "var(--paper)", stroke: "var(--wood)", "stroke-width": 7 });
    [[298, 40, "red"], [322, 82, "yellow"], [346, 60, "green"], [370, 96, "purple"]].forEach(function (b, i) {
      later(o("rect", { class: "grow", x: b[0], y: 246 - b[1], width: 16, height: b[1], rx: 3, fill: "var(--" + b[2] + ")", stroke: "var(--ink)", "stroke-width": 2 }), i);
    });
    o("path", { d: "M0 262Q200 228 400 262V300H0z", fill: "var(--ground)" });
    var hop = o("g", { class: "hop" }), friend = barbu(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "✪"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = barbu(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = barbu(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, chart: chart, tally: tally, table: table, barbu: barbu, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
