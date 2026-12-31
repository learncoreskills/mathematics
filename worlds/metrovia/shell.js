/* global window, document, performance, parent, setTimeout */
// The Metrovia harbour-workshop frame (shared by every Metrovia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The workshop is all sorted!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! It fits. Mètro is delighted!", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "L'atelier est prêt !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! C'est la bonne taille. Mètro est ravi !", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Mètro, the ruler-bug: the same shapes as the friend on the app's cards. The tail stretches when happy.
  function metro(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(40 100) scale(1.6)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    [[26, "metro-mark", "M22 -17v5M28 -18v8"], [38, "metro", "M34 -17v5M40 -18v8"]].forEach(function (p) {
      var seg = o("g", { class: "body" });
      o("circle", { cx: p[0], cy: -11, r: 10, fill: "var(--" + p[1] + ")" }, seg);
      o("path", { d: p[2], fill: "none", stroke: "var(--ink)", "stroke-width": 2, "stroke-linecap": "round" }, seg);
    });
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--metro-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--metro)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    var y = pose === "shrug" ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.4, cy: y - 2, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: pose === "shrug" ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
    o("path", { d: "M-5 -37l-5 -11M5 -37l5 -11", stroke: "var(--ink)", "stroke-width": 4, "stroke-linecap": "round" });
    [-10, 10].forEach(function (x) { o("circle", { cx: x, cy: -49, r: 3.5, fill: "var(--metro-mark)" }); });
    return s;
  }

  // Numbers as the child writes them: decimal comma and spaced thousands in French. Answers stay point-form strings.
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    if (st.lang !== "fr") return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }
  function qty(v, unit, places) { return num(v, places) + "\u00a0" + unit; }
  function money(v) { return st.lang === "fr" ? num(v, 2) + "\u00a0$" : "$" + num(v, 2); }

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
  // A row of move keys. keys: [[delta, symbol]]; a zero delta is left out.
  function keys(name, keyList, move, mark) {
    var row = el("div", "row");
    if (mark) { var m = el("span", "chip", MARK[mark] || ""); m.style.color = "var(--" + mark + ")"; add(row, m); }
    keyList.forEach(function (k) {
      if (!k[0]) return;
      var b = btn("", k[1], function () { move(k[0]); }); b.setAttribute("aria-label", (name ? name + " " : "") + (k[0] > 0 ? "+" : "−") + num(Math.abs(k[0]))); add(row, b);
    });
    return row;
  }

  // A ruler or number line. o: { min?, max, step? (1), minor? (small ticks per step), labelEvery?, big? (second jump),
  // unit?, object?: {at, length, colour?, move? (false = stuck), draw?(g, width)}, markers?: [{at, text?, colour?,
  // move? (false = fixed)}], onChange?(value) }. value() is the movable markers joined by "," (or, with none, the
  // object's start), null until each has been moved.
  function ruler(o) {
    var lo = o.min || 0, hi = o.max, step = o.step || 1, every = o.labelEvery || step, sub = o.minor || 1;
    var node = el("div", "line"), s = svg("svg", { viewBox: "0 0 340 100", role: "img" });
    var x = function (v) { return 18 + ((v - lo) / (hi - lo)) * 304; };
    svg("rect", { x: 6, y: 52, width: 328, height: 46, rx: 5, fill: "var(--soft)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    var n = Math.round((hi - lo) / step) * sub;
    for (var i = 0; i <= n; i++) {
      var v = round(lo + (i * step) / sub), major = Math.abs(v / every - Math.round(v / every)) < 1e-6;
      svg("path", { d: "M" + x(v) + " 52v" + (major ? 16 : i % sub === 0 ? 11 : 6), stroke: "var(--ink)", "stroke-width": major ? 2 : 1 }, s);
      if (major) write(s, x(v), 82, num(v), 11);
    }
    if (o.unit) write(s, 330, 95, o.unit, 11, "end");
    var over = svg("g", {}, s), extra = svg("g", {}, s), ob = o.object, obAt = ob ? ob.at || 0 : 0, obMoved = false, obG;
    if (ob) {
      obG = svg("g", { class: "thing" }, over);
      var w = x(lo + ob.length) - x(lo);
      if (ob.draw) ob.draw(obG, w);
      else svg("path", { d: "M0 -22H" + (w - 12) + "L" + w + " -11L" + (w - 12) + " 0H0Z", fill: "var(--" + (ob.colour || "yellow") + ")", stroke: "var(--ink)", "stroke-width": 2 }, obG);
    }
    var marks = (o.markers || []).map(function (m) {
      var g = svg("g", {}, over);
      svg("path", { d: "M0 52l-9 -16h18z", fill: "var(--" + (m.colour || "red") + ")", stroke: "var(--ink)", "stroke-width": 2 }, g);
      write(g, 0, 30, m.text !== undefined ? m.text : MARK[m.colour || "red"], 13);
      return { g: g, at: m.at === undefined ? lo : m.at, moved: false, move: m.move !== false, colour: m.colour || "red", text: m.text };
    });
    function draw() {
      if (ob) obG.setAttribute("transform", "translate(" + x(obAt) + " 50)");
      marks.forEach(function (m) { m.g.setAttribute("transform", "translate(" + x(m.at) + " 0)"); });
      s.setAttribute("aria-label", marks.map(function (m) { return num(m.at); }).join(", ") || (st.lang === "fr" ? "règle" : "ruler"));
    }
    function values() { return marks.map(function (m) { return m.at; }); }
    function value() {
      var movers = marks.filter(function (m) { return m.move; });
      if (movers.length) return movers.every(function (m) { return m.moved; }) ? movers.map(function (m) { return String(m.at); }).join(",") : null;
      return ob && obMoved ? String(obAt) : null;
    }
    function changed() { draw(); if (o.onChange) o.onChange(value()); }
    function jumps() { var b = o.big || 0; return [[-b, "⏪"], [-step, "◀"], [step, "▶"], [b, "⏩"]]; }
    add(node, s);
    marks.forEach(function (m) { if (m.move) add(node, keys(m.text || "", jumps(), function (d) { m.at = round(clamp(m.at + d, lo, hi)); m.moved = true; changed(); }, m.colour)); });
    if (ob && ob.move !== false) add(node, keys("", jumps(), function (d) { obAt = round(clamp(obAt + d, lo, Math.max(lo, hi - ob.length))); obMoved = true; changed(); }));
    draw();
    // span: a bracket between two values (arc: a hop), for showing the maths.
    function span(from, to, text, colour, arc) {
      var a = x(clamp(from, lo, hi)), b = x(clamp(to, lo, hi)), c = "var(--" + (colour || "hot") + ")";
      svg("path", { d: arc ? "M" + a + " 50Q" + (a + b) / 2 + " 8 " + b + " 50" : "M" + a + " 24v-7H" + b + "v7", fill: "none", stroke: c, "stroke-width": 3 }, extra);
      if (text !== undefined) write(extra, (a + b) / 2, arc ? 22 : 12, text, 13);
    }
    return {
      node: node, svg: s, x: x, value: value, values: values,
      set: function (i2, v2) { marks[i2].at = v2; draw(); },
      objectAt: function () { return obAt; }, setObject: function (v2) { obAt = v2; draw(); },
      span: function (from, to, text, colour) { span(from, to, text, colour); },
      arc: function (from, to, text, colour) { span(from, to, text, colour, true); },
      clear: function () { extra.textContent = ""; }
    };
  }

  // A round scale with a needle. o: { min?, max, step (tick), labelEvery?, at?, unit?, movable?, big?, sweep? (270),
  // labels?: {value: text} (replaces a number; "" hides it), onChange?(value) }. value() is null until moved.
  function dial(o) {
    var lo = o.min || 0, hi = o.max, step = o.step, every = o.labelEvery || step, sweep = o.sweep || 270;
    var at = o.at === undefined ? lo : o.at, moved = false, node = el("div", "dial-scale"), s = svg("svg", { viewBox: "-110 -110 220 220", role: "img" });
    var angle = function (v) { return -sweep / 2 + ((v - lo) / (hi - lo)) * sweep; };
    var point = function (v, r) { var a = (angle(v) * Math.PI) / 180; return [round(r * Math.sin(a)), round(-r * Math.cos(a))]; };
    svg("circle", { r: 106, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 4 }, s);
    for (var i = 0, n = Math.round((hi - lo) / step); i <= n; i++) {
      var v = round(lo + i * step), major = Math.abs(v / every - Math.round(v / every)) < 1e-6, a = point(v, major ? 86 : 92), b = point(v, 100);
      if (sweep >= 360 && i === n) break;
      svg("path", { d: "M" + a.join(" ") + "L" + b.join(" "), stroke: "var(--ink)", "stroke-width": major ? 3 : 1.5 }, s);
      var own = o.labels && o.labels[v] !== undefined ? o.labels[v] : major ? num(v) : "";
      if (own !== "") { var p = point(v, 70); write(s, p[0], p[1] + 4, own, 12); }
    }
    if (o.unit) write(s, 0, 50, o.unit, 15);
    var needle = svg("path", { d: "M-5 8L0 -90L5 8Z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 1.5 }, s);
    svg("circle", { r: 9, fill: "var(--ink)" }, s);
    function draw() { needle.setAttribute("transform", "rotate(" + angle(at) + ")"); }
    add(node, s);
    if (o.movable) add(node, keys("", [[-(o.big || 0), "⏪"], [-step, "◀"], [step, "▶"], [o.big || 0, "⏩"]], function (d) { at = round(clamp(at + d, lo, hi)); moved = true; draw(); if (o.onChange) o.onChange(at); }));
    draw();
    return { node: node, svg: s, point: point, value: function () { return moved ? String(at) : null; }, set: function (v2) { at = v2; draw(); } };
  }

  // A marked jug or thermometer. o: { kind? ("jug" | "thermo"), min?, max, step, labelEvery?, level?, unit?,
  // movable? (true), big?, pointer? (the keys move an arrow, not the liquid), colour?, labels?: {value: text},
  // onChange?(value) }. value() is null until moved; it is never written on screen.
  function jug(o) {
    var thermo = o.kind === "thermo", lo = o.min || 0, hi = o.max, step = o.step, every = o.labelEvery || step;
    var level = o.level === undefined ? lo : o.level, at = o.pointer ? lo : level, moved = false;
    var node = el("div", "jug"), s = svg("svg", { viewBox: "0 0 170 236", role: "img" });
    var left = thermo ? 62 : 36, right = thermo ? 86 : 112, y = function (v) { return 200 - ((v - lo) / (hi - lo)) * 176; };
    var glass = thermo ? "M62 14q12 -12 24 0V200H62Z" : "M36 12V212q0 8 8 8h60q8 0 8 -8V12";
    svg("path", { d: glass, fill: "var(--paper)" }, s);
    var water = svg("rect", { x: left, width: right - left, fill: "var(--" + (o.colour || (thermo ? "red" : "blue")) + ")", opacity: 0.75 }, s);
    var surface = svg("path", { stroke: "var(--ink)", "stroke-width": 2, fill: "none" }, s);
    if (thermo) svg("circle", { cx: 74, cy: 212, r: 18, fill: "var(--" + (o.colour || "red") + ")", stroke: "var(--ink)", "stroke-width": 3 }, s);
    for (var i = 0, n = Math.round((hi - lo) / step); i <= n; i++) {
      var v = round(lo + i * step), major = Math.abs(v / every - Math.round(v / every)) < 1e-6;
      svg("path", { d: "M" + right + " " + y(v) + "h" + (major ? -16 : -9), stroke: "var(--ink)", "stroke-width": major ? 2 : 1 }, s);
      var own = o.labels && o.labels[v] !== undefined ? o.labels[v] : major ? num(v) : "";
      if (own !== "") write(s, right + 6, y(v) + 4, own, 12, "start");
    }
    svg("path", { d: glass, fill: "none", stroke: "var(--ink)", "stroke-width": 3 }, s);
    if (o.unit) write(s, right + 28, 228, o.unit, 14);
    var extra = svg("g", {}, s);
    var arrow = o.pointer ? svg("path", { d: "M0 0l-18 -9v18z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, s) : null;
    function draw() {
      var top = y(level), bottom = thermo ? 206 : 218;
      water.setAttribute("y", top); water.setAttribute("height", bottom - top);
      surface.setAttribute("d", "M" + left + " " + top + "H" + right);
      if (arrow) arrow.setAttribute("transform", "translate(" + (left - 4) + " " + y(at) + ")");
      s.setAttribute("aria-label", st.lang === "fr" ? (thermo ? "thermomètre" : "récipient gradué") : (thermo ? "thermometer" : "marked jug"));
    }
    add(node, s);
    if (o.movable !== false) add(node, keys("", [[-(o.big || 0), "⏬"], [-step, "▼"], [step, "▲"], [o.big || 0, "⏫"]], function (d) {
      at = round(clamp(at + d, lo, hi)); if (!o.pointer) level = at; moved = true; draw(); if (o.onChange) o.onChange(at);
    }));
    draw();
    return {
      node: node, svg: s, y: y, value: function () { return moved ? String(at) : null; }, level: function () { return level; },
      set: function (v2) { level = v2; if (!o.pointer) at = v2; draw(); },
      mark: function (v2, colour) { svg("path", { d: "M" + (left - 14) + " " + y(v2) + "H" + (right + 2), stroke: "var(--" + (colour || "hot") + ")", "stroke-width": 4, "stroke-dasharray": "7 4" }, extra); }
    };
  }

  // A two-pan balance. o: { left?: node, right?: node, down? ("left" | "right" | "level") }. Put things (buttons too)
  // into .left and .right; set(side) says which side goes down.
  function balance(o) {
    o = o || {};
    var node = el("div", "balance"), s = svg("svg", { viewBox: "0 0 340 64", "aria-hidden": "true" });
    svg("path", { d: "M170 32L150 64h40Z", fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    var beam = svg("g", { class: "beam" }, s);
    svg("rect", { x: 75, y: 27, width: 190, height: 10, rx: 5, fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 }, beam);
    [85, 255].forEach(function (x) { svg("circle", { cx: x, cy: 32, r: 6, fill: "var(--ink)" }, beam); });
    svg("circle", { cx: 170, cy: 32, r: 7, fill: "var(--ink)" }, s);
    var pans = el("div", "pans"), a = el("div", "pan"), b = el("div", "pan");
    if (o.left) add(a, o.left);
    if (o.right) add(b, o.right);
    function set(down) {
      var t2 = down === "left" ? -1 : down === "right" ? 1 : 0;
      beam.style.transform = "rotate(" + t2 * 10 + "deg)"; a.style.transform = "translateY(" + -t2 * 14 + "px)"; b.style.transform = "translateY(" + t2 * 14 + "px)";
      node.setAttribute("data-down", down || "level");
    }
    add(pans, a, b); add(node, s, pans); set(o.down);
    return { node: node, left: a, right: b, set: set };
  }

  // A square grid. o: { cols, rows, rects?: [{x,y,w,h}] (the shape, in cells; default the whole grid), marked?: ["x,y"],
  // tap? (true), rowButton? (true), sides?: [{x,y,text}] (in cell units, may sit just outside), lines? (true),
  // colour?, onChange?(count) }. value() is the marked count as a string, or null until the child has marked.
  function cells(o) {
    var rects = o.rects || [{ x: 0, y: 0, w: o.cols, h: o.rows }], list = [], on = {}, rect = {}, moved = false, order = [];
    var size = Math.min(40, 280 / o.cols, 220 / o.rows), node = el("div", "cells");
    var s = svg("svg", { viewBox: "-30 -22 " + (o.cols * size + 60) + " " + (o.rows * size + 44), role: "img" });
    s.style.width = (o.cols * size + 60) + "px";
    for (var y = 0; y < o.rows; y++) for (var x = 0; x < o.cols; x++) {
      if (!rects.some(function (r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; })) continue;
      (function (key, cx, cy) {
        list.push(key);
        var g = svg("g", {}, s);
        rect[key] = [svg("rect", { x: cx, y: cy, width: size, height: size, stroke: o.lines === false ? "none" : "var(--ink)", "stroke-width": 1.5 }, g), write(g, cx + size / 2, cy + size / 2 + 4, "●", 11)];
        rect[key][1].setAttribute("pointer-events", "none");
        if (o.tap !== false) { g.style.cursor = "pointer"; g.addEventListener("click", function () { if (st.paused) return; if (on[key]) unmark(key); else mark(key); changed(); }); }
      })(x + "," + y, x * size, y * size);
    }
    var extra = svg("g", {}, s);
    (o.sides || []).forEach(function (q) { write(s, q.x * size, q.y * size + 5, q.text, 14); });
    function mark(key) { if (rect[key] && !on[key]) { on[key] = true; order.push(key); } }
    function unmark(key) { if (on[key]) { delete on[key]; order.splice(order.indexOf(key), 1); } }
    function draw() {
      list.forEach(function (k) { rect[k][0].setAttribute("fill", on[k] ? "var(--" + (o.colour || "yellow") + ")" : "var(--paper)"); rect[k][1].style.display = on[k] ? "" : "none"; });
      s.setAttribute("aria-label", (st.lang === "fr" ? "quadrillage" : "grid"));
    }
    function changed() { moved = true; draw(); if (o.onChange) o.onChange(order.length); }
    add(node, s);
    if (o.tap !== false) {
      var row = el("div", "row"), less = btn("", "−", function () { if (order.length) unmark(order[order.length - 1]); changed(); });
      var more = btn("", "+", function () { var k = list.filter(function (k2) { return !on[k2]; })[0]; if (k) mark(k); changed(); });
      less.setAttribute("aria-label", "−1"); more.setAttribute("aria-label", "+1"); add(row, less, more);
      if (o.rowButton !== false) add(row, btn("", "+ ▭▭▭", function () {
        var k = list.filter(function (k2) { return !on[k2]; })[0]; if (k) { var line = k.split(",")[1]; list.forEach(function (k2) { if (k2.split(",")[1] === line) mark(k2); }); }
        changed();
      }));
      add(node, row);
    }
    (o.marked || []).forEach(mark); draw();
    return {
      node: node, svg: s, size: size, extra: extra, value: function () { return moved ? String(order.length) : null; }, count: function () { return order.length; },
      marked: function () { return order.slice(); }, set: function (keys2) { on = {}; order = []; keys2.forEach(mark); draw(); }
    };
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

  // The harbour workshop behind the opening and closing screens: gulls, sea, pier, crane, scale, jug and ruler.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 200, cy: 46, r: 24 }, "glow");
    [[110, 40], [285, 64]].forEach(function (p, k) { later(o("path", { class: "gull", d: "M" + p[0] + " " + p[1] + "q9 -10 18 0q9 -10 18 0", fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" }), k); });
    shape("rect", { x: -4, y: 196, width: 408, height: 108 }, "blue");
    [214, 232].forEach(function (y, k) { later(o("path", { class: "wave", d: "M-30 " + y + "q20 -9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0", fill: "none", stroke: "var(--paper)", "stroke-width": 3, "stroke-linecap": "round" }), k); });
    // Crane with a crate on a rope, left.
    shape("path", { d: "M18 250V70h14v180z" }, "wood"); shape("path", { d: "M18 70h90v12H18z" }, "wood");
    o("path", { d: "M32 82l30 0M32 110l40 -28", stroke: "var(--ink)", "stroke-width": 3, fill: "none" });
    var load = o("g", { class: "rope" });
    o("path", { d: "M92 82v62", stroke: "var(--ink)", "stroke-width": 3 }, load);
    shape("rect", { x: 72, y: 142, width: 40, height: 34, rx: 3 }, "wood", load);
    o("path", { d: "M72 142l40 34M112 142l-40 34", stroke: "var(--ink)", "stroke-width": 1.5 }, load);
    // Barrel with a balance scale and a jug, right.
    shape("path", { d: "M300 190h78q14 32 0 64h-78q-14 -32 0 -64z" }, "wood");
    o("path", { d: "M295 206h88M295 238h88", stroke: "var(--ink)", "stroke-width": 2.5 });
    shape("path", { d: "M324 190v-46h6v46z" }, "soft");
    o("path", { d: "M300 148h54M300 148l-10 22M300 148l10 22M354 148l-10 22M354 148l10 22", stroke: "var(--ink)", "stroke-width": 2.5, fill: "none" });
    [300, 354].forEach(function (x) { shape("path", { d: "M" + (x - 14) + " 170h28q-14 14 -28 0z" }, "yellow"); });
    shape("path", { d: "M362 190v-34h22v34z" }, "paper"); shape("path", { d: "M362 172h22v18h-22z" }, "blue"); o("path", { d: "M362 164h8M362 172h8M362 180h8", stroke: "var(--ink)", "stroke-width": 1.5 });
    // Pier and the long ruler along its edge.
    shape("rect", { x: -4, y: 254, width: 408, height: 50 }, "ground");
    shape("rect", { x: 10, y: 256, width: 380, height: 20, rx: 3 }, "yellow");
    for (var i = 1; i < 38; i++) o("path", { d: "M" + (10 + i * 10) + " 256v" + (i % 5 ? 6 : 11), stroke: "var(--ink)", "stroke-width": i % 5 ? 1 : 2 });
    var hop = o("g", { class: "hop" }), friend = metro(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "▮"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = metro(""), check = btn("primary", ui("check"), judge);
    function tell(text) { say.textContent = text || ""; }
    function pose(p) { var f = metro(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, slots: slots, num: num, qty: qty, money: money, pad: pad, ruler: ruler, dial: dial, jug: jug, balance: balance, cells: cells, metro: metro, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
