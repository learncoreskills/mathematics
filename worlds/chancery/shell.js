/* global window, document, performance, parent, setTimeout */
// The Chancery fair frame (shared by every Chancery game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The fair is lit!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Dédé juggles for you.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "La fête est illuminée !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Dédé jongle pour toi.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  function dede(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "dede " + (pose || ""), "aria-hidden": "true" });
    function o(tag, a) { return svg(tag, a, s); }
    function die(x, y) { var g = svg("g", { class: "die" }, s); svg("rect", { x: x, y: y, width: 16, height: 16, rx: 4, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2 }, g); svg("circle", { cx: x + 8, cy: y + 8, r: 2.5, fill: "var(--red)" }, g); }
    o("ellipse", { cx: 36, cy: 102, rx: 18, ry: 6, fill: "var(--frog-dark)" }); o("ellipse", { cx: 84, cy: 102, rx: 18, ry: 6, fill: "var(--frog-dark)" });
    o("ellipse", { cx: 60, cy: 74, rx: 34, ry: 30, fill: "var(--frog)", stroke: "var(--ink)", "stroke-width": 2 });
    o("ellipse", { cx: 60, cy: 84, rx: 22, ry: 17, fill: "var(--belly)" });
    [42, 78].forEach(function (x) { o("circle", { cx: x, cy: 46, r: 12, fill: "var(--frog)", stroke: "var(--ink)", "stroke-width": 2 }); o("circle", { cx: x, cy: 46, r: 7, fill: "var(--paper)" }); o("circle", { cx: x, cy: pose === "shrug" ? 49 : 46, r: 3.5, fill: "var(--ink)" }); });
    o("path", { d: pose === "shrug" ? "M48 70q12-5 24 0" : "M46 66q14 12 28 0", fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" });
    if (pose === "happy") { die(8, 26); die(52, 4); die(96, 26); } else die(92, pose === "shrug" ? 58 : 66);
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

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The night fair behind the opening and closing screens: turning wheel, swaying lanterns, twinkling stars.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.37).toFixed(2) + "s"; return node; }
    [[24, 40], [70, 18], [118, 58], [160, 14], [236, 26], [290, 62], [338, 16], [378, 50], [46, 96], [356, 108], [202, 48], [268, 12]].forEach(function (p, i) {
      later(o("path", { class: "star", d: "M" + p[0] + " " + (p[1] - 6) + "l2 4 4 2-4 2-2 4-2-4-4-2 4-2z", fill: "var(--glow)" }), i);
    });
    o("circle", { cx: 52, cy: 56, r: 22, fill: "var(--paper)" }); o("circle", { cx: 62, cy: 50, r: 19, fill: "var(--bg-top)" });
    o("path", { d: "M300 262l30-110 30 110", fill: "none", stroke: "var(--wood)", "stroke-width": 7, "stroke-linejoin": "round" });
    var wheel = o("g", { class: "turn" });
    o("circle", { cx: 330, cy: 152, r: 62, fill: "none", stroke: "var(--soft)", "stroke-width": 4 }, wheel);
    ["red", "yellow", "blue", "green", "purple", "hot"].forEach(function (c, i) {
      var a = (i / 6) * 2 * Math.PI, x = 330 + 62 * Math.cos(a), y = 152 + 62 * Math.sin(a);
      o("path", { d: "M330 152L" + x.toFixed(1) + " " + y.toFixed(1), stroke: "var(--soft)", "stroke-width": 2 }, wheel);
      o("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 11, fill: "var(--" + c + ")", stroke: "var(--ink)", "stroke-width": 2 }, wheel);
    });
    o("circle", { cx: 330, cy: 152, r: 8, fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2 });
    // The stall on the left, with its striped awning.
    o("rect", { x: 22, y: 186, width: 88, height: 76, fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 });
    o("rect", { x: 34, y: 204, width: 64, height: 34, rx: 6, fill: "var(--night)" });
    ["★", "●", "■"].forEach(function (m, i) { var tx = o("text", { x: 46 + i * 20, y: 227, "text-anchor": "middle", "font-size": 16, fill: "var(--glow)" }); tx.textContent = m; });
    for (var i = 0; i < 6; i++) o("path", { d: "M" + (14 + i * 17.3) + " 190q8.6 16 17.3 0L" + (66 + (i - 2.5) * 6) + " 154z", fill: i % 2 ? "var(--paper)" : "var(--red)", stroke: "var(--ink)", "stroke-width": 1.5 });
    o("path", { d: "M0 108Q100 156 200 112T400 104", fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
    [[30, 122], [88, 134], [146, 130], [204, 112], [262, 98], [318, 96], [372, 102]].forEach(function (p, i) {
      var g = later(o("g", { class: "lamp" }), i);
      o("circle", { cx: p[0], cy: p[1] + 16, r: 18, fill: "var(--glow)", opacity: 0.22 }, g);
      o("ellipse", { cx: p[0], cy: p[1] + 16, rx: 10, ry: 13, fill: i % 2 ? "var(--accent)" : "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, g);
      o("path", { d: "M" + p[0] + " " + p[1] + "v4M" + (p[0] - 5) + " " + (p[1] + 4) + "h10M" + (p[0] - 4) + " " + (p[1] + 30) + "h8", stroke: "var(--ink)", "stroke-width": 2 }, g);
    });
    o("path", { d: "M0 262Q200 228 400 262V300H0z", fill: "var(--ground)" });
    var hop = o("g", { class: "hop" }), frog = dede(pose || "happy");
    frog.setAttribute("x", 115); frog.setAttribute("y", 108); frog.setAttribute("width", 170); frog.setAttribute("height", 156);
    hop.appendChild(frog);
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
    var lights = el("div", "lights"); lights.setAttribute("aria-label", t("round", { n: at + 1, total: TOTAL }));
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "🏮"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", t("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var frog = dede(""), check = btn("primary", t("check"), judge);
    function pose(p) { var f = dede(p); foot.replaceChild(f, frog); frog = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { say.textContent = t("more"); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); say.textContent = t("again"); if (r.explain) { var w = r.explain(given); if (w) say.textContent = w; } return; }
      over = true; check.disabled = true; pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); } else tone(200, 0.3);
      if (!ok && r.explain) r.explain(given);
      say.textContent = ok ? (r.praise || t("yes")) : t("reveal") + " " + (r.solution || "");
      if (r.celebrate) r.celebrate(ok);
      var item = { type: "item", competencyId: cfg.competency, questionId: r.id, correct: ok, attempts: tries, hintsUsed: 0, correctAnswer: ok ? String(given) : String(r.example), submittedAnswer: String(given), timeMs: Math.round(clock() - asked) };
      items.push(item); send(item);
      var next = btn("primary", t("next"), function () { at++; if (at < TOTAL) show(); else finish(); });
      add(actions, next); next.focus();
    }
    add(actions, check); add(foot, frog, say);
    add(app, lights, goal, board, actions, foot);
    r.show(board, function (text) { say.textContent = text; });
  }

  function finish() { ended = clock(); centre(t("done"), t("score", { correct: firstTry(), total: TOTAL }), t("replay"), start, "happy"); send(result(true)); }

  function pause(on) {
    if (on === st.paused) return;
    if (on) pausedAt = performance.now(); else pausedFor += performance.now() - pausedAt;
    st.paused = on;
    if (on) { var o = el("div", "overlay", t("paused")); o.id = "overlay"; o.setAttribute("role", "status"); document.body.appendChild(o); }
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
        centre(t("label"), t("intro"), t("start"), start); send({ type: "ready" });
      } else if (m.type === "sound") st.sound = !!m.sound;
      else if (m.type === "pause") pause(true);
      else if (m.type === "resume") pause(false);
      else if (m.type === "getResult") send(result(ended !== null));
    });
    window.addEventListener("error", function (e) { send({ type: "error", message: String(e.message || "error") }); });
    send({ type: "hello" });
  }

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, dede: dede, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
