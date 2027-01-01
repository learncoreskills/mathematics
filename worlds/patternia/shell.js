/* global window, document, performance, parent, setTimeout */
// The Patternia music-garden frame (shared by every Patternia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The whole song!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Trilli sings it.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple", drum: "drum", bell: "bell", horn: "trumpet", keys: "piano", guitar: "guitar", violin: "violin", clap: "clap", stomp: "stomp", wave: "wave", jump: "jump", frog: "frog", cat: "cat", bear: "bear", rabbit: "rabbit", panda: "panda", fox: "fox", duck: "duck", pig: "pig", cow: "cow", monkey: "monkey", lion: "lion", tiger: "tiger", circle: "round", square: "square", triangle: "triangle", star: "star", diamond: "diamond", empty: "empty", erase: "Erase" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Toute la chanson !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Trilli le chante.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet", drum: "tambour", bell: "cloche", horn: "trompette", keys: "piano", guitar: "guitare", violin: "violon", clap: "mains", stomp: "pied", wave: "salut", jump: "saut", frog: "grenouille", cat: "chat", bear: "ours", rabbit: "lapin", panda: "panda", fox: "renard", duck: "canard", pig: "cochon", cow: "vache", monkey: "singe", lion: "lion", tiger: "tigre", circle: "rond", square: "carré", triangle: "triangle", star: "étoile", diamond: "losange", empty: "vide", erase: "Effacer" }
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

  // Trilli, the songbird: the same shapes as the friend on the app's cards, with a twig baton for the game.
  function trilli(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(52 104) scale(1.75)" }, s), down = pose === "shrug", up = pose === "happy";
    function o(tag, a, to) { return svg(tag, a, to || g); }
    function line(d, color, width, to) { o("path", { d: d, fill: "none", stroke: "var(--" + color + ")", "stroke-width": width, "stroke-linecap": "round" }, to); }
    o("path", { d: "M16 -18q20 -6 22 -14q-12 0 -23 14Z", fill: "var(--trilli-dark)" });
    o("path", { d: "M16 -18q20 -15 22 -23q-12 0 -23 14Z", fill: "var(--blue)" });
    line(down ? "M0 -36q-10 -4 -14 2" : "M0 -36q-7 -11 4 -16", "trilli-dark", 5);
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--foot)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--trilli)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    line("M-17 -20q6 4 2 12M17 -20q-6 4 -2 12", "trilli-dark", 5);
    o("path", { d: "M-5 -19h10l-5 7Z", fill: "var(--beak)" });
    var y = down ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.4, cy: y - 2, r: 1.6, fill: "var(--paper)" }); });
    line(down ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", "ink", 2.4);
    var baton = o("g", { class: "baton" });
    line(up ? "M17 -18L31 -38" : "M17 -14L32 -8", "wood", 2.6, baton);
    if (up) [[-27, -36], [27, -48]].forEach(function (p) {
      o("ellipse", { cx: p[0], cy: p[1], rx: 3.4, ry: 2.6, fill: "var(--ink)" }, baton);
      line("M" + (p[0] + 3) + " " + p[1] + "v-10l5 3", "ink", 1.6, baton);
    });
    return s;
  }

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Numbers as the child reads them (French: decimal comma, spaced thousands, a true minus). Answers stay point-form.
  function fr() { return st.lang === "fr"; }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(Math.abs(v) * 1000) / 1000) : Math.abs(v).toFixed(places), parts = text.split(".");
    return (v < 0 && Number(text) !== 0 ? "\u2212" : "") + parts[0].replace(/\B(?=(\d{3})+$)/g, fr() ? "\u202f" : ",") + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : "");
  }
  // "$3", "$3.50"; French "3 $".
  function money(v) { var text = num(v, Math.round(v * 100) % 100 ? 2 : undefined); return fr() ? text + "\u00a0$" : "$" + text; }
  // "2 * (n + 3)" written for the screen: the signs + − × ÷ and localised numbers.
  function expr(text) {
    return String(text).replace(/\d+(\.\d+)?/g, function (n) { return num(Number(n)); }).replace(/-/g, "\u2212").replace(/\*/g, "×").replace(/\//g, "÷");
  }
  // The same, as an element with every single letter in italics (a letter standing for a number).
  function math(text) {
    var s = el("span", "math");
    expr(text).split(/((?<![A-Za-zÀ-ÿ])[A-Za-z](?![A-Za-zÀ-ÿ]))/).forEach(function (bit, i) { if (bit) s.appendChild(i % 2 ? el("i", "", bit) : document.createTextNode(bit)); });
    return s;
  }
  // The value of an expression given as a token string or list ("2 ( n + 3 )"), with vars = { n: 5 }. Understands
  // + - * / (and − × ÷), brackets, ², a number or bracket written next to another ("2n"), unary minus.
  // Returns null when it is not a complete expression.
  function evalExpr(tokens, vars) {
    var text = (Array.isArray(tokens) ? tokens.join(" ") : String(tokens)).replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
    // Two numbers side by side are not one number.
    if (/\d\s+\d/.test(text)) return null;
    var list = text.match(/\d+(\.\d+)?|[A-Za-z]|[+\-*/()²]|\S/g) || [], i = 0, bad = false;
    function sum() { var v = product(); while (list[i] === "+" || list[i] === "-") v = list[i++] === "+" ? v + product() : v - product(); return v; }
    function product() {
      var v = unary();
      for (;;) {
        var k = list[i];
        if (k === "*") { i++; v *= unary(); } else if (k === "/") { i++; v /= unary(); }
        else if (k !== undefined && /^[A-Za-z(]/.test(k)) v *= power();
        else return v;
      }
    }
    function unary() { if (list[i] === "-") { i++; return -unary(); } return power(); }
    function power() { var v = atom(); while (list[i] === "²") { i++; v *= v; } return v; }
    function atom() {
      var k = list[i++];
      if (k === "(") { var v = sum(); if (list[i++] !== ")") bad = true; return v; }
      if (/^\d/.test(k || "")) return Number(k);
      if (vars && Object.prototype.hasOwnProperty.call(vars, k)) return vars[k];
      bad = true; return 0;
    }
    var out = sum();
    return bad || i < list.length || !isFinite(out) ? null : out;
  }

  // An expression built from tile buttons. list: token keys such as ["n", "2", "+", "*", "(", ")"]. o: { max: tokens
  // (9), once: each tile of the list is used once, onChange(value) }. value() is the keys joined by spaces, or null.
  function tiles(list, o) {
    o = o || {};
    var used = [], node = el("div", "tiles"), out = el("output", "chip screen"), keys = el("div", "row"), buttons = [];
    function value() { return used.length ? used.map(function (u) { return list[u]; }).join(" ") : null; }
    function draw() {
      out.textContent = ""; add(out, used.length ? math(value()) : el("span", "", "?"));
      buttons.forEach(function (b, i) { b.disabled = used.length >= (o.max || 9) || (!!o.once && used.indexOf(i) >= 0); });
      back.disabled = !used.length;
    }
    function changed() { draw(); if (o.onChange) o.onChange(value()); }
    list.forEach(function (k, i) { var b = btn("key", undefined, function () { used.push(i); changed(); }); add(b, math(k)); buttons.push(b); add(keys, b); });
    var back = btn("key", "⌫", function () { used.pop(); changed(); }); back.setAttribute("aria-label", t("erase"));
    var head = el("div", "row"); add(head, out, back); add(node, head, keys); draw();
    return { node: node, value: value, clear: function () { used = []; changed(); } };
  }

  // A number pad. value() is a point-form string ("-3", ASCII minus) or null. o: { neg: true adds a minus key,
  // decimal: true adds a decimal key, max: digits (6) }. set(v) shows another value without calling onChange.
  function pad(onChange, o) {
    o = o || {};
    var typed = "", neg = false, node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function value() { return typed === "" ? null : (neg ? "-" : "") + typed.replace(/\.$/, ""); }
    function show() { out.textContent = (neg ? "\u2212" : "") + (typed === "" ? "?" : fr() ? typed.replace(".", ",") : typed); }
    function press(k) {
      if (k === "⌫") { if (typed) typed = typed.slice(0, -1); else neg = false; }
      else if (k === "−") neg = !neg;
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (typed.replace(".", "").length < (o.max || 6)) typed = typed === "0" ? k : typed + k;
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

  // Instruments, moves and animals: one drawing and one tone per key.
  var TONES = { drum: 196, bell: 659, horn: 330, keys: 294, guitar: 247, violin: 440, clap: 392, stomp: 147, wave: 349, jump: 523, frog: 220, cat: 587, bear: 131, rabbit: 698, panda: 262, fox: 494, duck: 370, pig: 175, cow: 165, monkey: 554, lion: 110, tiger: 123 };
  function sound(key, after) { tone(TONES[key] || 440, 0.25, after); }

  function icon(key) {
    var s = svg("svg", { viewBox: "0 0 48 48", class: "icon icon-" + key, "aria-hidden": "true" });
    function o(tag, a) { if (a.fill === undefined) a.fill = "none"; else if (a.fill !== "none") a.fill = "var(--" + a.fill + ")"; a.stroke = a.stroke ? "var(--" + a.stroke + ")" : "var(--ink)"; if (a["stroke-width"] === undefined) a["stroke-width"] = 2.2; a["stroke-linejoin"] = "round"; a["stroke-linecap"] = "round"; return svg(tag, a, s); }
    function path(d, fill, width) { return o("path", { d: d, fill: fill, "stroke-width": width }); }
    function circle(x, y, r, fill) { return o("circle", { cx: x, cy: y, r: r, fill: fill }); }
    function oval(x, y, rx, ry, fill) { return o("ellipse", { cx: x, cy: y, rx: rx, ry: ry, fill: fill }); }
    function eyes(y, dx) { [-1, 1].forEach(function (k) { o("circle", { cx: 24 + k * (dx || 6), cy: y, r: 2, fill: "ink", "stroke-width": 0 }); }); }
    function mouth(y) { path("M20 " + y + "q4 4 8 0"); }
    switch (key) {
      case "drum": path("M8 20v16q16 9 32 0V20", "red"); oval(24, 20, 16, 6, "paper"); path("M9 24l8 14 7-12 7 12 8-14"); path("M8 6l12 10M40 6L28 16", undefined, 3); break;
      case "bell": path("M10 34q6-4 6-16q0-9 8-9t8 9q0 12 6 16z", "yellow"); circle(24, 39, 4, "wood"); circle(24, 7, 3, "wood"); break;
      case "horn": path("M4 21h22q8-2 16-9v24q-8-7-16-9H4z", "yellow"); path("M12 27v6h12v-6M14 21v-6M19 21v-6M24 21v-6"); break;
      case "keys": o("rect", { x: 5, y: 11, width: 38, height: 27, rx: 3, fill: "paper" }); path("M14.5 11v27M24 11v27M33.5 11v27"); [12, 21.5, 31].forEach(function (x) { o("rect", { x: x, y: 11, width: 5, height: 15, fill: "ink" }); }); break;
      case "guitar": path("M22 20q-9-2-9 6q0 3-3 5q-4 6 2 11t13-1q3-4 6-4q8-2 6-9z", "wood"); circle(21, 32, 4, "paper"); path("M25 28L41 8M38 5l6 5", undefined, 3.5); break;
      case "violin": path("M20 14q-8 0-7 8q4 4 0 8q-3 12 11 13q14-1 11-13q-4-4 0-8q1-8-7-8z", "hot"); path("M24 14V4M20 5h8M24 22v14M19 26v6M29 26v6"); path("M6 40L42 12", undefined, 2.5); break;
      case "clap": path("M9 28l7-14q4-3 4 2l-2 7l8-12q4-2 3 3l-5 12q6-3 6 1l-9 13q-6 5-11 0z", "yellow"); path("M26 38l11-6q6-6 3-12q-2-3-4 1l-2 5l-1-12q-3-4-4 1v9", "yellow"); path("M33 7l3-4M40 11l5-3M26 6V2"); break;
      case "stomp": path("M14 6h12v19q14 3 16 12v3H12z", "blue"); path("M12 34h30"); path("M6 44h10M22 45h12M38 44h7M8 36l-5-2"); break;
      case "wave": path("M15 42q-6-8-8-16q2-4 6 2l2 3V12q2-4 5 0v11V7q3-4 6 0v16V10q3-4 6 0v15l3-6q5-3 4 3l-6 15q-6 9-18 3z", "yellow"); path("M3 12q2-6 7-8M45 40q-2 4-5 5"); break;
      case "jump": circle(24, 9, 5, "yellow"); path("M24 15v13M24 19L12 10M24 19l12-9M24 28l-9 5l3 7M24 28l9 5l-3 7", undefined, 3.5); path("M12 45h24"); break;
      case "frog": circle(15, 14, 7, "green"); circle(33, 14, 7, "green"); oval(24, 28, 19, 14, "green"); [15, 33].forEach(function (x) { o("circle", { cx: x, cy: 14, r: 2.6, fill: "ink" }); }); path("M13 30q11 10 22 0"); break;
      case "cat": path("M9 24L8 6l11 8h10l11-8l-1 18", "yellow"); oval(24, 28, 16, 14, "yellow"); eyes(25); path("M21 31h6l-3 3z", "hot"); path("M4 30l9 1M4 37l10-3M44 30l-9 1M44 37l-10-3"); break;
      case "bear": circle(11, 13, 7, "wood"); circle(37, 13, 7, "wood"); circle(24, 26, 17, "wood"); eyes(22, 7); oval(24, 32, 8, 7, "paper"); o("circle", { cx: 24, cy: 29, r: 2.6, fill: "ink" }); mouth(33); break;
      case "rabbit": oval(16, 13, 5, 12, "paper"); oval(32, 13, 5, 12, "paper"); path("M16 6v13M32 6v13", undefined, 2); circle(24, 31, 14, "paper"); eyes(28); circle(24, 33, 2.4, "hot"); mouth(36); break;
      case "panda": circle(11, 13, 7, "ink"); circle(37, 13, 7, "ink"); circle(24, 26, 17, "paper"); oval(17, 23, 5, 6, "ink"); oval(31, 23, 5, 6, "ink"); [17, 31].forEach(function (x) { o("circle", { cx: x, cy: 22, r: 1.8, fill: "paper", "stroke-width": 0 }); }); oval(24, 32, 3, 2.4, "ink"); mouth(35); break;
      case "fox": path("M6 6l12 10h12L42 6l-1 20L24 44L7 26z", "hot"); path("M9 27q9 0 15 14q6-14 15-14L24 44z", "paper"); eyes(25, 7); circle(24, 40, 3, "ink"); break;
      case "duck": circle(22, 22, 16, "yellow"); path("M32 22q14-2 14 5t-16 4z", "hot"); o("circle", { cx: 26, cy: 17, r: 2.6, fill: "ink" }); path("M12 36q10 8 22 2"); break;
      case "pig": path("M9 19L8 6l12 7M39 19l1-13l-12 7", "pink"); circle(24, 27, 17, "pink"); eyes(22, 8); oval(24, 32, 9, 7, "paper"); eyes(32, 3); break;
      case "cow": path("M10 14Q4 10 7 3q3 7 9 7M38 14q6-4 3-11q-3 7-9 7", "wood"); oval(24, 24, 15, 16, "paper"); path("M11 18q2-8 10-9q2 10-10 9z", "ink"); eyes(23); oval(24, 36, 13, 8, "pink"); eyes(36, 5); break;
      case "monkey": circle(8, 25, 7, "wood"); circle(40, 25, 7, "wood"); circle(24, 24, 17, "wood"); path("M13 24q0-12 11-5q11-7 11 5q6 17-11 17T13 24z", "paper"); eyes(25, 5); mouth(33); break;
      case "lion": circle(24, 25, 21, "hot"); circle(24, 26, 14, "yellow"); eyes(22); path("M20 28h8l-4 4z", "wood"); mouth(33); break;
      case "tiger": circle(11, 13, 7, "hot"); circle(37, 13, 7, "hot"); circle(24, 26, 18, "hot"); path("M24 9v8M17 10l2 7M31 10l-2 7M7 24h7M8 31l7-2M41 24h-7M40 31l-7-2", undefined, 3); eyes(23, 7); oval(24, 34, 7, 5, "paper"); o("circle", { cx: 24, cy: 31, r: 2.4, fill: "ink" }); break;
      default: write(s, 24, 31, key, 22);
    }
    return s;
  }

  // A big square button: a picture over a short word. The word is also the button's name. o: { face(key): own
  // picture, name(key): own word, word: false hides the word, silent, cls }.
  function token(key, onclick, o) {
    o = o || {};
    var word = o.name ? o.name(key) : t(key);
    var b = btn("token" + (o.cls ? " " + o.cls : ""), undefined, function () { if (!o.silent) sound(key); if (onclick) onclick(key, b); });
    add(b, o.face ? o.face(key) : icon(key));
    if (o.word !== false) add(b, el("span", "word", word));
    b.setAttribute("aria-label", word);
    return b;
  }

  // Plays a row of keys one beat at a time, lighting nodes[i]. o: { nodes, stopAt: index of the first wrong beat
  // (marked "miss", nothing plays after it), delay (ms), done() }. With reduced motion the marks show at once.
  function beat(keys, o) {
    o = o || {};
    var nodes = o.nodes || [], stop = o.stopAt === undefined || o.stopAt === null || o.stopAt < 0 ? keys.length : o.stopAt, gap = 430, wait = o.delay || 0;
    var run = String(++runs);
    nodes.forEach(function (n) { n.classList.remove("now", "miss"); n.dataset.run = run; });
    function end() { if (stop < keys.length && nodes[stop]) nodes[stop].classList.add("miss"); if (o.done) o.done(); }
    keys.slice(0, stop).forEach(function (k, i) { sound(k, (wait + i * gap) / 1000); });
    if (document.body.classList.contains("rm")) { end(); return; }
    var i = 0;
    (function step() {
      var n = nodes[i - 1];
      if (nodes[0] && (!nodes[0].isConnected || nodes[0].dataset.run !== run)) return;
      if (n) n.classList.remove("now");
      if (i >= stop) { end(); return; }
      if (nodes[i]) nodes[i].classList.add("now");
      i++; setTimeout(step, gap);
    })();
  }
  var runs = 0;

  // A row of fillable places with a pad of tokens under it. o: { row: [key|null, ...] (or n: empty places), fixed:
  // [true, ...] places that cannot change, pad: [keys], face(key), name(key), word: false, takeBack, onChange(values) }.
  // Tap a pad token: it goes in the chosen place, else in the first empty one. Tap a place to choose it; tap a chosen
  // place again to empty it (takeBack: true empties what the child put there on the first tap). value() is the keys, or null until every place is full and
  // something has changed. values() keeps null for empty places.
  function slots(o) {
    var start = o.row ? o.row.slice() : [], fixed = o.fixed || [];
    while (!o.row && start.length < o.n) start.push(null);
    var got = start.slice(), own = [], held = null, touched = false;
    var node = el("div", "slots"), line = el("div", "row line"), keys = el("div", "row pads"), places = [];
    var word = function (k) { return o.name ? o.name(k) : t(k); };
    function draw() {
      places.forEach(function (p, i) {
        p.textContent = "";
        if (got[i] !== null) { add(p, o.face ? o.face(got[i]) : icon(got[i])); if (o.word !== false) add(p, el("span", "word", word(got[i]))); }
        p.classList.toggle("full", got[i] !== null);
        p.setAttribute("aria-label", (i + 1) + " " + (got[i] === null ? t("empty") : word(got[i])));
        if (!fixed[i]) p.setAttribute("aria-pressed", held === i ? "true" : "false");
      });
    }
    function changed() { touched = true; places.forEach(function (p) { p.classList.remove("miss", "now"); }); draw(); if (o.onChange) o.onChange(got.slice()); }
    function tap(i) {
      if (got[i] !== null && (held === i || (o.takeBack && own[i]))) { got[i] = null; own[i] = false; held = i; changed(); }
      else { held = held === i ? null : i; draw(); }
    }
    function put(key) { var i = held !== null ? held : got.indexOf(null); if (i < 0) return; got[i] = key; own[i] = true; held = null; changed(); }
    start.forEach(function (_, i) {
      var p = fixed[i] ? el("span", "slot fixed") : btn("slot", undefined, function () { tap(i); });
      if (fixed[i]) p.setAttribute("role", "img");
      places.push(p); add(line, p);
    });
    (o.pad || []).forEach(function (k) { add(keys, token(k, put, { face: o.face, name: o.name, word: o.word })); });
    add(node, line, keys); draw();
    return {
      node: node, line: line, pad: keys, places: places,
      value: function () { return touched && got.indexOf(null) < 0 ? got.slice() : null; },
      values: function () { return got.slice(); },
      set: function (i, k) { got[i] = k; own[i] = false; draw(); },
      mark: function (i, cls) { places[i].classList.add(cls); },
      play: function (p) { p = p || {}; p.nodes = places; beat(got, p); }
    };
  }

  // A balance scale held level by a prop until release(). left and right: { value: number or function, node or
  // nodes } or a plain number; .left and .right are the pans, so a game may put buttons in them. release(l, r)
  // removes the prop and tips the heavier side down; returns 1 (left heavier), -1 or 0. prop() levels it again.
  function scale(left, right) {
    var node = el("div", "scale"), a = el("div", "pan"), b = el("div", "pan"), sides = [left, right];
    [a, b].forEach(function (pan, i) {
      var side = sides[i], things = side && typeof side === "object" ? side.nodes || side.node || [] : [];
      [].concat(things).forEach(function (n) { add(pan, n); });
    });
    add(node, a, b, el("div", "beam"), el("div", "fulcrum"), el("div", "prop"));
    function weigh(side) { var v = side && typeof side === "object" ? side.value : side; return typeof v === "function" ? v() : v || 0; }
    return {
      node: node, left: a, right: b,
      release: function (l, r) { var x = l === undefined ? weigh(left) : l, y = r === undefined ? weigh(right) : r, d = x > y ? 1 : x < y ? -1 : 0; node.className = "scale free" + (d > 0 ? " down-left" : d < 0 ? " down-right" : ""); return d; },
      prop: function () { node.className = "scale"; }
    };
  }

  // n dots in rows of five (or o.per), for counting out an amount. o: { color, per }.
  function dots(n, o) {
    o = o || {};
    var per = o.per || 5, rows = Math.max(1, Math.ceil(n / per)), wide = Math.min(per, Math.max(1, n));
    var s = svg("svg", { viewBox: "0 0 " + wide * 14 + " " + rows * 14, class: "dots", role: "img", "aria-label": String(n) });
    s.style.width = wide * 14 + "px";
    for (var i = 0; i < n; i++) svg("circle", { cx: 7 + (i % per) * 14, cy: 7 + Math.floor(i / per) * 14, r: 5.5, fill: "var(--" + (o.color || "blue") + ")", stroke: "var(--ink)", "stroke-width": 1.5 }, s);
    return s;
  }

  // A bead, lantern or paint spot. kind: "circle" | "square" | "triangle" | "star" | "diamond" (left out: the
  // colour's own shape, as in F.MARK). size: "small" | "mid" | "big". Give a label when it stands alone.
  var SHAPES = {
    circle: "M20 4a16 16 0 1 0 .1 0z", square: "M6 6h28v28H6z", triangle: "M20 4L37 35H3z",
    star: "M20 2l5.3 11.5 12.7 1.5-9.4 8.6 2.5 12.4L20 29.8 8.9 36l2.5-12.4L2 15l12.7-1.5z", diamond: "M20 2l16 18-16 18L4 20z"
  };
  var OWN = { red: "circle", blue: "square", green: "triangle", yellow: "star", purple: "diamond" };
  function shape(color, kind, size, label) {
    var px = size === "small" ? 24 : size === "big" ? 46 : 34;
    var s = svg("svg", { viewBox: "0 0 40 40", width: px, height: px, class: "shape" });
    if (label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", label); } else s.setAttribute("aria-hidden", "true");
    svg("path", { d: SHAPES[kind || OWN[color] || "circle"], fill: "var(--" + (color || "paper") + ")", stroke: "var(--ink)", "stroke-width": 2.5, "stroke-linejoin": "round" }, s);
    return s;
  }

  // A matchstick chain of n shapes. kind: "triangle" (2n+1), "square" (3n+1), "pentagon" (4n+1), "house" (5n+1),
  // "ladder" (3n+2). o: { extra: spare sticks at the end, onTap(i), width: px }. Returns { node, sticks: the line
  // elements, groups: for each stick 0 (the fixed start), 1..n (its shape) or -1 (extra), count }.
  var CHAINS = {
    square: { step: 28, first: [[0, 2, 0, 30]], unit: [[0, 2, 28, 2], [28, 2, 28, 30], [0, 30, 28, 30]] },
    pentagon: { step: 30, first: [[0, 12, 0, 34]], unit: [[0, 12, 15, 2], [15, 2, 30, 12], [30, 12, 30, 34], [0, 34, 30, 34]] },
    house: { step: 28, first: [[0, 16, 0, 40]], unit: [[0, 16, 14, 2], [14, 2, 28, 16], [28, 16, 28, 40], [0, 40, 28, 40], [0, 16, 28, 16]] },
    ladder: { step: 24, first: [[0, 2, 0, 30], [0, 30, 0, 44]], unit: [[0, 2, 24, 2], [24, 2, 24, 30], [0, 30, 24, 30]] }
  };
  // The ladder: an end rung and a leg, then two rails and a rung per step (3n + 2).
  function sticks(kind, n, o) {
    o = o || {};
    var c = CHAINS[kind], list = [], groups = [];
    if (kind === "triangle") {
      // Up and down triangles side by side: corner i is low when even, high when odd.
      var corner = function (i) { return [i * 14, i % 2 ? 6 : 30]; }, join = function (a, b, g) { list.push(corner(a).concat(corner(b))); groups.push(g); };
      join(0, 1, 0);
      for (var j = 1; j <= n; j++) { join(j, j + 1, j); join(j - 1, j + 1, j); }
    } else c.first.forEach(function (p) { list.push(p); groups.push(0); });
    if (c) for (var i = 0; i < n; i++) c.unit.forEach(function (p) { list.push([p[0] + i * c.step, p[1], p[2] + i * c.step, p[3]]); groups.push(i + 1); });
    var end = c ? n * c.step : (n + 1) * 14;
    for (var k = 0; k < (o.extra || 0); k++) { list.push([end + 6 + k * 10, 6, end + 6 + k * 10, 32]); groups.push(-1); }
    var wide = end + (o.extra ? 6 + o.extra * 10 : 4) + 4;
    var s = svg("svg", { viewBox: "-4 -4 " + (wide + 4) + " 52", class: "sticks", role: "img", "aria-label": String(list.length) });
    s.style.width = o.width ? o.width + "px" : Math.min(340, (wide + 4) * 1.6) + "px";
    var lines = list.map(function (p, i) {
      var l = svg("line", { x1: p[0], y1: p[1], x2: p[2], y2: p[3], class: "stick" }, s);
      // Each stick has a match head, so touching sticks stay countable.
      svg("circle", { cx: p[0] + (p[2] - p[0]) * 0.12, cy: p[1] + (p[3] - p[1]) * 0.12, r: 2.6, fill: "var(--red)" }, s);
      if (o.onTap) { l.style.cursor = "pointer"; l.onclick = function () { if (!st.paused) o.onTap(i); }; }
      return l;
    });
    return { node: s, sticks: lines, groups: groups, count: list.length };
  }

  // A trail of stones (numbers in a row). o: { cells: [number|string|null|node], onTap(i) (cells become buttons),
  // tappable: [bool] }. set(i, value) rewrites a stone; jumps(labels, miss) writes a jump above each stone after the
  // first ("+3") and rings the stone "miss".
  function trail(o) {
    var node = el("div", "trail"), stones = [], tags = [];
    function face(c) { return c === null || c === undefined ? el("span", "", "?") : typeof c === "object" ? c : el("span", "", typeof c === "number" ? num(c) : c); }
    o.cells.forEach(function (c, i) {
      var step = el("div", "step"), tag = el("span", "jump"), can = o.onTap && (!o.tappable || o.tappable[i]);
      var stone = can ? btn("stone", undefined, function () { o.onTap(i); }) : el("span", "stone");
      add(stone, face(c)); add(step, tag, stone); add(node, step); stones.push(stone); tags.push(tag);
    });
    return {
      node: node, stones: stones,
      set: function (i, c) { stones[i].textContent = ""; add(stones[i], face(c)); },
      jumps: function (labels, miss) { labels.forEach(function (l, i) { if (tags[i + 1]) tags[i + 1].textContent = l; }); if (miss >= 0 && stones[miss]) stones[miss].classList.add("miss"); }
    };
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
        var box = el("div", "bin"), head = btn("head", typeof bin.label === "string" ? bin.label : undefined, function () { place(bin.id); });
        if (typeof bin.label !== "string") add(head, bin.label);
        box.ondragover = function (e) { e.preventDefault(); }; box.ondrop = function (e) { e.preventDefault(); place(bin.id); };
        add(box, head);
        cards.forEach(function (c) { if (where[c.id] === bin.id) add(box, face(c)); });
        add(shelf, box);
      });
    }
    add(node, tray, shelf); draw();
    return { node: node, value: function () { var out = []; for (var i = 0; i < cards.length; i++) { if (where[cards[i].id] === undefined) return null; out.push(cards[i].id + ":" + where[cards[i].id]); } return out.join(","); } };
  }

  // A row of minus / value / plus (a dial). step may be a list ([1, 5]): one pair of buttons each. value() is a number.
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

  // The music garden behind the opening and closing screens.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function ink(a) { a.stroke = "var(--ink)"; a["stroke-width"] = a["stroke-width"] || 2; return a; }
    o("circle", ink({ cx: 356, cy: 44, r: 22, fill: "var(--glow)" }));
    // A fence of organ pipes.
    for (var i = 0; i < 12; i++) {
      var h = 70 + ((i * 37) % 60), x = 20 + i * 31;
      var pipe = later(o("g", { class: "pipe" }), i);
      o("rect", ink({ x: x, y: 240 - h, width: 20, height: h, rx: 8, fill: "var(--" + ["soft", "paper", "glow"][i % 3] + ")" }), pipe);
      o("ellipse", { cx: x + 10, cy: 252 - h, rx: 6, ry: 3, fill: "var(--ink)" }, pipe);
    }
    // A bead string hanging overhead.
    o("path", { d: "M8 62Q200 118 392 62", fill: "none", stroke: "var(--wood)", "stroke-width": 3 });
    ["red", "blue", "yellow", "green", "purple", "red", "blue", "yellow", "green"].forEach(function (c, k) {
      var t0 = (k + 1) / 10, bx = 8 + 384 * t0, by = 62 + 112 * t0 * (1 - t0);
      var bead = shape(c); bead.setAttribute("x", bx - 10); bead.setAttribute("y", by - 8); bead.setAttribute("width", 20); bead.setAttribute("height", 20); s.appendChild(bead);
    });
    [[60, 36, "♪"], [140, 24, "♫"], [262, 30, "♪"], [318, 104, "♫"], [90, 128, "♪"]].forEach(function (p, k) {
      var n = later(o("g", { class: "note" }), k);
      write(n, p[0], p[1], p[2], 26, "night");
    });
    o("path", { d: "M0 250Q200 222 400 250V300H0z", fill: "var(--ground)" });
    [[26, 272], [104, 290], [300, 288], [384, 270], [200, 292]].forEach(function (p, k) {
      for (var j = 0; j < 5; j++) o("circle", { cx: p[0] + 6 * Math.cos(j * 1.257), cy: p[1] + 6 * Math.sin(j * 1.257), r: 4.5, fill: "var(--" + (k % 2 ? "hot" : "paper") + ")" });
      o("circle", { cx: p[0], cy: p[1], r: 4, fill: "var(--yellow)" });
    });
    // Drum on the left.
    var drum = o("g", { class: "drum" });
    o("path", ink({ d: "M30 214v40q38 18 76 0v-40", fill: "var(--red)" }), drum);
    o("path", { d: "M34 222l14 38 20-34 20 34 14-38", fill: "none", stroke: "var(--paper)", "stroke-width": 3 }, drum);
    o("ellipse", ink({ cx: 68, cy: 214, rx: 38, ry: 13, fill: "var(--paper)" }), drum);
    // Balance scale with a fruit on one pan.
    o("path", ink({ d: "M336 262l-14 0 14-66 14 66z", fill: "var(--wood)" }));
    o("path", { d: "M292 208L380 190", stroke: "var(--ink)", "stroke-width": 5, "stroke-linecap": "round" });
    [[292, 208], [380, 190]].forEach(function (p) {
      o("path", { d: "M" + p[0] + " " + p[1] + "l-16 24M" + p[0] + " " + p[1] + "l16 24", stroke: "var(--ink)", "stroke-width": 1.5 });
      o("path", ink({ d: "M" + (p[0] - 20) + " " + (p[1] + 24) + "q20 14 40 0z", fill: "var(--yellow)" }));
    });
    o("circle", ink({ cx: 292, cy: 224, r: 10, fill: "var(--hot)" }));
    // Two turning cogs.
    [[374, 136, 18], [348, 158, 12]].forEach(function (c) {
      var cog = o("g", { class: "cog" });
      o("circle", { cx: c[0], cy: c[1], r: c[2], fill: "none", stroke: "var(--wood)", "stroke-width": 7, "stroke-dasharray": (c[2] * 0.39).toFixed(1) }, cog);
      o("circle", ink({ cx: c[0], cy: c[1], r: c[2] - 4, fill: "var(--accent)" }), cog);
      o("circle", { cx: c[0], cy: c[1], r: 3, fill: "var(--ink)" }, cog);
    });
    var hop = o("g", { class: "hop" }), friend = trilli(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "♪"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = trilli(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = trilli(p); foot.replaceChild(f, friend); friend = f; }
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

  function play(config, o) {
    if (Array.isArray(config)) return beat(config, o);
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, trilli: trilli, level: level, num: num, money: money, expr: expr, math: math, evalExpr: evalExpr, tiles: tiles, pad: pad, blanks: blanks, icon: icon, token: token, sound: sound, slots: slots, scale: scale, dots: dots, shape: shape, sticks: sticks, trail: trail, beat: beat, speak: speak, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
