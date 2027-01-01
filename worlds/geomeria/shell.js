/* global window, document, performance, parent, setTimeout */
// The Geomeria paper frame (shared by every Geomeria game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(tier, n) }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "It is all folded!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! It snaps into shape.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Tout est plié !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Tout s'emboîte.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Kubo, the paper fox: the same shapes as the friend on the app's cards.
  function kubo(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(44 104) scale(1.75)" }, s), down = pose === "shrug";
    function o(tag, a, token, to) { if (token) a.fill = "var(--" + token + ")"; return svg(tag, a, to || g); }
    var ears = o("g", { class: "ears" });
    [-1, 1].forEach(function (k) { o("path", { d: "M" + 4 * k + " -36L" + 20 * k + " -53L" + 19 * k + " -24Z", transform: down ? "rotate(" + 8 * k + " " + 12 * k + " -30)" : "" }, "kubo-ear", ears); });
    o("path", { d: "M14 -6L43 -22L22 -25Z" }, "kubo-ear");
    o("ellipse", { cx: -10, cy: -3, rx: 6, ry: 4 }, "kubo-dark"); o("ellipse", { cx: 10, cy: -3, rx: 6, ry: 4 }, "kubo-dark");
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18 }, "kubo");
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9 }, "belly");
    o("path", { d: "M-9 -19h18L0 -9Z" }, "belly");
    var y = down ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2 }, "ink"); o("circle", { cx: x - 1.35, cy: y - 1.8, r: 1.6 }, "paper"); });
    o("path", { d: down ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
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

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }
  // Numbers as the child writes them: decimal comma and spaced thousands in French. Answers stay point-form strings.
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
      if (k === "⌫") b.setAttribute("aria-label", "⌫");
      if (k === "." && o && o.decimal === false) b.style.visibility = "hidden";
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; draw(); } };
  }

  // Shape and solid names in the child's language: { n, f } (f: feminine in French).
  var NAMES = {
    circle: ["circle", "cercle"], oval: ["oval", "ovale"], semicircle: ["half circle", "demi-disque"], triangle: ["triangle", "triangle"], rtriangle: ["triangle", "triangle"],
    square: ["square", "carré"], rectangle: ["rectangle", "rectangle"], pentagon: ["pentagon", "pentagone"], hexagon: ["hexagon", "hexagone"], heptagon: ["heptagon", "heptagone"], octagon: ["octagon", "octogone"],
    quadrilateral: ["quadrilateral", "quadrilatère"], rhombus: ["rhombus", "losange"], parallelogram: ["parallelogram", "parallélogramme"], trapezoid: ["trapezoid", "trapèze"], kite: ["kite", "cerf-volant"],
    cube: ["cube", "cube"], cuboid: ["cuboid", "pavé droit"], sphere: ["sphere", "sphère", 1], cylinder: ["cylinder", "cylindre"], cone: ["cone", "cône"], pyramid: ["square pyramid", "pyramide à base carrée", 1],
    tetra: ["triangular pyramid", "pyramide à base triangulaire", 1], triprism: ["triangular prism", "prisme triangulaire"], pentprism: ["pentagonal prism", "prisme pentagonal"], hexprism: ["hexagonal prism", "prisme hexagonal"],
    pentpyramid: ["pentagonal pyramid", "pyramide pentagonale", 1], hexpyramid: ["hexagonal pyramid", "pyramide hexagonale", 1], octahedron: ["octahedron", "octaèdre"]
  };
  function nameOf(kind) { var d = NAMES[kind]; return { n: d ? d[st.lang === "fr" ? 1 : 0] : kind, f: st.lang === "fr" && !!(d && d[2]) }; }

  // Flat shapes in a -50..50 box (y down).
  function regular(n, r) { var out = []; for (var i = 0; i < n; i++) { var a = (i / n) * 2 * Math.PI; out.push([r * Math.sin(a), -r * Math.cos(a)]); } return out; }
  var SHAPES = {
    triangle: [[0, -40], [40, 30], [-40, 30]], rtriangle: [[-32, -36], [40, 32], [-32, 32]], square: [[-32, -32], [32, -32], [32, 32], [-32, 32]], rectangle: [[-44, -23], [44, -23], [44, 23], [-44, 23]],
    quadrilateral: [[-30, -34], [36, -22], [28, 32], [-40, 20]], rhombus: [[0, -45], [28, 0], [0, 45], [-28, 0]], parallelogram: [[-28, -24], [44, -24], [28, 24], [-44, 24]], trapezoid: [[-22, -25], [22, -25], [44, 25], [-44, 25]],
    kite: [[0, -44], [28, -14], [0, 44], [-28, -14]], pentagon: regular(5, 42), hexagon: regular(6, 42), heptagon: regular(7, 42), octagon: regular(8, 42)
  };
  // The corners of a shape after stretch (sx, sy) and turn (degrees, clockwise). o.points replaces the kind's own.
  function points(kind, o) {
    o = o || {};
    var a = ((o.turn || 0) * Math.PI) / 180, sx = o.sx || 1, sy = o.sy || 1, c = Math.cos(a), s = Math.sin(a);
    return (o.points || SHAPES[kind] || []).map(function (p) { var x = p[0] * sx, y = p[1] * sy; return [Math.round((x * c - y * s) * 100) / 100, Math.round((x * s + y * c) * 100) / 100]; });
  }
  // A paper shape. o: { kind, points?, turn?, sx?, sy?, size? (px), color? (token), mark? (true adds the colour's
  // shape), outline? (no fill), dashed?, corners? (dots), label? }.
  function shape(o) {
    var size = o.size || 72, s = svg("svg", { viewBox: "-52 -52 104 104", class: "paper", width: size, height: size }), color = o.color || "accent";
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); } else s.setAttribute("aria-hidden", "true");
    var paint = { fill: o.outline ? "none" : "var(--" + color + ")", stroke: "var(--ink)", "stroke-width": 3, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" };
    if (o.dashed) paint["stroke-dasharray"] = "6 5";
    var turn = "rotate(" + (o.turn || 0) + ")", pts = [];
    function mix(tag, a) { for (var k in paint) a[k] = paint[k]; return svg(tag, a, s); }
    function fold(d, t) { if (!o.outline) svg("path", { d: d, fill: "var(--paper)", opacity: 0.35, transform: t || "" }, s); }
    if (!o.points && (o.kind === "circle" || o.kind === "oval")) {
      var rx = (o.kind === "circle" ? 40 : 46) * (o.sx || 1), ry = (o.kind === "circle" ? 40 : 27) * (o.sy || 1);
      mix("ellipse", { cx: 0, cy: 0, rx: rx, ry: ry, transform: turn });
      fold("M" + -rx + " 0A" + rx + " " + ry + " 0 0 1 0 " + -ry + "L0 0Z", turn);
    } else if (!o.points && o.kind === "semicircle") {
      mix("path", { d: "M-42 18A42 42 0 0 1 42 18Z", transform: turn });
      fold("M-42 18A42 42 0 0 1 0 -24L0 18Z", turn);
    } else {
      pts = points(o.kind, o);
      mix("polygon", { points: pts.map(function (p) { return p.join(","); }).join(" ") });
      var cx = 0, cy = 0; pts.forEach(function (p) { cx += p[0] / pts.length; cy += p[1] / pts.length; });
      fold("M" + cx + " " + cy + "L" + pts[0].join(" ") + "L" + pts[1].join(" ") + "Z");
    }
    if (o.corners) pts.forEach(function (p) { svg("circle", { cx: p[0], cy: p[1], r: 5, fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 1.5 }, s); });
    if (o.mark && MARK[color]) write(s, 0, 6, MARK[color], 18, "paper");
    return s;
  }

  // Solids. mesh(kind) gives { v: [[x,y,z]] (y up), f: [[vertex indexes]], e: [[a,b]] } for the flat-faced ones.
  function mesh(kind) {
    var v = [], f = [], i;
    function ring(n, r, y, turn) { for (var k = 0; k < n; k++) { var a = (k / n) * 2 * Math.PI + (turn || 0); v.push([r * Math.sin(a), y, r * Math.cos(a)]); } }
    function prism(n, r, h, turn) { ring(n, r, -h, turn); ring(n, r, h, turn); var lo = [], hi = []; for (i = 0; i < n; i++) { lo.push(i); hi.push(n + i); f.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]); } f.push(lo, hi); }
    function cone(n, r, h, turn) { ring(n, r, -h, turn); v.push([0, h, 0]); var lo = []; for (i = 0; i < n; i++) { lo.push(i); f.push([i, (i + 1) % n, n]); } f.push(lo); }
    var q = Math.PI / 4;
    if (kind === "cube") prism(4, Math.SQRT2, 1, q);
    else if (kind === "cuboid") { prism(4, Math.SQRT2, 1, q); v.forEach(function (p) { p[0] *= 1.55; p[1] *= 0.8; p[2] *= 0.9; }); }
    else if (kind === "triprism") prism(3, 1.25, 1.15);
    else if (kind === "pentprism") prism(5, 1.2, 1);
    else if (kind === "hexprism") prism(6, 1.2, 1);
    else if (kind === "pyramid") cone(4, 1.4, 0.9, q);
    else if (kind === "tetra") cone(3, 1.35, 0.9);
    else if (kind === "pentpyramid") cone(5, 1.3, 1);
    else if (kind === "hexpyramid") cone(6, 1.3, 1);
    else if (kind === "octahedron") { v = [[1.4, 0, 0], [0, 0, 1.4], [-1.4, 0, 0], [0, 0, -1.4], [0, 1.4, 0], [0, -1.4, 0]]; for (i = 0; i < 4; i++) f.push([i, (i + 1) % 4, 4], [i, (i + 1) % 4, 5]); }
    else return null;
    var seen = {}, e = [];
    f.forEach(function (face) { face.forEach(function (a, k) { var b = face[(k + 1) % face.length], key = Math.min(a, b) + "-" + Math.max(a, b); if (!seen[key]) { seen[key] = 1; e.push([a, b]); } }); });
    return { v: v, f: f, e: e };
  }
  function spin(p, turn, tilt) {
    var a = (turn * Math.PI) / 180, b = (tilt * Math.PI) / 180, x = p[0] * Math.cos(a) + p[2] * Math.sin(a), z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
    return [x, p[1] * Math.cos(b) - z * Math.sin(b), p[1] * Math.sin(b) + z * Math.cos(b)];
  }
  // Which faces look at the viewer (all our solids are convex), and how lit each is.
  function facing(face, p, mid) {
    var a = p[face[0]], b = p[face[1]], c = p[face[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    var n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = 0;
    for (var k = 0; k < 3; k++) { var m = 0; face.forEach(function (i) { m += p[i][k] / face.length; }); out += n[k] * (m - mid[k]); }
    var len = (Math.hypot(n[0], n[1], n[2]) || 1) * (out < 0 ? -1 : 1);
    return { seen: n[2] / len > 0.001, light: (-0.5 * n[0] + 0.75 * n[1] + 0.43 * n[2]) / len };
  }
  function paintFace(to, pts, color, light) {
    var d = pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    var face = svg("polygon", { points: d, fill: "var(--" + color + ")", stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }, to);
    svg("polygon", { points: d, fill: light > 0.55 ? "var(--paper)" : "var(--ink)", opacity: Math.min(0.5, Math.abs(light - 0.55) * 0.6).toFixed(2), "pointer-events": "none" }, to);
    return face;
  }
  // A flat-shaded solid. o: { turn? (degrees), tilt? (look from above), size?, color?, lying? (round ones, prisms),
  // xray? (hidden edges dashed), paint? {face: color}, dots? [vertex] | "all", strips? [edge] | "all", label? }.
  // The node has .mesh (flat-faced solids) and .seen (visible face indexes).
  function solid(kind, o) {
    o = o || {};
    var size = o.size || 96, color = o.color || "accent", s = svg("svg", { viewBox: "-52 -52 104 104", class: "paper", width: size, height: size });
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); } else s.setAttribute("aria-hidden", "true");
    var g = svg("g", o.lying ? { transform: "rotate(90)" } : {}, s), ink = { stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" };
    function draw(tag, a, fill) { a.fill = fill ? "var(--" + fill + ")" : "none"; for (var k in ink) if (a[k] === undefined) a[k] = ink[k]; return svg(tag, a, g); }
    function shade(d) { svg("path", { d: d, fill: "var(--ink)", opacity: 0.18 }, g); }
    if (kind === "sphere") {
      draw("circle", { cx: 0, cy: 0, r: 42 }, color); shade("M30 -29A42 42 0 0 1 -29 30A52 52 0 0 0 30 -29Z");
      svg("ellipse", { cx: -15, cy: -17, rx: 11, ry: 8, fill: "var(--paper)", opacity: 0.7 }, g);
      draw("ellipse", { cx: 0, cy: 0, rx: 42, ry: 13, "stroke-width": 1, "stroke-dasharray": "4 4" });
    } else if (kind === "cylinder") {
      draw("path", { d: "M-30 -30V30A30 11 0 0 0 30 30V-30" }, color); shade("M8 -20V41A30 11 0 0 0 30 30V-30Z");
      draw("ellipse", { cx: 0, cy: -30, rx: 30, ry: 11 }, color); svg("ellipse", { cx: 0, cy: -30, rx: 30, ry: 11, fill: "var(--paper)", opacity: 0.4 }, g);
    } else if (kind === "cone") {
      draw("path", { d: "M0 -44L-34 28A34 12 0 0 0 34 28Z" }, color); shade("M0 -44L9 40A34 12 0 0 0 34 28Z");
    } else {
      var m = mesh(kind), turn = o.turn === undefined ? 25 : o.turn, tilt = o.tilt === undefined ? 22 : o.tilt;
      var far = Math.max.apply(null, m.v.map(function (p) { return Math.hypot(p[0], p[1], p[2]); })), k2 = 48 / far;
      var p = m.v.map(function (q) { return spin(q, turn, tilt); }), mid = [0, 0, 0];
      p.forEach(function (q) { for (var k = 0; k < 3; k++) mid[k] += q[k] / p.length; });
      var at = p.map(function (q) { return [q[0] * k2, -q[1] * k2]; }), seen = [], front = {};
      m.f.forEach(function (face, i) { var l = facing(face, p, mid); if (!l.seen) return; seen.push(i); face.forEach(function (a, k) { var b = face[(k + 1) % face.length]; front[a] = front[b] = 1; front[Math.min(a, b) + "-" + Math.max(a, b)] = 1; }); paintFace(g, face.map(function (j) { return at[j]; }), (o.paint && o.paint[i]) || color, l.light); });
      function segment(edge, a) { a.d = "M" + at[edge[0]].join(" ") + "L" + at[edge[1]].join(" "); return svg("path", a, g); }
      var hidden = function (edge) { return !front[Math.min(edge[0], edge[1]) + "-" + Math.max(edge[0], edge[1])]; };
      if (o.xray) m.e.forEach(function (edge) { if (hidden(edge)) segment(edge, { stroke: "var(--ink)", "stroke-width": 1.5, "stroke-dasharray": "4 4", fill: "none" }); });
      m.e.forEach(function (edge, i) { if (o.strips === "all" || (o.strips && o.strips.indexOf(i) >= 0)) segment(edge, { stroke: "var(--blue)", "stroke-width": 5, "stroke-linecap": "round", fill: "none", opacity: hidden(edge) ? 0.55 : 1 }); });
      at.forEach(function (q, i) { if (o.dots === "all" || (o.dots && o.dots.indexOf(i) >= 0)) svg("circle", { cx: q[0], cy: q[1], r: 4.5, fill: "var(--red)", stroke: "var(--ink)", "stroke-width": 1.5, opacity: front[i] ? 1 : 0.55 }, g); });
      s.mesh = m; s.seen = seen;
    }
    return s;
  }
  // A stack of unit cubes. heights[row][col], row 0 at the back. o: { turn?, tilt?, size?, color?, label? }.
  function cubes(heights, o) {
    o = o || {};
    var turn = o.turn === undefined ? 35 : o.turn, tilt = o.tilt === undefined ? 30 : o.tilt, rows = heights.length, cols = heights[0].length;
    var tall = Math.max(1, Math.max.apply(null, heights.map(function (r) { return Math.max.apply(null, r); }))), unit = mesh("cube"), list = [];
    function put(x, y, z) { return spin([x - cols / 2, y - tall / 2, z - rows / 2], turn, tilt); }
    heights.forEach(function (r, z) { r.forEach(function (h, x) { for (var y = 0; y < h; y++) list.push({ at: [x, y, z], depth: put(x + 0.5, y + 0.5, z + 0.5)[2] }); }); });
    list.sort(function (a, b) { return a.depth - b.depth; });
    var far = Math.hypot(cols, rows, tall) / 2, k = 48 / far, size = o.size || 150, s = svg("svg", { viewBox: "-52 -52 104 104", class: "paper", width: size, height: size });
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); } else s.setAttribute("aria-hidden", "true");
    var floor = [put(0, 0, 0), put(cols, 0, 0), put(cols, 0, rows), put(0, 0, rows)].map(function (q) { return (q[0] * k).toFixed(1) + "," + (-q[1] * k).toFixed(1); }).join(" ");
    svg("polygon", { points: floor, fill: "var(--soft)", stroke: "var(--ink)", "stroke-width": 1, "stroke-dasharray": "3 3" }, s);
    list.forEach(function (c) {
      var p = unit.v.map(function (q) { return put(c.at[0] + (q[0] + 1) / 2, c.at[1] + (q[1] + 1) / 2, c.at[2] + (q[2] + 1) / 2); }), mid = put(c.at[0] + 0.5, c.at[1] + 0.5, c.at[2] + 0.5);
      unit.f.forEach(function (face) { var l = facing(face, p, mid); if (l.seen) paintFace(s, face.map(function (j) { return [p[j][0] * k, -p[j][1] * k]; }), o.color || "accent", l.light); });
    });
    return s;
  }

  // A - / + pair (turn, slide, swing, open). onStep gets -1 or 1 (or -big, big). o: { big?, icons? [less, more],
  // show? (write the label between) }.
  function nudge(label, onStep, o) {
    o = o || {};
    var node = el("div", "row nudge"), icons = o.icons || ["−", "+"], buttons = [];
    function one(sign, by, text) { var b = btn("step", text, function () { onStep(sign * by); }); b.setAttribute("aria-label", label + " " + (sign < 0 ? "−" : "+") + by); buttons.push(b); add(node, b); }
    if (o.big) one(-1, o.big, icons[0] + icons[0]);
    one(-1, 1, icons[0]);
    if (o.show) add(node, el("span", "word", label));
    one(1, 1, icons[1]);
    if (o.big) one(1, o.big, icons[1] + icons[1]);
    return { node: node, buttons: buttons };
  }

  // A dot grid or a square grid made of real buttons; a point or cell is [x, y], x from the left, y counted downwards.
  // o: { cols, rows, mode? "dots"|"cells", pick? "path" (dots default) | "toggle" (cells default) | "none", step? (px),
  // points? [[x,y]] (only these get a button), labels? {"x,y": "A"}, color?, onPick?([x,y]), onChange?(picked) }.
  // In a path, tapping the last point takes it back and tapping the first closes it (3 or more).
  // Returns { node, value() ("x,y;x,y" or null), picked(), closed(), set(list, closed), clear(), at(x,y) (its button),
  // mark(x,y,cls), line(a,b,{color,dashed,width}), poly(points,{color}), px(x,y), layer (svg under the buttons) }.
  function grid(o) {
    var cells = o.mode === "cells", how = o.pick || (cells ? "toggle" : "path"), step = o.step || Math.min(48, Math.floor(336 / o.cols));
    var w = o.cols * step, h = o.rows * step, node = el("div", "grid " + (cells ? "cells" : "dots")), picked = [], closed = false, keys = {};
    node.style.width = w + "px"; node.style.height = h + "px";
    var layer = svg("svg", { viewBox: "0 0 " + w + " " + h, width: w, height: h, "aria-hidden": "true" }), under = svg("g", {}, layer), over = svg("g", {}, layer);
    add(node, layer);
    function px(x, y) { return [(x + 0.5) * step, (y + 0.5) * step]; }
    function line(a, b, q, to) { q = q || {}; var p = px(a[0], a[1]), r = px(b[0], b[1]); var at = { d: "M" + p.join(" ") + "L" + r.join(" "), stroke: "var(--" + (q.color || "ink") + ")", "stroke-width": q.width || 4, "stroke-linecap": "round", fill: "none" }; if (q.dashed) at["stroke-dasharray"] = "7 6"; return svg("path", at, to || over); }
    function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }
    function draw() {
      under.textContent = "";
      for (var k in keys) keys[k].setAttribute("aria-pressed", "false");
      picked.forEach(function (p) { var b = keys[p.join(",")]; if (b) b.setAttribute("aria-pressed", "true"); });
      if (how === "path") { for (var i = 1; i < picked.length; i++) line(picked[i - 1], picked[i], { color: o.color || "blue" }, under); if (closed) line(picked[picked.length - 1], picked[0], { color: o.color || "blue" }, under); }
    }
    function tap(p) {
      if (o.onPick) o.onPick(p);
      if (how === "none") return;
      var i = -1; picked.forEach(function (q, k) { if (same(p, q)) i = k; });
      if (how === "toggle") { if (i < 0) picked.push(p); else picked.splice(i, 1); }
      else if (closed) { closed = false; }
      else if (i === picked.length - 1 && i >= 0) picked.pop();
      else if (i === 0 && picked.length > 2) closed = true;
      else if (i < 0) picked.push(p);
      draw(); if (o.onChange) o.onChange(picked);
    }
    function cell(x, y) {
      var b = btn("pt", undefined, function () { tap([x, y]); }), name = o.labels && o.labels[x + "," + y];
      b.style.left = x * step + "px"; b.style.top = y * step + "px"; b.style.width = step + "px"; b.style.height = step + "px";
      b.setAttribute("aria-label", name || x + 1 + " " + (y + 1)); b.setAttribute("aria-pressed", "false");
      if (name) add(b, el("span", "name", name));
      keys[x + "," + y] = b; add(node, b);
    }
    if (o.points) o.points.forEach(function (p) { cell(p[0], p[1]); });
    else for (var y = 0; y < o.rows; y++) for (var x = 0; x < o.cols; x++) cell(x, y);
    function value() {
      if (!picked.length) return null;
      var list = picked.map(function (p) { return p.join(","); });
      return (how === "toggle" ? list.sort() : list).join(";");
    }
    return {
      node: node, layer: over, value: value, px: px, picked: function () { return picked.slice(); }, closed: function () { return closed; },
      set: function (list, shut) { picked = list.slice(); closed = !!shut; draw(); }, clear: function () { picked = []; closed = false; over.textContent = ""; draw(); },
      at: function (x, y) { return keys[x + "," + y]; }, mark: function (x, y, cls) { keys[x + "," + y].classList.add(cls); },
      line: function (a, b, q) { return line(a, b, q); },
      poly: function (list, q) { q = q || {}; return svg("polygon", { points: list.map(function (p) { return px(p[0], p[1]).join(","); }).join(" "), fill: "var(--" + (q.color || "glow") + ")", opacity: 0.6, stroke: "var(--ink)", "stroke-width": 2 }, over); }
    };
  }

  // Direction d in degrees, counter-clockwise from east, at distance r.
  function ray(d, r) { var a = (d * Math.PI) / 180; return [Math.round(r * Math.cos(a) * 100) / 100, Math.round(-r * Math.sin(a) * 100) / 100]; }
  // Two arms from one vertex. o: { a (measure, 0..359), base? (direction of the first arm), len? (arm, up to 52),
  // size? (px), color?, mark? "arc" (default) | "square" | "none", labels? [vertex, first, second], label? }.
  // Returns the svg; node.set(a, base) redraws.
  function angle(o) {
    var s = svg("svg", { viewBox: "-60 -60 120 120", class: "paper", width: o.size || 150, height: o.size || 150 });
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); } else s.setAttribute("aria-hidden", "true");
    s.set = function (a, base) {
      base = base === undefined ? o.base || 0 : base; s.textContent = "";
      var len = o.len || 46, p = ray(base, len), q = ray(base + a, len), mark = o.mark || "arc";
      if (mark === "square") { var u = ray(base, 12), v = ray(base + a, 12); svg("path", { d: "M" + u.join(" ") + "L" + (u[0] + v[0]) + " " + (u[1] + v[1]) + "L" + v.join(" "), fill: "none", stroke: "var(--hot)", "stroke-width": 2.5 }, s); }
      else if (mark === "arc" && a > 0) svg("path", { d: "M0 0L" + ray(base, 15).join(" ") + "A15 15 0 " + (a > 180 ? 1 : 0) + " 0 " + ray(base + a, 15).join(" ") + "Z", fill: "var(--" + (o.color || "glow") + ")", stroke: "var(--hot)", "stroke-width": 2 }, s);
      svg("path", { d: "M" + p.join(" ") + "L0 0L" + q.join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, s);
      svg("circle", { cx: 0, cy: 0, r: 3.5, fill: "var(--ink)" }, s);
      if (o.labels) [[0, 0], p, q].forEach(function (pt, i) { var out = i ? ray(i === 1 ? base : base + a, len + 8) : ray(base + a / 2 + 180, 10); write(s, out[0], out[1] + 4, o.labels[i], 11); });
    };
    s.set(o.a, o.base);
    return s;
  }
  // A see-through protractor with two scales over (optional) angle arms. o: { angle? (arms at base and base+angle),
  // base?, turn? (protractor, counter-clockwise degrees), dx?, dy? (its centre), full? (square view, for arms that point
  // down), size? (px wide), label? }. Returns { node, set({ angle, base, turn, dx, dy }) }.
  function protractor(o) {
    var state = { angle: o.angle, base: o.base || 0, turn: o.turn || 0, dx: o.dx || 0, dy: o.dy || 0 }, size = o.size || 320;
    var high = o.full ? 220 : 132, s = svg("svg", { viewBox: "-110 " + (o.full ? -110 : -112) + " 220 " + high, class: "paper", width: size, height: Math.round((size * high) / 220) });
    if (o.label) { s.setAttribute("role", "img"); s.setAttribute("aria-label", o.label); }
    var arms = svg("g", {}, s), tool = svg("g", {}, s);
    svg("path", { d: "M-100 0A100 100 0 0 1 100 0L100 8L-100 8Z", fill: "var(--paper)", "fill-opacity": 0.45, stroke: "var(--ink)", "stroke-width": 1.5 }, tool);
    for (var d = 0; d <= 180; d += 5) { var a = ray(d, 100), b = ray(d, d % 10 ? 96 : 92); svg("path", { d: "M" + a.join(" ") + "L" + b.join(" "), stroke: "var(--ink)", "stroke-width": d % 10 ? 0.6 : 1 }, tool); }
    for (var n = 0; n <= 180; n += 10) { var out = ray(n, 84), inner = ray(n, 68); write(tool, out[0], out[1] + 2, String(180 - n), 7); write(tool, inner[0], inner[1] + 2, String(n), 6, "blue"); }
    svg("path", { d: "M-100 0H100M0 5V-14", stroke: "var(--hot)", "stroke-width": 1.2, fill: "none" }, tool);
    svg("circle", { cx: 0, cy: 0, r: 3, fill: "none", stroke: "var(--hot)", "stroke-width": 1.2 }, tool);
    function set(next) {
      for (var k in next) state[k] = next[k];
      arms.textContent = "";
      if (state.angle !== undefined && state.angle !== null) {
        svg("path", { d: "M" + ray(state.base, 106).join(" ") + "L0 0L" + ray(state.base + state.angle, 106).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, arms);
        svg("circle", { cx: 0, cy: 0, r: 3, fill: "var(--ink)" }, arms);
      }
      tool.setAttribute("transform", "translate(" + state.dx + " " + state.dy + ") rotate(" + -state.turn + ")");
    }
    set({});
    return { node: s, set: set };
  }
  // A ruler from 0 to len cm. o: { px? (per cm, 24), label? }. node.at(cm) is where a mark sits, in px from the left.
  function ruler(len, o) {
    o = o || {};
    var step = o.px || 24, w = len * step + 24, s = svg("svg", { viewBox: "0 0 " + w + " 38", width: w, height: 38, class: "ruler", role: "img", "aria-label": o.label || "cm" });
    svg("rect", { x: 1, y: 1, width: w - 2, height: 36, rx: 4, fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    for (var i = 0; i <= len * 2; i++) svg("path", { d: "M" + (12 + (i * step) / 2) + " 1v" + (i % 2 ? 7 : 13), stroke: "var(--ink)", "stroke-width": i % 2 ? 1 : 1.5 }, s);
    for (var n = 0; n <= len; n++) write(s, 12 + n * step, 29, String(n), 11);
    s.at = function (cm) { return 12 + cm * step; };
    return s;
  }

  // Tap an item, then its target: a sorter for drawn shapes. items: [{ id, pic (node), label, text? }].
  function pick2(items, bins) { return sorter(items, bins); }

  // Tap a tile, then a slot (or a slot, then a tile): number sentences, plans, flowcharts, hints. slots: a list of
  // { id, label? } and plain strings (fixed signs between slots). tiles: [{ id, text?, pic?, label? }]. o: { reuse?
  // (a tile may fill several slots), onChange? }. Tapping a filled slot with nothing held empties it.
  // Returns { node, value() (tile ids in slot order, "" for an empty slot, null until something is placed), get(slot),
  // set(slot, tile), mark(slot, cls), full() }.
  function slots(list, tiles, o) {
    o = o || {};
    var put = {}, held = null, open = null, node = el("div", "slots"), line = el("div", "row sentence"), tray = el("div", "row"), views = {}, faces = {};
    var ids = list.filter(function (s) { return typeof s !== "string"; }).map(function (s) { return s.id; });
    function tile(id) { return tiles.filter(function (x) { return String(x.id) === String(id); })[0]; }
    function face(into, x) { if (x.pic !== undefined) add(into, typeof x.pic === "string" ? el("span", "pic", x.pic) : x.pic.cloneNode(true)); if (x.text !== undefined) add(into, el("span", "", String(x.text))); }
    function place(slot, id) {
      if (!o.reuse) ids.forEach(function (s) { if (put[s] === id) delete put[s]; });
      put[slot] = id; held = null; open = null; draw(); if (o.onChange) o.onChange(value());
    }
    function draw() {
      list.forEach(function (s) {
        if (typeof s === "string") return;
        var b = views[s.id], id = put[s.id]; b.textContent = "";
        if (id === undefined) add(b, el("span", "hole", s.label || "?")); else face(b, tile(id));
        b.setAttribute("aria-pressed", open === s.id ? "true" : "false");
        b.setAttribute("aria-label", (s.label || s.id) + (id === undefined ? "" : ": " + (tile(id).label || tile(id).text || id)));
      });
      tiles.forEach(function (x) {
        var used = !o.reuse && ids.some(function (s) { return put[s] === x.id; });
        faces[x.id].disabled = used; faces[x.id].setAttribute("aria-pressed", held === x.id ? "true" : "false");
      });
    }
    function value() { return ids.some(function (s) { return put[s] !== undefined; }) ? ids.map(function (s) { return put[s] === undefined ? "" : put[s]; }).join(",") : null; }
    list.forEach(function (s) {
      if (typeof s === "string") { add(line, el("span", "sign", s)); return; }
      var b = btn("slot", undefined, function () {
        if (held !== null) place(s.id, held);
        else if (put[s.id] !== undefined) { delete put[s.id]; draw(); if (o.onChange) o.onChange(value()); }
        else { open = open === s.id ? null : s.id; draw(); }
      });
      views[s.id] = b; add(line, b);
    });
    tiles.forEach(function (x) {
      var b = btn("card tile", undefined, function () { if (open !== null) place(open, x.id); else { held = held === x.id ? null : x.id; draw(); } });
      face(b, x); if (x.label) b.setAttribute("aria-label", x.label); faces[x.id] = b; add(tray, b);
    });
    add(node, line, tray); draw();
    return {
      node: node, value: value, get: function (s) { return put[s] === undefined ? null : put[s]; }, set: function (s, id) { place(s, id); },
      mark: function (s, cls) { views[s].classList.add(cls); }, full: function () { return ids.every(function (s) { return put[s] !== undefined; }); }
    };
  }

  function speak(text) { if (st.sound && window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }
  function say(key, o) { speak(t(key, o)); }

  // The folded-paper meadow behind the opening and closing screens: paper mountains, a turning pinwheel, a house by a
  // mirror pond, three paper birds.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.53).toFixed(2) + "s"; return node; }
    function paper(d, fill, to) { return o("path", { d: d, fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" }, to); }
    paper("M352 16l10 16 18 2-12 14 4 18-16-8-16 8 2-18-12-12 18-4z", "glow");
    [[58, 46], [214, 32]].forEach(function (p, i) { var c = later(o("g", { class: "drift" }), i); paper("M" + p[0] + " " + p[1] + "l16-14 14 6 16-10 22 18z", "paper", c); paper("M" + (p[0] + 30) + " " + (p[1] - 8) + "l16-10 22 18z", "soft", c); });
    [[-30, 262, 100, 130], [110, 262, 96, 112], [236, 262, 104, 150]].forEach(function (m) {
      paper("M" + m[0] + " " + m[1] + "l" + m[2] + " " + -m[3] + " " + m[2] + " " + m[3] + "z", "paper");
      paper("M" + (m[0] + m[2]) + " " + (m[1] - m[3]) + "l" + m[2] + " " + m[3] + " " + -m[2] * 0.6 + " 0z", "soft");
    });
    [[130, 70, "red"], [196, 92, "blue"], [270, 60, "purple"]].forEach(function (b, i) {
      var g = later(o("g", { class: "flap" }), i), x = b[0], y = b[1];
      paper("M" + x + " " + y + "l-18-12 12 16zM" + x + " " + y + "l18-12 -12 16z", "paper", g);
      paper("M" + (x - 7) + " " + (y + 4) + "l7-4 7 4-7 7z", b[2], g);
    });
    o("path", { d: "M0 262Q200 236 400 262V300H0z", fill: "var(--ground)" });
    // Pinwheel on the left.
    o("path", { d: "M52 196v72", stroke: "var(--wood)", "stroke-width": 7, "stroke-linecap": "round" });
    var wheel = o("g", { class: "spin" });
    [["red", "M52 196L52 154L80 182Z"], ["yellow", "M52 196L94 196L66 224Z"], ["blue", "M52 196L52 238L24 210Z"], ["green", "M52 196L10 196L38 168Z"]].forEach(function (q) { paper(q[1], q[0], wheel); });
    o("circle", { cx: 52, cy: 196, r: 5, fill: "var(--ink)" });
    // A house made of a square and a triangle, and its mirror pond.
    o("ellipse", { cx: 336, cy: 274, rx: 58, ry: 16, fill: "var(--bg-top)", stroke: "var(--ink)", "stroke-width": 2 });
    paper("M308 214h48v46h-48z", "paper"); paper("M300 214l32-34 32 34z", "red"); paper("M324 236h16v24h-16z", "wood");
    o("path", { d: "M308 268h48M300 272l32 14 32-14", fill: "none", stroke: "var(--paper)", "stroke-width": 2.5, opacity: 0.8 });
    var hop = o("g", { class: "hop" }), friend = kubo(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "◆"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), msg = el("div", "say panel"), actions = el("div", "row");
    msg.setAttribute("role", "status");
    var friend = kubo(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = kubo(p); foot.replaceChild(f, friend); friend = f; }
    function judge() {
      if (over) return;
      var given = r.answer();
      if (given === null || given === undefined || given === "") { msg.textContent = ui("more"); return; }
      tries++;
      var ok = !!r.judge(given);
      if (!ok && tries < TRIES) { pose("shrug"); tone(160, 0.2); board.classList.remove("no"); void board.offsetWidth; board.classList.add("no"); msg.textContent = ui("again"); if (r.explain) { var w = r.explain(given); if (w) msg.textContent = w; } return; }
      over = true; check.disabled = true; pose(ok ? "happy" : "shrug"); if (ok) { chime(); party(); } else tone(200, 0.3);
      if (!ok && r.explain) r.explain(given);
      msg.textContent = ok ? (r.praise || ui("yes")) : ui("reveal") + " " + (r.solution || "");
      if (r.celebrate) r.celebrate(ok);
      var item = { type: "item", competencyId: cfg.competency, questionId: r.id, correct: ok, attempts: tries, hintsUsed: 0, correctAnswer: ok ? String(given) : String(r.example), submittedAnswer: String(given), timeMs: Math.round(clock() - asked) };
      items.push(item); send(item);
      var next = btn("primary", ui("next"), function () { at++; if (at < TOTAL) show(); else finish(); });
      add(actions, next); next.focus();
    }
    add(actions, check); add(foot, friend, msg);
    add(app, lights, goal, board, actions, foot);
    r.show(board, function (text) { msg.textContent = text; });
    // Kindergarten plays without reading: the wish is read at each round start when sound is on.
    var theme = document.getElementById("world-theme");
    if (st.sound && (r.voice || (theme && theme.getAttribute("data-variant") === "k"))) speak(r.speech || r.goal);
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, int: int, pick: pick, shuffle: shuffle, level: level, num: num, pad: pad, say: say, speak: speak,
    sorter: sorter, pick2: pick2, slots: slots, stepper: stepper, choice: choice, bar: bar, table: table, nudge: nudge, grid: grid, angle: angle, protractor: protractor, ruler: ruler, ray: ray,
    shape: shape, points: points, solid: solid, mesh: mesh, cubes: cubes, nameOf: nameOf, kubo: kubo, MARK: MARK, lang: function () { return st.lang; } };
})();
