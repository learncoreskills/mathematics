/* global window, document, performance, parent, setTimeout */
// The Mintopia market frame (shared by every Mintopia game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(rand, tier, n), }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "The market is closing. Well traded!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! The coins clink into Piécette's claws.", again: "Not yet. Count again, then try.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Le marché ferme. Bien joué !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Les pièces tintent dans les pinces de Piécette.", again: "Pas encore. Recompte, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Money is integer cents in all game logic, ids and answers. These only write it: decimal comma in French, and a
  // no-break space before $, ¢ and %.
  function fr() { return st.lang === "fr"; }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(v * 1000) / 1000) : Number(v).toFixed(places);
    if (!fr()) return text;
    var parts = text.split(".");
    return parts[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (parts[1] !== undefined ? "," + parts[1] : "");
  }
  // v is in dollars: money(cents / 100). Whole dollars carry no decimals unless o.fixed.
  function money(v, o) { var text = num(v, (o && o.fixed) || Math.round(v * 100) % 100 ? 2 : 0); return fr() ? text + "\u00a0$" : "$" + text; }
  function cents(c) { return num(c) + (fr() ? "\u00a0¢" : "¢"); }
  function pct(v) { return num(v) + (fr() ? "\u00a0%" : "%"); }
  // "3.45" or "3,45" to 345; anything else (more than two decimals too) is null.
  function toCents(s) {
    var m = /^(\d*)(?:[.,](\d{0,2}))?$/.exec(String(s === null || s === undefined ? "" : s).trim());
    return !m || (m[1] === "" && !m[2]) ? null : Number(m[1] || 0) * 100 + Number(((m[2] || "") + "00").slice(0, 2));
  }

  // A number pad. value() is a point-form string ("3.45") or null; o.decimal false hides the decimal key.
  function pad(onChange, o) {
    var typed = "", node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function draw() { out.textContent = typed === "" ? "?" : fr() ? typed.replace(".", ",") : typed; if (onChange) onChange(value()); }
    function value() { return typed === "" || typed === "." ? null : typed.replace(/\.$/, ""); }
    function press(k) {
      if (k === "⌫") typed = typed.slice(0, -1);
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (typed.length < 7) typed = typed === "0" ? k : typed + k;
      draw();
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].forEach(function (k) {
      var b = btn("key", k === "." && fr() ? "," : k, function () { press(k); });
      if (k === "." && o && o.decimal === false) b.style.visibility = "hidden";
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; draw(); } };
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }
  function corners(n, r, wave) {
    var out = [];
    for (var i = 0; i < n; i++) { var a = (i / n) * 2 * Math.PI, far = wave && i % 2 ? r - wave : r; out.push((far * Math.sin(a)).toFixed(1) + "," + (-far * Math.cos(a)).toFixed(1)); }
    return out.join(" ");
  }
  function round(r, attrs, sides, to, wave) {
    if (!sides) { attrs.r = r; return svg("circle", attrs, to); }
    attrs.points = corners(sides, r, wave); attrs["stroke-linejoin"] = "round"; return svg("polygon", attrs, to);
  }
  function box(w, h, cls, label) { return svg("svg", { viewBox: -w / 2 + " " + -h / 2 + " " + w + " " + h, width: w, height: h, class: cls, role: "img", "aria-label": label }); }

  // How a coin looks: radius, metal, sides (0 = round), and its edge (ridged ring, waves, inner ring). Every value
  // differs in more than its colour. Cents are for G2 and up; plain units are the G1 coins.
  var COINS = { 1: [21, "copper"], 5: [25, "silver"], 10: [22, "silver", 0, "ridge"], 25: [28, "silver", 0, "ridge"], 50: [30, "silver", 12], 100: [29, "gold", 11], 200: [32, "gold", 0, "core"] };
  var PLAIN = { 1: [21, "copper"], 2: [24, "copper", 0, "ridge"], 5: [27, "silver", 16, "wave"], 10: [31, "gold", 0, "ring"] };
  // A coin's words: "5¢", "$1" (plain: "5"), and the name a screen reader says.
  function worth(v, plain) { return plain ? num(v) : v < 100 ? cents(v) : money(v / 100); }
  function coinName(v, plain) { return fr() ? "pièce de " + worth(v, plain) : plain ? "coin of " + v : worth(v) + " coin"; }
  function noteName(v, plain) { return fr() ? "billet de " + worth(v, plain) : plain ? "note of " + v : worth(v) + " bill"; }
  // SVG coin to put inside a button. o: { plain (G1 units), scale }.
  function coin(v, o) {
    o = o || {};
    var d = (o.plain ? PLAIN : COINS)[v], r = d[0], size = 2 * r + 4, k = o.scale || 1, s = box(size, size, "coin", coinName(v, o.plain));
    s.setAttribute("width", size * k); s.setAttribute("height", size * k);
    round(r, { fill: "var(--" + d[1] + ")", stroke: "var(--ink)", "stroke-width": 2 }, d[2], s, d[3] === "wave" ? 3 : 0);
    if (d[3] === "ridge") round(r - 3, { fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-dasharray": "1.5 3" }, 0, s);
    if (d[3] === "ring") round(r - 5, { fill: "none", stroke: "var(--ink)", "stroke-width": 2 }, 0, s);
    if (d[3] === "core") round(r - 7, { fill: "var(--silver)", stroke: "var(--ink)", "stroke-width": 2 }, 0, s);
    var text = worth(v, o.plain);
    write(s, 0, o.plain ? 7 : 5, text, o.plain ? 21 : text.length > 3 ? 13 : 16);
    return s;
  }
  // SVG bill. v is in cents (plain: G1 units). Colour, size and corner shape all differ.
  var NOTES = { 500: [76, "blue", "■"], 1000: [80, "pink", "●"], 2000: [86, "green", "▲"], 5000: [90, "purple", "◆"], 10000: [96, "gold", "★"] };
  function note(v, o) {
    o = o || {};
    var d = NOTES[o.plain ? v * 100 : v], w = d[0], h = Math.round(w * 0.55), k = o.scale || 1, s = box(w, h, "note", noteName(v, o.plain));
    s.setAttribute("width", w * k); s.setAttribute("height", h * k);
    svg("rect", { x: -w / 2 + 1.5, y: -h / 2 + 1.5, width: w - 3, height: h - 3, rx: 5, fill: "var(--" + d[1] + ")", stroke: "var(--ink)", "stroke-width": 2 }, s);
    svg("rect", { x: -w / 2 + 6, y: -h / 2 + 6, width: w - 12, height: h - 12, rx: 3, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1 }, s);
    write(s, 0, 7, o.plain ? num(v) : money(v / 100), 20);
    write(s, -w / 2 + 13, -h / 2 + 17, d[2], 11); write(s, w / 2 - 13, h / 2 - 9, d[2], 11);
    return s;
  }

  // K picture money. piece: { kind: "coin"|"note", colour, big, edge: "round"|"hex"|"hole", emblem: "star"|"fish"|
  // "leaf"|"moon" }. o: { rubbing (grey drawing: no colour), turn (degrees), scale, label (the game's own words) }.
  var EMBLEMS = {
    star: "M0-13L3.5-4.5 12.5-4 5.6 2 8 11 0 6-8 11-5.6 2-12.5-4-3.5-4.5Z",
    leaf: "M0-13C11-7 11 5 0 9C-11 5-11-7 0-13ZM-1.5 8h3v6h-3z",
    moon: "M4-12A13 13 0 1 0 4 12A16 16 0 0 1 4-12Z",
    fish: "M-13 0C-7-10 4-9 8 0C4 9-7 10-13 0ZM6 0L14-8V8Z"
  };
  function picture(p, o) {
    o = o || {};
    var fill = "var(--" + (o.rubbing ? "paper" : p.colour) + ")", isNote = p.kind === "note", r = p.big ? 36 : 25;
    var w = isNote ? (p.big ? 96 : 72) : 2 * r + 8, h = isNote ? (p.big ? 56 : 42) : 2 * r + 8, k = o.scale || 1;
    var s = box(w, h, p.kind, o.label || ""), g = svg("g", o.turn && !isNote ? { transform: "rotate(" + o.turn + ")" } : {}, s);
    s.setAttribute("width", w * k); s.setAttribute("height", h * k);
    if (!o.label) { s.removeAttribute("role"); s.removeAttribute("aria-label"); s.setAttribute("aria-hidden", "true"); }
    var edge = { fill: fill, stroke: "var(--ink)", "stroke-width": 2.5 };
    if (o.rubbing) edge["stroke-dasharray"] = "4 2";
    function mark(scale, y) { svg("path", { d: EMBLEMS[p.emblem], transform: "translate(0 " + (y || 0) + ") scale(" + scale + ")", fill: "var(--ink)" }, g); }
    if (isNote) {
      edge.x = -w / 2 + 2; edge.y = -h / 2 + 2; edge.width = w - 4; edge.height = h - 4; edge.rx = 4; svg("rect", edge, g);
      svg("rect", { x: -w / 2 + 7, y: -h / 2 + 7, width: w - 14, height: h - 14, fill: "none", stroke: "var(--ink)", "stroke-width": 1 }, g);
      mark(p.big ? 1.2 : 0.9);
    } else {
      round(p.edge === "hex" ? r * 1.08 : r, edge, p.edge === "hex" ? 6 : 0, g);
      // A holed coin carries its drawing above the hole.
      if (p.edge === "hole") { mark(r / 46, -r * 0.48); svg("circle", { cx: 0, cy: r * 0.28, r: r * 0.3, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 2.5 }, g); }
      else mark(r / 24);
    }
    return s;
  }

  // A drawer of coin buttons plus a dish. Tap the drawer to add, tap a piece in the dish to take it back. No total is
  // ever shown. o: { coins: [values], notes?: [values], plain?, limits?: { value: count } (notes: "n" + value), max?
  // (pieces in the dish, default 12), start?: [values], onChange? }. value() is the values, largest first, or null.
  function tray(o) {
    var held = [], max = o.max || 12, node = el("div", "tray"), dish = el("div", "dish"), drawer = el("div", "drawer"), keys = [];
    var key = function (p) { return (p.note ? "n" : "") + p.v; };
    var face = function (p) { return (p.note ? note : coin)(p.v, { plain: o.plain, scale: 0.85 }); };
    function left(p) { var cap = o.limits && o.limits[key(p)]; return cap === undefined ? Infinity : cap - held.filter(function (h) { return key(h) === key(p); }).length; }
    function value() { return held.length ? held.map(function (p) { return p.v; }).sort(function (a, b) { return b - a; }) : null; }
    function draw() {
      dish.textContent = "";
      held.forEach(function (p, i) { var b = btn("piece", undefined, function () { held.splice(i, 1); draw(); changed(); }); add(b, face(p)); add(dish, b); });
      keys.forEach(function (k) { k.b.disabled = held.length >= max || left(k.p) <= 0; });
    }
    function changed() { if (o.onChange) o.onChange(value()); }
    (o.notes || []).map(function (v) { return { v: v, note: true }; }).concat((o.coins || []).map(function (v) { return { v: v }; })).forEach(function (p) {
      var b = btn("piece", undefined, function () { if (held.length < max && left(p) > 0) { held.push(p); draw(); changed(); } });
      add(b, face(p)); keys.push({ b: b, p: p }); add(drawer, b);
    });
    (o.start || []).forEach(function (v) { held.push({ v: v }); });
    add(node, dish, drawer); draw();
    return { node: node, value: value, clear: function () { held = []; draw(); changed(); } };
  }

  // A paper receipt whose lines are buttons. lines: [{ id, text, amount? }]. value() is the picked id or null;
  // set(id, amount) rewrites an amount, mark(id, cls) adds "good" or "bad" to a line.
  function receipt(lines, onPick) {
    var picked = null, node = el("div", "receipt"), rows = {}, sums = {};
    lines.forEach(function (l) {
      var b = btn("entry", undefined, function () { picked = l.id; Object.keys(rows).forEach(function (id) { rows[id].setAttribute("aria-pressed", id === String(l.id) ? "true" : "false"); }); if (onPick) onPick(l.id); });
      sums[l.id] = el("span", "amount", l.amount === undefined ? "" : String(l.amount));
      add(b, el("span", "", l.text), sums[l.id]); b.setAttribute("aria-pressed", "false"); rows[l.id] = b; add(node, b);
    });
    return { node: node, value: function () { return picked; }, set: function (id, text) { sums[id].textContent = String(text); }, mark: function (id, cls) { rows[id].classList.add(cls); } };
  }

  // Piécette, the coin-crab: the same shapes as the friend on the app's cards.
  function piecette(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 98) scale(1.5)" }, s), up = pose === "happy", down = pose === "shrug";
    function o(tag, a, to) { return svg(tag, a, to || g); }
    function line(d, width, to) { o("path", { d: d, fill: "none", stroke: "var(--piecette-dark)", "stroke-width": width, "stroke-linecap": "round" }, to); }
    function dot(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--piecette-dark)"; if (!a["stroke-width"]) a["stroke-width"] = 2.5; return o(tag, a, to); }
    [-1, 1].forEach(function (k) {
      line("M" + k * 16 + " -9l" + k * 9 + " 8", 4);
      var claw = o("g", up ? { transform: "translate(0 -8)" } : down ? { transform: "translate(0 8)" } : {});
      var tap = o("g", { class: "claw" }, claw);
      line("M" + k * 17 + " -18l" + k * 11 + " -9", 5, tap);
      dot("circle", { cx: k * 30, cy: -30, r: 8 }, "piecette", tap);
      if (up) dot("circle", { cx: k * 30, cy: -43, r: 4, "stroke-width": 1.5 }, "gold", tap);
    });
    [-10, 10].forEach(function (x) { o("ellipse", { cx: x, cy: -3, rx: 6, ry: 4, fill: "var(--piecette-dark)" }); });
    o("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18, fill: "var(--piecette)" });
    o("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9, fill: "var(--belly)" });
    [-6.8, 6.8].forEach(function (x) { o("ellipse", { cx: x, cy: -27, rx: 4.5, ry: 5.2, fill: "var(--ink)" }); o("circle", { cx: x - 1.35, cy: -28.8, r: 1.6, fill: "var(--paper)" }); });
    o("path", { d: down ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-linecap": "round" });
    dot("ellipse", { cx: 0, cy: -43, rx: 9, ry: 3.5, "stroke-width": 2 }, "belly");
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

  // The treasure market behind the opening and closing screens: awning, swinging tags, till, coins and scales.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; if (!a["stroke-width"]) a["stroke-width"] = 2; return o(tag, a, to); }
    shape("circle", { cx: 344, cy: 70, r: 24 }, "glow");
    for (var i = 0; i < 10; i++) shape("path", { d: "M" + i * 40 + " 0h40v30q-20 22 -40 0z" }, i % 2 ? "paper" : "hot");
    [[58, "●"], [120, "▲"], [266, "■"]].forEach(function (p, k) {
      var tag = later(o("g", { class: "tag" }), k);
      o("path", { d: "M" + p[0] + " 40v18", stroke: "var(--ink)", "stroke-width": 2 }, tag);
      shape("path", { d: "M" + (p[0] - 14) + " 66l14 -10 14 10v24h-28z" }, "paper", tag);
      o("text", { x: p[0], y: 84, "text-anchor": "middle", "font-size": 14, fill: "var(--ink)" }, tag).textContent = p[1];
    });
    // The till on the left, its drawer open and full of coins.
    shape("rect", { x: 14, y: 172, width: 88, height: 60, rx: 8 }, "wood");
    shape("rect", { x: 28, y: 150, width: 58, height: 24, rx: 5 }, "night");
    shape("rect", { x: 40, y: 155, width: 34, height: 13, rx: 3 }, "glow");
    for (var r = 0; r < 6; r++) shape("circle", { cx: 28 + (r % 3) * 20, cy: 185 + Math.floor(r / 3) * 16, r: 6 }, r < 3 ? "paper" : "soft");
    shape("rect", { x: 8, y: 232, width: 100, height: 30, rx: 5 }, "wood");
    [24, 44, 64, 84].forEach(function (x, k) { shape("circle", { class: "shine", cx: x, cy: 236, r: 9 }, ["gold", "silver", "copper", "gold"][k]); });
    // Stacks of coins and hanging scales on the right.
    [[282, 5, "gold"], [308, 8, "silver"], [334, 3, "copper"]].forEach(function (c) { for (var k = 0; k < c[1]; k++) shape("ellipse", { cx: c[0], cy: 256 - k * 7, rx: 13, ry: 5 }, c[2]); });
    o("path", { d: "M372 100v24", stroke: "var(--ink)", "stroke-width": 3 });
    var scales = o("g", { class: "tag" });
    o("path", { d: "M340 124h56M340 124l-12 30M340 124l12 30M396 124l-12 30M396 124l-4 30", fill: "none", stroke: "var(--ink)", "stroke-width": 2 }, scales);
    shape("path", { d: "M322 154h36q-4 14 -18 14t-18 -14z" }, "silver", scales);
    shape("path", { d: "M366 154h30q-3 14 -16 14t-14 -14z" }, "silver", scales);
    [[116, 126], [286, 116]].forEach(function (p, k) {
      var c = later(o("g", { class: "spin" }), k);
      shape("circle", { cx: p[0], cy: p[1], r: 13 }, "gold", c); shape("circle", { cx: p[0], cy: p[1], r: 6 }, "accent", c);
    });
    o("path", { d: "M0 262Q200 236 400 262V300H0z", fill: "var(--ground)" });
    var hop = o("g", { class: "hop" }), friend = piecette(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "◉"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = piecette(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = piecette(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, level: level, num: num, money: money, cents: cents, pct: pct, toCents: toCents, pad: pad, coin: coin, note: note, picture: picture, tray: tray, receipt: receipt, piecette: piecette, speak: speak, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
