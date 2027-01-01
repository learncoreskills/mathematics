/* global window, document, performance, parent, setTimeout */
// The Operon Isles harbour frame (shared by every Operon Isles game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(tier, roundIndex) }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "All the islands are reached!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! A leaf sprouts on the dock.", again: "Not yet. Look, then try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Toutes les îles sont atteintes !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Une feuille pousse sur le quai.", again: "Pas encore. Regarde, puis réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Mossu, the leaf-backed snail: the same shapes as the friend on the app's cards.
  function mossu(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(60 100) scale(1.2)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    function fill(d, c) { o("path", { d: d, fill: "var(--" + c + ")" }); }
    function line(d, c, w) { o("path", { d: d, fill: "none", stroke: "var(--" + c + ")", "stroke-width": w, "stroke-linecap": "round" }); }
    function oval(x, y, rx, ry, c, to) { o("ellipse", { cx: x, cy: y, rx: rx, ry: ry, fill: "var(--" + c + ")" }, to); }
    fill("M-44-30C-44-44-24-44-22-30-20-17-8-14 4-14H40C46-5 40 0 32 0H-26C-40 0-42-14-44-30Z", "mossu");
    fill("M-22-11C-8-6 22-6 43-9 43-2 38 0 32 0H-26C-31 0-34-2-36-6Z", "mossu-dark");
    // Shrugging, one feeler points down at the deck.
    line(pose === "shrug" ? "M-39-40L-49-22M-28-40L-26-55" : "M-39-40L-44-54M-28-40L-26-55", "mossu-dark", 4);
    oval(pose === "shrug" ? -49 : -44, pose === "shrug" ? -21 : -55, 4, 4, "mossu-dark"); oval(-26, -56, 4, 4, "mossu-dark");
    oval(11, -28, 26, 23, "shell");
    fill("M20-50C44-44 44-10 18-6 32-14 32-40 20-50Z", "shell-dark");
    line("M11-28m-4 0a5 5 0 1 1 7 5a13 13 0 1 1 8-17", "shell-line", 4);
    var leaves = o("g", { class: "leaves" });
    oval(-2, -52, 11, 9, "leaf-dark", leaves); oval(25, -51, 11, 9, "leaf-dark", leaves); oval(11, -58, 14, 12, "leaf", leaves);
    if (pose === "happy") { oval(1, -68, 8, 5, "leaf", leaves); oval(22, -68, 8, 5, "leaf", leaves); }
    [-39, -28].forEach(function (x) { oval(x, -29, 4.5, 5.2, "ink"); oval(x - 1.4, -30.8, 1.6, 1.6, "paper"); });
    line(pose === "shrug" ? "M-39-17q5-5 10 0" : "M-39-20q5 5 10 0", "ink", 2.4);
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

  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

  // Numbers as the child reads them: English 4,375 and 3.45; French 4 375 and 3,45. Ids and answers stay point-form.
  function fr() { return st.lang === "fr"; }
  function group(digits) { return digits.replace(/\B(?=(\d{3})+$)/g, fr() ? "\u202f" : ","); }
  function num(v, places) {
    var text = places === undefined ? String(Math.round(Math.abs(v) * 1e6) / 1e6) : Math.abs(v).toFixed(places);
    var parts = text.split(".");
    return (v < 0 && Number(text) !== 0 ? "\u2212" : "") + group(parts[0]) + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : "");
  }
  function money(v) { return fr() ? num(v, 2) + "\u00a0$" : "$" + num(v, 2); }
  // "(12.5 + 3) * 4" written for the screen: localised numbers and the signs + − × ÷.
  function expr(text) {
    return String(text).replace(/\d+(\.\d+)?/g, function (n) { return num(Number(n), n.indexOf(".") < 0 ? undefined : n.split(".")[1].length); }).replace(/-/g, "\u2212").replace(/\*/g, "×").replace(/\//g, "÷");
  }

  // A number pad. value() is a point-form string ("-3.45", ASCII minus) or null. o: { decimal: false hides the
  // decimal key, neg: true adds a minus key, max: digits (9) }.
  function pad(onChange, o) {
    o = o || {};
    var typed = "", neg = false, node = el("div", "pad"), out = el("output", "chip screen", "?"), keys = el("div", "keys");
    function value() { return typed === "" ? null : (neg ? "-" : "") + typed.replace(/\.$/, ""); }
    function draw() {
      var parts = typed.split(".");
      out.textContent = (neg ? "\u2212" : "") + (typed === "" ? "?" : group(parts[0]) + (parts[1] !== undefined ? (fr() ? "," : ".") + parts[1] : ""));
      if (onChange) onChange(value());
    }
    function press(k) {
      if (k === "⌫") { if (typed) typed = typed.slice(0, -1); else neg = false; }
      else if (k === "−") neg = !neg;
      else if (k === ".") { if (typed.indexOf(".") < 0) typed = (typed || "0") + "."; }
      else if (typed.replace(".", "").length < (o.max || 9)) typed = typed === "0" ? k : typed + k;
      draw();
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", o.neg && "−", o.decimal !== false && ".", "0", "⌫"].forEach(function (k) {
      if (!k) return;
      var b = btn("key", k === "." && fr() ? "," : k, function () { press(k); });
      if (k === "⌫") b.setAttribute("aria-label", fr() ? "Effacer" : "Erase");
      add(keys, b);
    });
    add(node, out, keys);
    return { node: node, value: value, clear: function () { typed = ""; neg = false; draw(); } };
  }

  // A stepper with several step sizes, e.g. dial("Number", 1, 100, 1, [1, 10], fn). value() is always a number.
  function dial(label, min, max, start, steps, onChange) {
    var v = start, node = el("div", "dial"), head = el("div", "row"), keys = el("div", "row"), out = el("span", "chip", num(v));
    function move(d) { v = Math.round(Math.min(max, Math.max(min, v + d)) * 1000) / 1000; out.textContent = num(v); if (onChange) onChange(v); }
    function key(d) { var b = btn("", (d < 0 ? "−" : "+") + num(Math.abs(d)), function () { move(d); }); b.setAttribute("aria-label", label + " " + b.textContent); add(keys, b); }
    var up = (steps || [1]).slice().sort(function (a, b) { return a - b; });
    if (label) add(head, el("span", "", label));
    add(head, out); up.slice().reverse().forEach(function (d) { key(-d); }); up.forEach(key); add(node, head, keys);
    return { node: node, value: function () { return v; }, set: function (x) { v = x; out.textContent = num(v); } };
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  // Objects moved between zones: tap an object, then a zone (drag also works). zones: [{ id, label (aria), name?
  // (shown, a short word or emoji) }]. items: [{ id, zone, pic (text or node), label, fixed? }]. o: { direct: with
  // two zones one tap sends the object straight across, onChange(value) }. value() is { zoneId: [item ids] }, in the
  // order the objects arrived. piece(id) gives an object's element; set(id, zone) moves one from the code.
  function move(zones, items, o) {
    o = o || {};
    var node = el("div", "move"), boxes = {}, pieces = {}, where = {}, order = {}, held = null;
    zones.forEach(function (z) {
      var box = el("div", "zone zone-" + z.id); boxes[z.id] = box; order[z.id] = [];
      box.setAttribute("role", "group"); box.setAttribute("aria-label", z.label);
      if (!o.direct) {
        var head = btn("name", z.name || z.label, function () { drop(z.id); }); head.setAttribute("aria-label", z.label); add(box, head);
        box.onclick = function (e) { if (e.target === box && !st.paused) drop(z.id); };
      } else if (z.name) add(box, el("span", "name", z.name));
      box.ondragover = function (e) { e.preventDefault(); }; box.ondrop = function (e) { e.preventDefault(); drop(z.id); };
      add(node, box);
    });
    function value() { var out = {}; zones.forEach(function (z) { out[z.id] = order[z.id].slice(); }); return out; }
    function hold(id) { if (held !== null) pieces[held].removeAttribute("aria-pressed"); held = id; if (id !== null) pieces[id].setAttribute("aria-pressed", "true"); }
    function set(id, zone) {
      if (where[id] !== undefined) order[where[id]] = order[where[id]].filter(function (x) { return x !== id; });
      where[id] = zone; order[zone].push(id); add(boxes[zone], pieces[id]);
    }
    function drop(zone) { if (held === null) return; var id = held; hold(null); if (where[id] !== zone) { set(id, zone); if (o.onChange) o.onChange(value()); } }
    items.forEach(function (it) {
      var b = it.fixed ? el("span", "piece") : btn("piece", undefined, function (e) {
        e.stopPropagation();
        if (o.direct) { hold(it.id); drop(where[it.id] === zones[0].id ? zones[1].id : zones[0].id); }
        else if (held !== null && held !== it.id && where[held] !== where[it.id]) drop(where[it.id]);
        else hold(held === it.id ? null : it.id);
      });
      add(b, typeof it.pic === "string" ? el("span", "", it.pic) : it.pic);
      b.setAttribute("aria-label", it.label);
      if (!it.fixed) { b.draggable = true; b.ondragstart = function (e) { held = it.id; if (e.dataTransfer) e.dataTransfer.setData("text/plain", String(it.id)); }; }
      else b.setAttribute("role", "img");
      pieces[it.id] = b; set(it.id, it.zone);
    });
    return { node: node, value: value, count: function (zone) { return order[zone].length; }, piece: function (id) { return pieces[id]; }, zone: function (id) { return boxes[id]; }, set: set };
  }

  // A column sum typed digit by digit. o: { rows: [numbers, point form], op: "+" | "−" | "×", width?: digit columns
  // (default: widest row, plus one unless "−"), places?: decimals, carry?: true adds a box above each column for the
  // carried digit, exchange?: true adds one for the new digit after a trade (up to 2 digits), onChange? }. Tap a box,
  // then a key; answer boxes move on leftwards. value() is the answer as a point-form string ("_" for a gap) or null;
  // digits() and boxes() list every column from the left ("" when empty); mark(i, "good" | "bad") colours a column.
  function column(o) {
    var places = o.places !== undefined ? o.places : Math.max.apply(null, o.rows.map(function (r) { return (String(r).split(".")[1] || "").length; }));
    var texts = o.rows.map(function (r) { return Number(r).toFixed(places).replace(".", ""); });
    var width = o.width || Math.max.apply(null, texts.map(function (t2) { return t2.length; })) + (o.op === "−" || o.op === "-" ? 0 : 1);
    var node = el("div", "column"), sum = el("div", "sum"), keys = el("div", "keys"), answers = [], extra = [], typed = [], above = [], at;
    sum.style.gridTemplateColumns = "repeat(" + (width + 1) + ",42px)";
    var point = function (i) { return places && i === width - 1 - places ? (fr() ? "," : ".") : ""; };
    function select(cell) { if (at) at.removeAttribute("aria-pressed"); at = cell; at.setAttribute("aria-pressed", "true"); }
    function cellName(kind, i) { var place = width - i; return (fr() ? { a: "Réponse, colonne ", b: "Retenue, colonne " } : { a: "Answer, column ", b: "Box, column " })[kind] + place; }
    function value() {
      if (!typed.join("")) return null;
      var text = typed.map(function (d) { return d || "_"; }).join("");
      var whole = text.slice(0, width - places).replace(/^[_0]+(?=.)/, "");
      return whole + (places ? "." + text.slice(width - places) : "");
    }
    function draw() {
      answers.forEach(function (b, i) { b.textContent = typed[i] + point(i); });
      extra.forEach(function (b, i) { b.textContent = above[i]; });
      if (o.onChange) o.onChange(value());
    }
    var i;
    if (o.carry || o.exchange) {
      add(sum, el("span"));
      for (i = 0; i < width; i++) (function (k) {
        above[k] = ""; var b = btn("small", "", function () { select(b); }); b.setAttribute("aria-label", cellName("b", k)); b.dataset.box = k; extra.push(b); add(sum, b);
      })(i);
    }
    texts.forEach(function (text, r) {
      add(sum, el("span", "", r === texts.length - 1 ? (o.op === "-" ? "−" : o.op) : ""));
      var shown = new Array(Math.max(0, width - text.length) + 1).join(" ") + text;
      for (var c = 0; c < width; c++) add(sum, el("span", "", shown[c] === " " ? "" : shown[c] + point(c)));
    });
    add(sum, el("span", "rule"), el("span"));
    for (i = 0; i < width; i++) (function (k) {
      typed[k] = ""; var b = btn("", "", function () { select(b); }); b.setAttribute("aria-label", cellName("a", k)); b.dataset.answer = k; answers.push(b); add(sum, b);
    })(i);
    function press(key) {
      if (at.dataset.box !== undefined) { var k = Number(at.dataset.box); above[k] = key === "⌫" ? above[k].slice(0, -1) : above[k].length > 1 ? key : above[k] + key; }
      else {
        var j = Number(at.dataset.answer);
        if (key === "⌫") { if (!typed[j] && j < width - 1) { j++; select(answers[j]); } typed[j] = ""; }
        else { typed[j] = key; if (j > 0) select(answers[j - 1]); }
      }
      draw();
    }
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"].forEach(function (k) {
      var b = btn("key", k, function () { press(k); });
      if (k === "⌫") b.setAttribute("aria-label", fr() ? "Effacer" : "Erase");
      add(keys, b);
    });
    select(answers[width - 1]); add(node, sum, keys);
    return { node: node, value: value, digits: function () { return typed.slice(); }, boxes: function () { return above.slice(); }, set: function (k, d) { typed[k] = String(d); draw(); }, mark: function (k, cls) { answers[k].classList.remove("good", "bad"); if (cls) answers[k].classList.add(cls); } };
  }

  // Base-ten block drawings only: { h: 2, t: 3, o: 4, th? }.
  function pieces(c, label) {
    var node = el("div", "blocks");
    if (label) { node.setAttribute("role", "img"); node.setAttribute("aria-label", label); }
    function piece(w, h, fill, lines) {
      var s = svg("svg", { viewBox: "-1 -1 " + (w + 2) + " " + (h + 2), width: w + 2, height: h + 2, "aria-hidden": "true" }, node);
      svg("rect", { x: 0, y: 0, width: w, height: h, fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 1.2 }, s);
      if (lines) svg("path", { d: lines, stroke: "var(--ink)", "stroke-width": 0.5, fill: "none" }, s);
    }
    var grid = "", rod = "", k;
    for (k = 4; k < 40; k += 4) { grid += "M" + k + " 0v40M0 " + k + "h40"; rod += "M0 " + k + "h6"; }
    for (k = 0; k < (c.th || 0); k++) piece(46, 46, "purple", grid);
    for (k = 0; k < (c.h || 0); k++) piece(40, 40, "soft", grid);
    for (k = 0; k < (c.t || 0); k++) piece(6, 40, "glow", rod);
    for (k = 0; k < (c.o || 0); k++) piece(8, 8, "accent");
    return node;
  }

  // Base-ten blocks the child changes. o: { places?: ["h","t","o"], start?: { h, t, o }, add? (false hides + and −),
  // bundle? (ten of one become one of the next), break? (one becomes ten of the one below), max? (per place, 20),
  // onChange? }. value() is the number shown by the blocks; counts() is { th, h, t, o }.
  function blocks(o) {
    var SIZE = { th: 1000, h: 100, t: 10, o: 1 }, places = o.places || ["h", "t", "o"], max = o.max || 20;
    var count = { th: 0, h: 0, t: 0, o: 0 }, node = el("div", "blockset"), views = [];
    var NAME = fr() ? { th: "milliers", h: "centaines", t: "dizaines", o: "unités" } : { th: "thousands", h: "hundreds", t: "tens", o: "ones" };
    places.forEach(function (p) { count[p] = (o.start && o.start[p]) || 0; });
    function value() { return places.reduce(function (sum, p) { return sum + count[p] * SIZE[p]; }, 0); }
    function changed() { draw(); if (o.onChange) o.onChange(value()); }
    places.forEach(function (p, i) {
      var box = el("div", "place"), pic = el("div"), keys = el("div", "row"), view = { p: p, pic: pic };
      function key(text, label, act) { var b = btn("", text, function () { act(); changed(); }); b.setAttribute("aria-label", label + " " + NAME[p]); add(keys, b); return b; }
      if (o.add !== false) { view.less = key("−", "−1", function () { count[p]--; }); view.more = key("+", "+1", function () { count[p]++; }); }
      if (o.bundle && i > 0) view.bundle = key("10→1", fr() ? "Grouper dix" : "Bundle ten", function () { count[p] -= 10; count[places[i - 1]]++; });
      if (o["break"] && i < places.length - 1) view.split = key("1→10", fr() ? "Casser une des" : "Break one of", function () { count[p]--; count[places[i + 1]] += 10; });
      add(box, el("b", "", SIZE[p] === 1 ? "1" : num(SIZE[p])), pic, keys); add(node, box); views.push(view);
    });
    function draw() {
      views.forEach(function (v) {
        var one = {}; one[v.p] = count[v.p];
        var pic = pieces(one, count[v.p] + " " + NAME[v.p]); v.pic.replaceWith(pic); v.pic = pic;
        if (v.less) { v.less.disabled = count[v.p] <= 0; v.more.disabled = count[v.p] >= max; }
        if (v.bundle) v.bundle.disabled = count[v.p] < 10;
        if (v.split) v.split.disabled = count[v.p] <= 0;
      });
    }
    draw();
    return { node: node, value: value, counts: function () { return { th: count.th, h: count.h, t: count.t, o: count.o }; }, set: function (c) { places.forEach(function (p) { count[p] = c[p] || 0; }); draw(); } };
  }

  // Rows × columns of dots or tiles with movable cut lines. o: { rows, cols, tiles? (squares), cuts?: { rows: [after
  // row n], cols: [after column n] } (their starting places; each gets its own − and + buttons), onChange? }.
  // value() is { rows: [...], cols: [...] }, the cut positions.
  function array(o) {
    var cuts = { rows: ((o.cuts || {}).rows || []).slice(), cols: ((o.cuts || {}).cols || []).slice() };
    var node = el("div", "array"), s = svg("svg", { viewBox: "-6 -6 " + (o.cols * 20 + 12) + " " + (o.rows * 20 + 12), role: "img", "aria-label": o.rows + " × " + o.cols }), keys = el("div", "row"), lines = [];
    s.style.width = Math.min(320, o.cols * 30 + 12) + "px"; s.style.maxHeight = "38vh";
    for (var r = 0; r < o.rows; r++) for (var c = 0; c < o.cols; c++) {
      var odd = (Math.floor(r / 5) + Math.floor(c / 5)) % 2, fill = "var(--" + (odd ? "blue" : "red") + ")";
      if (o.tiles) svg("rect", { x: c * 20 + 1, y: r * 20 + 1, width: 18, height: 18, rx: odd ? 7 : 2, fill: fill }, s);
      else if (odd) svg("rect", { x: c * 20 + 4, y: r * 20 + 4, width: 12, height: 12, fill: fill }, s);
      else svg("circle", { cx: c * 20 + 10, cy: r * 20 + 10, r: 7, fill: fill }, s);
    }
    function draw() { lines.forEach(function (l) { var at = cuts[l.way][l.i] * 20; l.path.setAttribute("d", l.way === "rows" ? "M-6 " + at + "h" + (o.cols * 20 + 12) : "M" + at + " -6v" + (o.rows * 20 + 12)); }); }
    ["rows", "cols"].forEach(function (way) {
      cuts[way].forEach(function (_, i) {
        lines.push({ way: way, i: i, path: svg("path", { stroke: "var(--ink)", "stroke-width": 4, "stroke-linecap": "round" }, s) });
        var box = el("span", "row");
        (way === "rows" ? [["▲", -1], ["▼", 1]] : [["◀", -1], ["▶", 1]]).forEach(function (k) {
          var b = btn("", k[0], function () { cuts[way][i] = Math.min((way === "rows" ? o.rows : o.cols) - 1, Math.max(1, cuts[way][i] + k[1])); draw(); if (o.onChange) o.onChange(value()); });
          b.setAttribute("aria-label", (fr() ? "Déplacer le trait " : "Move the cut ") + k[0]); add(box, b);
        });
        add(keys, box);
      });
    });
    function value() { return { rows: cuts.rows.slice(), cols: cuts.cols.slice() }; }
    draw(); add(node, s, keys);
    return { node: node, value: value };
  }

  // Ten-frames. o: { frames? (1), filled? (counters already there), tap? (empty cells are buttons that add or take
  // back a counter), onChange? }. value() is every counter shown; added() is the child's own. fill(n) adds n
  // counters from the code (to show the answer).
  function frame10(o) {
    var node = el("div", "frames"), cells = [], given = o.filled || 0;
    function added() { return cells.filter(function (c) { return c.classList.contains("mine"); }).length; }
    function paint(c, on, mine) { c.classList.toggle("full", on); c.classList.toggle("mine", on && mine); if (c.tagName === "BUTTON") c.setAttribute("aria-pressed", on ? "true" : "false"); }
    for (var f = 0; f < (o.frames || 1); f++) {
      var frame = el("div", "frame10");
      for (var i = 0; i < 10; i++) (function (k) {
        var cell = o.tap && k >= given ? btn("", "", function () { paint(cell, !cell.classList.contains("full"), true); if (o.onChange) o.onChange(given + added()); }) : el("span");
        cell.setAttribute("aria-label", (fr() ? "Case " : "Cell ") + (k + 1));
        paint(cell, k < given, false); cells.push(cell); add(frame, cell);
      })(cells.length);
      add(node, frame);
    }
    return { node: node, value: function () { return given + added(); }, added: added, fill: function (n) { cells.forEach(function (c) { if (n > 0 && !c.classList.contains("full")) { paint(c, true, true); n--; } }); } };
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
      if (major) write(s, x(i), 62, num(at2(i)), 12);
    }
    (o.marks || []).forEach(function (m) {
      var mx = x((m.at - o.min) / o.step);
      svg("circle", { cx: mx, cy: 38, r: 5, fill: "var(--purple)" }, s);
      write(s, mx, 72, m.text, 12);
    });
    var pin = svg("path", { d: "M0 36l-10-20h20z", fill: "var(--hot)", stroke: "var(--ink)", "stroke-width": 2 }, s);
    function draw() { pin.setAttribute("transform", "translate(" + x(at) + " 0)"); s.setAttribute("aria-label", num(at2(at))); }
    function go(d) { at = Math.min(steps, Math.max(0, at + d)); moved = true; draw(); if (o.onChange) o.onChange(at2(at)); }
    var row = el("div", "row"), big = o.big ? Math.round(o.big / o.step) : 0;
    [[-big, "⏪"], [-1, "◀"], [1, "▶"], [big, "⏩"]].forEach(function (b) {
      if (!b[0]) return;
      var key = btn("", b[1], function () { go(b[0]); }); key.setAttribute("aria-label", (b[0] < 0 ? "−" : "+") + num(Math.abs(b[0]) * o.step)); add(row, key);
    });
    add(node, s, row); draw();
    return { node: node, value: function () { return moved ? String(at2(at)) : null; }, set: function (v) { at = Math.round((v - o.min) / o.step); draw(); } };
  }

  // A story to watch, with a replay button (no reading needed). events: [{ pic, n, leave? }] in order; each group
  // arrives (or, with leave, some of those there drift away, faded) and shows its numeral. o: { onReplay? }.
  function story(events, o) {
    var node = el("div", "story"), stage = el("div", "stage");
    function play() {
      stage.textContent = "";
      events.forEach(function (ev, i) {
        var g = el("span", "group" + (ev.leave ? " leave" : "")); g.style.animationDelay = i * 1.1 + "s";
        for (var k = 0; k < ev.n; k++) add(g, el("span", "item", ev.pic));
        add(g, el("b", "", (ev.leave ? "−" : i ? "+" : "") + num(ev.n))); add(stage, g);
      });
    }
    var again = btn("", "↻", function () { play(); if (o && o.onReplay) o.onReplay(); });
    again.setAttribute("aria-label", fr() ? "Revoir l'histoire" : "Watch the story again");
    add(node, stage, again); play();
    return { node: node, replay: play };
  }

  function speak(text) { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { window.speechSynthesis.cancel(); var u = new window.SpeechSynthesisUtterance(text); u.lang = st.lang; window.speechSynthesis.speak(u); } }

  // The ferry crossing behind the opening and closing screens: drifting clouds, two green islets, a dock.
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.43).toFixed(2) + "s"; return node; }
    function shape(d, fill, to) { return o("path", { d: d, fill: "var(--" + fill + ")", stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" }, to); }
    o("rect", { x: 0, y: 0, width: 400, height: 170, rx: 14, fill: "var(--bg-top)" });
    o("circle", { cx: 352, cy: 44, r: 22, fill: "var(--glow)", stroke: "var(--ink)", "stroke-width": 2 });
    [[50, 44], [210, 30]].forEach(function (p, i) { o("path", { d: "M" + p[0] + " " + p[1] + "q4-18 22-12q14-14 28 2q18-2 16 14h-64q-12 0-2-4z", fill: "var(--paper)" }, later(o("g", { class: "cloud" }), i * 5)); });
    o("rect", { x: 0, y: 160, width: 400, height: 100, fill: "var(--sea)" });
    [180, 206, 232].forEach(function (y, i) { later(o("path", { class: "wave", d: "M14 " + y + "q12-8 24 0t24 0t24 0M240 " + (y + 8) + "q12-8 24 0t24 0t24 0", fill: "none", stroke: "var(--paper)", "stroke-width": 3, "stroke-linecap": "round" }), i * 3); });
    [[70, 1], [316, -1]].forEach(function (p, i) {
      var x = p[0];
      shape("M" + (x - 58) + " 166q58-52 116 0z", "leaf");
      shape("M" + x + " 142q" + p[1] * 10 + "-30 " + p[1] * 4 + "-52l8 2q" + p[1] * 6 + " 26 " + (-p[1] * 4) + " 50z", "wood");
      var crown = later(o("g", { class: "sprout" }), i * 2), tx = x + p[1] * 6;
      [[-34, 12], [-24, -12], [24, -12], [34, 12]].forEach(function (l) { shape("M" + tx + " 90q" + l[0] / 2 + " " + (l[1] - 16) + " " + l[0] + " " + l[1] + "q" + -l[0] / 2 + " -8 " + -l[0] + " " + -l[1] + "z", "leaf-dark", crown); });
    });
    var ferry = o("g", { class: "sail" });
    shape("M200 118v50h34z", "paper", ferry); shape("M194 130v38h-26z", "hot", ferry);
    shape("M156 170h92l-16 22h-62z", "wood", ferry);
    o("path", { d: "M0 262Q200 244 400 262V300H0z", fill: "var(--ground)", stroke: "var(--ink)", "stroke-width": 2 });
    for (var k = 0; k < 10; k++) o("path", { d: "M" + (20 + k * 40) + " 262v36", stroke: "var(--wood)", "stroke-width": 3 });
    [[18, 236], [52, 236], [36, 204]].forEach(function (c) { shape("M" + c[0] + " " + c[1] + "h32v32h-32z", "wood"); o("path", { d: "M" + c[0] + " " + c[1] + "l32 32", stroke: "var(--ink)", "stroke-width": 2 }); });
    [[322, 260], [346, 260], [334, 244]].forEach(function (c) { o("circle", { cx: c[0], cy: c[1], r: 13, fill: "var(--shell-dark)", stroke: "var(--ink)", "stroke-width": 2 }); });
    var sprout = o("g", { class: "sprout" });
    shape("M378 268q-16-6-16-22q16 4 16 22q0-22 18-24q0 20-18 24z", "leaf", sprout);
    var hop = o("g", { class: "hop" }), friend = mossu(pose || "happy");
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
    for (var i = 0; i < TOTAL; i++) add(lights, el("span", i < at ? "on" : "", "❦"));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = mossu(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = mossu(p); foot.replaceChild(f, friend); friend = f; }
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, sorter: sorter, stepper: stepper, dial: dial, choice: choice, bar: bar, table: table, level: level, num: num, money: money, expr: expr, pad: pad, move: move, column: column, blocks: blocks, pieces: pieces, array: array, frame10: frame10, numberLine: numberLine, story: story, mossu: mossu, speak: speak, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
