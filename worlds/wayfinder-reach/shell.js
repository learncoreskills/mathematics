/* global window, document, performance, parent, setTimeout */
// The Wayfinder Reach frame (shared by every Wayfinder Reach game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "You found the way!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Bousso is there.", yes2: "The route lights up!", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple",
      left: "left", right: "right", up: "up", down: "down", forward: "forward", back: "back", turnLeft: "turn left", turnRight: "turn right", quarter: "quarter turn", half: "half turn", threeQuarter: "three-quarter turn", whole: "whole turn", cw: "clockwise", acw: "anticlockwise", across: "across", upAxis: "up", place: "Place", removeLast: "Remove last", clear: "Clear" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Tu as trouvé le chemin !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Bousso est arrivé.", yes2: "La route s'allume !", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet",
      left: "gauche", right: "droite", up: "haut", down: "bas", forward: "avance", back: "recule", turnLeft: "tourne à gauche", turnRight: "tourne à droite", quarter: "quart de tour", half: "demi-tour", threeQuarter: "trois quarts de tour", whole: "tour complet", cw: "sens des aiguilles d'une montre", acw: "sens inverse", across: "vers la droite", upAxis: "vers le haut", place: "Poser", removeLast: "Enlever le dernier", clear: "Effacer" }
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

  // Bousso, the compass dragon: the same shapes as the friend on the app's cards.
  function bousso(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(2)" }, s), low = pose === "shrug" ? 1.5 : 0;
    function o(tag, a, to) { return svg(tag, a, to || g); }
    o("path", { d: "M14 -7q18 6 14 -10q-2 -10 -10 -4", fill: "none", stroke: "var(--bousso)", "stroke-width": 7, "stroke-linecap": "round" });
    ["M-23.4 -22.5L-28.1 -27.7L-15.4 -22.5Z", "M-12.5 -34.3L-12.3 -45.4L-4.5 -34.3Z", "M4.5 -34.3L12.3 -45.4L12.5 -34.3Z", "M15.4 -22.5L28.1 -27.7L23.4 -22.5Z"].forEach(function (d) { o("path", { d: d, fill: "var(--bousso-dark)" }); });
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--bousso-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--bousso)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    o("circle", { cx: 0, cy: -9.9, r: 7, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.5 });
    var needle = o("g", { class: "needle" });
    o("path", { d: "M0 -15.9l3 6h-6Z", fill: "var(--red)" }, needle);
    o("path", { d: "M0 -3.9l3 -6h-6Z", fill: "var(--needle)" }, needle);
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: -27 + low, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.35, cy: -28.8 + low, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: pose === "shrug" ? "M-4 -16q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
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

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Screen text only: answers, examples and ids stay language-neutral ("B3", "3,5", "NE", "F,L,F", decimal point).
  function fr() { return st.lang === "fr"; }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    text = text.replace("-", "−");
    if (!fr()) return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }
  function pt(x, y) { return "(" + num(x) + (fr() ? " ; " : ", ") + num(y) + ")"; }
  var DIRS = { N: ["north", "nord"], NE: ["north-east", "nord-est"], E: ["east", "est"], SE: ["south-east", "sud-est"], S: ["south", "sud"], SW: ["south-west", "sud-ouest"], W: ["west", "ouest"], NW: ["north-west", "nord-ouest"] };
  // code is N NE E SE S SW W NW; letter is what the screen shows (French O, SO, NO).
  function dir(code) { return { letter: fr() ? String(code).replace(/W/g, "O") : String(code), name: DIRS[code][fr() ? 1 : 0] }; }
  function write(s, x, y, text, size, token) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (token || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }
  function fill(node, content) { node.textContent = ""; if (content === undefined || content === null) return; if (typeof content === "object") node.appendChild(content); else node.textContent = String(content); }

  // A row of four nudge arrows (up is dy = +1), with an optional Place button in the middle.
  function nudge(onMove, onPlace) {
    var node = el("div", "pad");
    [["←", -1, 0, "left"], ["↑", 0, 1, "up"], ["place"], ["↓", 0, -1, "down"], ["→", 1, 0, "right"]].forEach(function (k) {
      if (k[0] === "place") { if (onPlace) add(node, btn("place", ui("place"), onPlace)); return; }
      var b = btn("", k[0], function () { onMove(k[1], k[2]); }); b.setAttribute("aria-label", ui(k[3])); add(node, b);
    });
    return { node: node };
  }

  // A board of cells, row 1 at the bottom. c and r count from 0; a cell's ref is letter + number ("B3").
  // o: { cols, rows, labels (false hides them), cell(c,r) -> content, onTap(c,r,ref), pick (keeps one selected cell:
  // value() is its ref; with more than 6 columns or rows arrows nudge it) }.
  // Returns { node, set(c,r,content), at(c,r), mark(c,r,cls), ref(c,r), value(), select(c,r) }.
  function grid(o) {
    var labels = o.labels !== false, node = el("div"), board = el("div", "board"), cells = {}, sel = null;
    node.style.width = "100%"; node.style.display = "flex"; node.style.flexDirection = "column"; node.style.gap = "8px";
    if (o.pick && (o.cols > 6 || o.rows > 6)) board.classList.add("big");
    board.style.gridTemplateColumns = (labels ? "20px " : "") + "repeat(" + o.cols + ",minmax(0,1fr))";
    function ref(c, r) { return String.fromCharCode(65 + c) + (r + 1); }
    function select(c, r) {
      if (sel) cells[ref(sel[0], sel[1])].setAttribute("aria-pressed", "false");
      sel = c === null ? null : [c, r];
      if (sel) cells[ref(c, r)].setAttribute("aria-pressed", "true");
    }
    function make(c, r) {
      var tap = o.onTap || o.pick, b = tap ? btn("cell", undefined, function () { if (o.pick) select(c, r); if (o.onTap) o.onTap(c, r, ref(c, r)); }) : el("div", "cell");
      b.setAttribute("aria-label", ref(c, r)); if (o.pick) b.setAttribute("aria-pressed", "false");
      if (o.cell) fill(b, o.cell(c, r));
      cells[ref(c, r)] = b; return b;
    }
    for (var r = o.rows - 1; r >= 0; r--) {
      if (labels) add(board, el("div", "head", String(r + 1)));
      for (var c = 0; c < o.cols; c++) add(board, make(c, r));
    }
    if (labels) { add(board, el("div", "head", "")); for (var k = 0; k < o.cols; k++) add(board, el("div", "head", String.fromCharCode(65 + k))); }
    add(node, board);
    if (o.pick && (o.cols > 6 || o.rows > 6)) add(node, nudge(function (dx, dy) {
      var from = sel || [Math.floor(o.cols / 2), Math.floor(o.rows / 2)];
      var c = Math.min(o.cols - 1, Math.max(0, from[0] + dx)), r = Math.min(o.rows - 1, Math.max(0, from[1] + dy));
      select(c, r); if (o.onTap) o.onTap(c, r, ref(c, r));
    }).node);
    return {
      node: node, ref: ref, select: select,
      at: function (c, r) { return cells[ref(c, r)]; },
      set: function (c, r, content) { fill(cells[ref(c, r)], content); },
      mark: function (c, r, cls) { cells[ref(c, r)].classList.add(cls); },
      value: function () { return sel ? ref(sel[0], sel[1]) : null; }
    };
  }

  // A point board with axes. o: { xmin=0, xmax, ymin=0, ymax, every (number every n lines), pick (false: display
  // only), onTap(x,y) (the marker moved), onPlace(x,y) (adds a Place button) }. Small boards (7 lines or fewer each
  // way) have a button on every point; larger ones are tapped then fine-tuned with arrows. value() is "x,y" or null.
  // Drawing (all return the SVG element, in the "drawn" layer): point(x,y,{token,text,shape:"dot"|"square"|"star"}),
  // segment([x,y],[x,y],{token,dashed}), polygon([[x,y]..],{token,dashed,fill}), mirror("x"|"y", at) draws the line
  // x = at or y = at, clearDrawn(). Also get(), set(x,y), px(x), py(y), svg.
  function plane(o) {
    var x0 = o.xmin || 0, x1 = o.xmax, y0 = o.ymin || 0, y1 = o.ymax, nx = x1 - x0, ny = y1 - y0, every = o.every || 1;
    var u = 300 / Math.max(nx, ny), pad = 22, W = nx * u + 2 * pad, H = ny * u + 2 * pad;
    var node = el("div", "plane"), field = el("div", "field"), s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": pt(x0, y0) + " – " + pt(x1, y1) });
    var cur = null, spots = {}, pick = o.pick !== false, small = nx <= 6 && ny <= 6;
    function px(x) { return pad + (x - x0) * u; }
    function py(y) { return H - pad - (y - y0) * u; }
    svg("rect", { x: 0, y: 0, width: W, height: H, rx: 8, fill: "var(--paper)" }, s);
    var ax = Math.min(x1, Math.max(x0, 0)), ay = Math.min(y1, Math.max(y0, 0));
    for (var x = x0; x <= x1; x++) svg("path", { d: "M" + px(x) + " " + py(y0) + "V" + py(y1), stroke: "var(--night)", "stroke-width": x === ax ? 2.5 : 0.7, opacity: x === ax ? 1 : 0.5 }, s);
    for (var y = y0; y <= y1; y++) svg("path", { d: "M" + px(x0) + " " + py(y) + "H" + px(x1), stroke: "var(--night)", "stroke-width": y === ay ? 2.5 : 0.7, opacity: y === ay ? 1 : 0.5 }, s);
    var size = Math.max(nx, ny) > 12 ? 10 : 13;
    for (x = x0; x <= x1; x++) if (x % every === 0 && !(x === ax && ay === y0 && x0 < 0)) write(s, px(x) - (x === ax && x0 < 0 ? 8 : 0), py(ay) + size + 3, num(x), size);
    for (y = y0; y <= y1; y++) if (y % every === 0 && y !== ay) write(s, px(ax) - 11, py(y) + size / 3, num(y), size);
    var drawn = svg("g", {}, s), mark = svg("g", { visibility: "hidden" }, s);
    svg("circle", { r: 9, fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, mark);
    svg("circle", { r: 2.5, fill: "var(--paper)" }, mark);
    function set(x, y) {
      if (cur && spots[cur]) spots[cur].setAttribute("aria-pressed", "false");
      if (x === null || x === undefined) { cur = null; mark.setAttribute("visibility", "hidden"); return; }
      cur = [x, y]; mark.setAttribute("visibility", "visible"); mark.setAttribute("transform", "translate(" + px(x) + " " + py(y) + ")");
      if (spots[cur]) spots[cur].setAttribute("aria-pressed", "true");
    }
    function move(x, y) { set(x, y); if (o.onTap) o.onTap(x, y); }
    add(field, s); add(node, field);
    if (pick && small) {
      for (x = x0; x <= x1; x++) for (y = y0; y <= y1; y++) (function (x, y) {
        var b = btn("spot", undefined, function () { move(x, y); });
        b.setAttribute("aria-label", pt(x, y)); b.setAttribute("aria-pressed", "false");
        b.style.left = (px(x) / W) * 100 + "%"; b.style.top = (py(y) / H) * 100 + "%"; b.style.width = (u / W) * 100 + "%";
        spots[[x, y]] = b; add(field, b);
      })(x, y);
    }
    if (pick && !small) s.addEventListener("click", function (e) {
      var box = s.getBoundingClientRect(); if (st.paused || !box.width) return;
      var x = Math.round(((e.clientX - box.left) / box.width * W - pad) / u) + x0, y = Math.round((H - pad - (e.clientY - box.top) / box.height * H) / u) + y0;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) move(x, y);
    });
    var place = pick && o.onPlace ? function () { if (cur) o.onPlace(cur[0], cur[1]); } : null;
    if (pick && !small) add(node, nudge(function (dx, dy) {
      var from = cur || [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)];
      move(Math.min(x1, Math.max(x0, from[0] + dx)), Math.min(y1, Math.max(y0, from[1] + dy)));
    }, place).node);
    else if (place) add(node, btn("primary", ui("place"), place));
    function line(points, closed, a) {
      a = a || {};
      var d = points.map(function (p, i) { return (i ? "L" : "M") + px(p[0]) + " " + py(p[1]); }).join("") + (closed ? "Z" : "");
      var attrs = { d: d, fill: a.fill ? "var(--" + a.fill + ")" : "none", "fill-opacity": 0.35, stroke: "var(--" + (a.token || "ink") + ")", "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" };
      if (a.dashed) attrs["stroke-dasharray"] = "7 5";
      return svg("path", attrs, drawn);
    }
    return {
      node: node, svg: s, px: px, py: py, set: set,
      get: function () { return cur ? { x: cur[0], y: cur[1] } : null; },
      value: function () { return cur ? cur[0] + "," + cur[1] : null; },
      point: function (x, y, a) {
        a = a || {};
        var g = svg("g", { transform: "translate(" + px(x) + " " + py(y) + ")" }, drawn), f = { fill: "var(--" + (a.token || "blue") + ")", stroke: "var(--ink)", "stroke-width": 2 };
        if (a.shape === "square") { f.x = -6; f.y = -6; f.width = 12; f.height = 12; svg("rect", f, g); }
        else if (a.shape === "star") { f.d = "M0 -10L3 -3L10 -3L4 2L6 9L0 5L-6 9L-4 2L-10 -3L-3 -3Z"; svg("path", f, g); }
        else { f.r = 7; svg("circle", f, g); }
        if (a.text) write(g, 0, -11, a.text, 13);
        return g;
      },
      segment: function (p, q, a) { return line([p, q], false, a); },
      polygon: function (points, a) { return line(points, true, a); },
      mirror: function (axis, at) { return line(axis === "x" ? [[at, y0], [at, y1]] : [[x0, at], [x1, at]], false, { token: "purple", dashed: true }); },
      clearDrawn: function () { drawn.textContent = ""; }
    };
  }

  // Robot moves on a board, judged without drawing. moves: a "F,L,F" string or a list. F forward, B back, L and R
  // turn on the spot, H half turn, N E S W step that way without turning. o: { cols, rows, start: {c,r,dir}, rocks:
  // [[c,r]] }. Returns { frames (positions, the start first), bumped (stopped at the edge or a rock), end }.
  var HEAD = ["N", "E", "S", "W"], STEP = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
  function drive(o, moves) {
    var list = typeof moves === "string" ? moves.split(",").filter(Boolean) : moves;
    var at = { c: o.start.c, r: o.start.r, dir: o.start.dir || "N" }, frames = [at], bumped = false;
    function blocked(c, r) { return c < 0 || r < 0 || c >= o.cols || r >= o.rows || (o.rocks || []).some(function (k) { return k[0] === c && k[1] === r; }); }
    for (var i = 0; i < list.length && !bumped; i++) {
      var m = list[i], h = HEAD.indexOf(at.dir), next = { c: at.c, r: at.r, dir: at.dir };
      if (m === "L") next.dir = HEAD[(h + 3) % 4];
      else if (m === "R") next.dir = HEAD[(h + 1) % 4];
      else if (m === "H") next.dir = HEAD[(h + 2) % 4];
      else {
        var d = STEP[m === "F" || m === "B" ? at.dir : m], k = m === "B" ? -1 : 1;
        next.c += d[0] * k; next.r += d[1] * k;
        if (blocked(next.c, next.r)) { bumped = true; break; }
      }
      frames.push(at = next);
    }
    return { frames: frames, bumped: bumped, end: at };
  }

  // A robot with a visible nose on a grid (row 0 at the bottom). o: as drive(), plus goal: [c,r], labels (letters and
  // numbers), marks: [{c,r,text}]. Returns { node, run(moves, done?) -> drive result, animated (instant under .rm),
  // reset(), place(c,r,dir), svg, x(c), y(r) }.
  function turtle(o) {
    var u = 50, pad = o.labels ? 20 : 2, W = o.cols * u + pad + 2, H = o.rows * u + pad + 2;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "turtle", role: "img", "aria-label": "🤖" }), timers = [];
    function x(c) { return pad + c * u + u / 2; }
    function y(r) { return 2 + (o.rows - 1 - r) * u + u / 2; }
    for (var c = 0; c < o.cols; c++) for (var r = 0; r < o.rows; r++) svg("rect", { x: x(c) - u / 2, y: y(r) - u / 2, width: u, height: u, fill: (c + r) % 2 ? "var(--soft)" : "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.5 }, s);
    if (o.labels) { for (c = 0; c < o.cols; c++) write(s, x(c), H - 4, String.fromCharCode(65 + c), 15); for (r = 0; r < o.rows; r++) write(s, 9, y(r) + 5, String(r + 1), 15); }
    (o.rocks || []).forEach(function (k) { svg("path", { d: "M" + (x(k[0]) - 18) + " " + (y(k[1]) + 16) + "l8 -26 14 -6 14 14 2 18z", fill: "var(--wood)", stroke: "var(--ink)", "stroke-width": 2 }, s); });
    if (o.goal) write(s, x(o.goal[0]), y(o.goal[1]) + 11, "🚩", 30);
    (o.marks || []).forEach(function (m) { write(s, x(m.c), y(m.r) + 10, m.text, 28); });
    var bot = svg("g", { class: "bot" }, s), turned = 0, facing = 0;
    svg("rect", { x: -15, y: -13, width: 30, height: 29, rx: 9, fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2.5 }, bot);
    svg("path", { d: "M-8 -13L0 -24L8 -13Z", fill: "var(--red)", stroke: "var(--ink)", "stroke-width": 2 }, bot);
    [-6, 6].forEach(function (e) { svg("circle", { cx: e, cy: -4, r: 4, fill: "var(--ink)" }, bot); });
    function draw(p) {
      var want = HEAD.indexOf(p.dir), diff = (want - facing + 4) % 4;
      turned += (diff === 3 ? -1 : diff) * 90; facing = want;
      bot.style.transform = "translate(" + x(p.c) + "px," + y(p.r) + "px) rotate(" + turned + "deg)";
      bot.setAttribute("data-at", p.c + "," + p.r + "," + p.dir);
    }
    function stop() { timers.forEach(window.clearTimeout); timers = []; }
    var start = { c: o.start.c, r: o.start.r, dir: o.start.dir || "N" };
    draw(start);
    return {
      node: s, svg: s, x: x, y: y,
      place: function (c, r, d) { stop(); draw({ c: c, r: r, dir: d }); },
      reset: function () { stop(); draw(start); },
      run: function (moves, done) {
        var out = drive(o, moves); stop();
        if (document.body.classList.contains("rm")) { draw(out.end); if (done) done(out); return out; }
        draw(out.frames[0]);
        out.frames.slice(1).forEach(function (p, i) { timers.push(setTimeout(function () { draw(p); }, (i + 1) * 380)); });
        if (done) timers.push(setTimeout(function () { done(out); }, out.frames.length * 380));
        return out;
      }
    };
  }

  // Tap cards to add them to a rail. cards: [{id, text?, pic?, label?}]. o: { max=12, start?: [ids], onChange(list) }.
  // value() is "F,L,F" or null; list(), set(ids), clear(), mark(i, "good"|"bad").
  function program(cards, o) {
    o = o || {};
    var max = o.max || 12, held = (o.start || []).slice(), node = el("div"), rail = el("div", "rail"), row = el("div", "row"), keys = [];
    node.style.width = "100%"; node.style.display = "flex"; node.style.flexDirection = "column"; node.style.gap = "8px";
    function card(id) { return cards.filter(function (c) { return c.id === id; })[0]; }
    function face(c) { return (c.pic !== undefined ? c.pic : "") + (c.pic !== undefined && c.text ? " " : "") + (c.text || (c.pic === undefined ? c.id : "")); }
    var undo = btn("", "⌫", function () { held.pop(); changed(); }), wipe = btn("", "✖", function () { held = []; changed(); });
    undo.setAttribute("aria-label", ui("removeLast")); wipe.setAttribute("aria-label", ui("clear"));
    function draw() {
      rail.textContent = "";
      held.forEach(function (id) { var c = card(id), chip = el("span", "", face(c)); if (c.label) chip.setAttribute("aria-label", c.label); add(rail, chip); });
      undo.disabled = wipe.disabled = !held.length;
      keys.forEach(function (b) { b.disabled = held.length >= max; });
    }
    function changed() { draw(); if (o.onChange) o.onChange(held.slice()); }
    cards.forEach(function (c) {
      var b = btn("chip", face(c), function () { if (held.length < max) { held.push(c.id); changed(); } });
      if (c.label) b.setAttribute("aria-label", c.label);
      keys.push(b); add(row, b);
    });
    add(row, undo, wipe); add(node, rail, row); draw();
    return {
      node: node,
      value: function () { return held.length ? held.join(",") : null; },
      list: function () { return held.slice(); },
      set: function (ids) { held = ids.slice(); draw(); },
      clear: function () { held = []; draw(); },
      mark: function (i, cls) { if (rail.children[i]) rail.children[i].classList.add(cls); }
    };
  }

  // A compass rose of buttons. o: { points: 4 (default) or 8, rotate: degrees clockwise (multiple of 45) that the
  // whole rose is turned, onTap(code), text(code) (label to show, default the letters) }.
  // value() is the picked code or null; set(code), mark(code, cls).
  function compass(o) {
    o = o || {};
    var all = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"], at = [1, 2, 5, 8, 7, 6, 3, 0], turn = (((o.rotate || 0) / 45) % 8 + 8) % 8;
    var node = el("div", "compass"), slots = [], keys = {}, picked = null;
    all.forEach(function (code, i) {
      if (o.points !== 8 && i % 2) return;
      var b = btn("", o.text ? o.text(code) : dir(code).letter, function () { set(code); if (o.onTap) o.onTap(code); });
      b.setAttribute("aria-label", dir(code).name); b.setAttribute("aria-pressed", "false");
      keys[code] = b; slots[at[(i + turn) % 8]] = b;
    });
    slots[4] = el("span", "hub", "🧭");
    for (var k = 0; k < 9; k++) add(node, slots[k] || el("span"));
    function set(code) { picked = code; Object.keys(keys).forEach(function (c) { keys[c].setAttribute("aria-pressed", c === code ? "true" : "false"); }); }
    return { node: node, set: set, value: function () { return picked; }, mark: function (code, cls) { keys[code].classList.add(cls); } };
  }

  // The open sea behind the opening and closing screens: lighthouse, dotted route with flags, compass rose, boat.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, token, to) { a.fill = "var(--" + token + ")"; a.stroke = "var(--ink)"; if (!a["stroke-width"]) a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 200, cy: 40, r: 22 }, "glow");
    [[50, 40], [128, 72], [262, 30]].forEach(function (p, i) {
      var c = later(o("g", { class: "cloud" }), i);
      o("path", { d: "M" + p[0] + " " + p[1] + "q4-18 22-12q14-14 28 2q18-2 16 14h-64q-12 0-2-4z", fill: "var(--paper)", opacity: 0.9 }, c);
    });
    o("rect", { x: 0, y: 160, width: 400, height: 140, fill: "var(--sea)" });
    [176, 226].forEach(function (y, i) {
      var w = later(o("g", { class: "wave" }), i), d = "M-40 " + y;
      for (var k = 0; k < 12; k++) d += "q10 -9 20 0t20 0";
      o("path", { d: d, fill: "none", stroke: "var(--paper)", "stroke-width": 4, "stroke-linecap": "round" }, w);
    });
    // Island with a striped lighthouse.
    shape("ellipse", { cx: 340, cy: 190, rx: 52, ry: 16 }, "ground");
    var beam = o("g", { class: "beam" });
    o("circle", { cx: 340, cy: 87, r: 46, fill: "none" }, beam);
    o("path", { d: "M340 87L386 74V100ZM340 87L294 74V100Z", fill: "var(--glow)", opacity: 0.75 }, beam);
    shape("path", { d: "M322 186L329 96H351L358 186Z" }, "paper");
    o("path", { d: "M327 118h26l2 20h-30zM324 158h32l1 18h-34z", fill: "var(--red)" });
    shape("rect", { x: 328, y: 78, width: 24, height: 18, rx: 3 }, "glow");
    shape("path", { d: "M324 78l16 -16 16 16z" }, "red");
    // Dotted route with swaying flags.
    o("path", { d: "M104 214Q150 170 198 204T300 196", fill: "none", stroke: "var(--ink)", "stroke-width": 4, "stroke-dasharray": "2 10", "stroke-linecap": "round" });
    [[140, 192, "red"], [208, 208, "yellow"], [268, 200, "purple"]].forEach(function (f, i) {
      var g = later(o("g", { class: "flag" }), i);
      o("path", { d: "M" + f[0] + " " + f[1] + "v-30", stroke: "var(--ink)", "stroke-width": 3 }, g);
      shape("path", { d: "M" + f[0] + " " + (f[1] - 30) + "l20 7 -20 8z" }, f[2], g);
    });
    // Compass rose with a turning needle.
    shape("circle", { cx: 56, cy: 140, r: 44 }, "paper");
    o("path", { d: "M56 100L63 133 96 140 63 147 56 180 49 147 16 140 49 133Z", fill: "var(--soft)", stroke: "var(--ink)", "stroke-width": 2 });
    var needle = o("g", { class: "turn" });
    o("path", { d: "M56 108l8 32h-16z", fill: "var(--red)", stroke: "var(--ink)", "stroke-width": 1.5 }, needle);
    o("path", { d: "M56 172l8 -32h-16z", fill: "var(--needle)", stroke: "var(--ink)", "stroke-width": 1.5 }, needle);
    // A little sailing boat, then the sand.
    var boat = later(o("g", { class: "wave" }), 3);
    o("path", { d: "M292 250v-40", stroke: "var(--ink)", "stroke-width": 3 }, boat);
    shape("path", { d: "M294 212l28 30h-28z" }, "paper", boat);
    shape("path", { d: "M266 248h60l-12 16h-36z" }, "wood", boat);
    o("path", { d: "M0 268Q200 244 400 268V300H0z", fill: "var(--ground)" });
    var hop = o("g", { class: "hop" }), friend = bousso(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "●"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = bousso(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = bousso(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, choice: choice, bar: bar, level: level, num: num, say: speak, speak: speak, pt: pt, dir: dir, grid: grid, plane: plane, nudge: nudge, drive: drive, turtle: turtle, program: program, compass: compass, bousso: bousso, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
