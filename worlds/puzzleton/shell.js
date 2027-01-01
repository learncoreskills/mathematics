/* global window, document, performance, parent, setTimeout */
// The Puzzleton detective frame (shared by every Puzzleton game, copied in by `npm run game:assemble`). A game calls
// Fair.play({ competency, make(tier, n) }) and only draws its own round. It talks to the app by messages only.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the game page that copies this frame calls Fair
var Fair = (function () {
  "use strict";
  var V = 1, TOTAL = 10, TRIES = 3;
  var COMMON = {
    en: { start: "Play", check: "Check", next: "Next", replay: "Play again", done: "Case closed!", score: "{correct} of {total} right first time", paused: "Paused", round: "Round {n} of {total}", more: "Finish your work first, then press Check.", yes: "Yes! Click, the pieces fit.", again: "Not yet. One piece is loose. Try again.", reveal: "Here is one that works. Let's go on.", listen: "Read aloud", red: "red", blue: "blue", green: "green", yellow: "yellow", purple: "purple" },
    fr: { start: "Jouer", check: "Vérifier", next: "Suite", replay: "Rejouer", done: "Affaire résolue !", score: "{correct} sur {total} réussis du premier coup", paused: "Pause", round: "Manche {n} sur {total}", more: "Termine d'abord, puis appuie sur Vérifier.", yes: "Oui ! Clic, les pièces s'emboîtent.", again: "Pas encore. Une pièce bouge. Réessaie.", reveal: "En voici un qui marche. On continue.", listen: "Lire à voix haute", red: "rouge", blue: "bleu", green: "vert", yellow: "jaune", purple: "violet" }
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

  // Nouk, the detective cat: the same shapes as the friend on the app's cards. Happy also raises a magnifying glass.
  function nouk(pose) {
    var s = svg("svg", { viewBox: "0 0 120 110", class: "friend " + (pose || ""), "aria-hidden": "true" });
    var g = svg("g", { transform: "translate(50 102) scale(1.8)" }, s);
    function o(tag, a, to) { return svg(tag, a, to || g); }
    function fill(tag, a, token) { a.fill = "var(--" + token + ")"; return o(tag, a); }
    function line(d, token, width) { o("path", { d: d, fill: "none", stroke: "var(--" + token + ")", "stroke-width": width, "stroke-linecap": "round" }); }
    fill("path", { d: "M-4 -36l-13 -13l-2.4 18Z" }, "nouk-ear"); fill("path", { d: "M4 -36l13 -13l2.4 18Z" }, "nouk-ear");
    line("M16 -8q22 0 16 -27", "nouk-ear", 6); fill("circle", { cx: 33, cy: -38, r: 5 }, "blue");
    fill("ellipse", { cx: -10, cy: -3, rx: 6, ry: 4 }, "nouk-dark"); fill("ellipse", { cx: 10, cy: -3, rx: 6, ry: 4 }, "nouk-dark");
    fill("ellipse", { cx: 0, cy: -21, rx: 20, ry: 18 }, "nouk");
    fill("ellipse", { cx: 0, cy: -13.7, rx: 13.2, ry: 9.9 }, "belly");
    fill("path", { d: "M-12 -12h4a3 3 0 1 1 5 0h4v8h-13Z" }, "blue"); fill("path", { d: "M-2 -12h4a3 3 0 1 1 5 0h4v8h-13Z" }, "yellow");
    var y = pose === "shrug" ? -25.5 : -27;
    [-6.8, 6.8].forEach(function (x) { fill("ellipse", { cx: x, cy: y, rx: 4.5, ry: 5.2 }, "ink"); fill("circle", { cx: x - 1.4, cy: y - 2, r: 1.6 }, "paper"); });
    line(pose === "shrug" ? "M-4 -15q4 -4 8 0" : "M-4 -18q4 4 8 0", "ink", 2.4);
    line("M-6 -19l-12 -1M-6 -15l-11 3M6 -19l12 -1M6 -15l11 3", "ink", 1.5);
    if (pose === "happy") {
      line("M-17 -18L-21 -27", "wood", 3.5);
      o("circle", { cx: -23, cy: -33, r: 7, fill: "var(--glow)", "fill-opacity": 0.5, stroke: "var(--ink)", "stroke-width": 2.5 });
    }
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
  // Difficulty 1 to 3 of round n: the app starts every game at tier 3, so a game ramps with the round number too.
  function level(tier, n) { return tier < 3 ? tier : n < 3 ? 1 : n < 7 ? 2 : 3; }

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

  // The story bank. Names carry their gender (French agrees: il / elle); things carry their words in both languages.
  var NAMES = [{ id: "mia", en: "Mia", fr: "Léa", f: true }, { id: "leo", en: "Leo", fr: "Léo", f: false }, { id: "ana", en: "Ana", fr: "Ana", f: true }, { id: "sam", en: "Sam", fr: "Sam", f: false }];
  var THINGS = {
    apple: { en: ["apple", "apples"], fr: ["pomme", "pommes"], f: true },
    marble: { en: ["marble", "marbles"], fr: ["bille", "billes"], f: true },
    sticker: { en: ["sticker", "stickers"], fr: ["autocollant", "autocollants"], f: false },
    coin: { en: ["coin", "coins"], fr: ["pièce", "pièces"], f: true },
    cookie: { en: ["cookie", "cookies"], fr: ["biscuit", "biscuits"], f: false },
    balloon: { en: ["balloon", "balloons"], fr: ["ballon", "ballons"], f: false },
    shell: { en: ["shell", "shells"], fr: ["coquillage", "coquillages"], f: false },
    card: { en: ["card", "cards"], fr: ["carte", "cartes"], f: true },
    pencil: { en: ["pencil", "pencils"], fr: ["crayon", "crayons"], f: false },
    stamp: { en: ["stamp", "stamps"], fr: ["timbre", "timbres"], f: false },
    duck: { en: ["duck", "ducks"], fr: ["canard", "canards"], f: false },
    frog: { en: ["frog", "frogs"], fr: ["grenouille", "grenouilles"], f: true },
    child: { en: ["child", "children"], fr: ["enfant", "enfants"], f: false }
  };
  // name() gives the four names in the child's language: { id, name, f }.
  function names() { return NAMES.map(function (n) { return { id: n.id, name: n[st.lang], f: n.f }; }); }
  // thing("apple") -> { one, many, f, of } where of is "de pommes" / "d'autocollants" (French) or "apples".
  function thing(id) {
    var w = THINGS[id][st.lang];
    return { id: id, one: w[0], many: w[1], f: THINGS[id].f, of: st.lang !== "fr" ? w[1] : (/^[aeiouéè]/.test(w[1]) ? "d’" : "de ") + w[1] };
  }

  // A drawn thing (40 x 40). o: { color?, mark? (adds the colour's shape), size? }. Decorative unless labelled by its button.
  var ICONS = {
    apple: ["red", "M20 13C8 6 3 18 8 28Q13 37 20 33Q27 37 32 28C37 18 32 6 20 13Z", "M20 13q0-6 5-9"],
    marble: ["blue", "M20 6a14 14 0 1 0 .1 0Z", "M12 17q3-6 9-6"],
    sticker: ["yellow", "M20 4l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z", ""],
    coin: ["yellow", "M20 6a14 14 0 1 0 .1 0Z", "M20 11a9 9 0 1 0 .1 0Z"],
    cookie: ["wood", "M20 6a14 14 0 1 0 .1 0Z", "M13 15h1M25 13h1M27 25h1M16 27h1M20 20h1"],
    balloon: ["purple", "M20 3C5 3 5 24 20 30C35 24 35 3 20 3Z", "M20 30q-5 4 0 8"],
    shell: ["hot", "M20 34L5 18Q8 6 20 6t15 12Z", "M20 34V7M20 34L11 10M20 34L29 10"],
    card: ["paper", "M9 4h22v32H9Z", "M20 13l5 7-5 7-5-7Z"],
    pencil: ["yellow", "M8 32l3-10L28 5l7 7-17 17Z", "M11 22l7 7M24 9l7 7"],
    stamp: ["green", "M7 7h26v26H7Z", "M12 28l6-9 4 5 3-3 4 7ZM26 13h1"],
    duck: ["yellow", "M6 24q2 10 16 10t14-12q-6 3-10 1q6-6 3-12t-11-4q-5 2-4 8l-7 2 7 3q-1 2-8 4Z", "M20 12h1"],
    frog: ["green", "M6 30q-2-14 6-18a5 5 0 0 1 8 0a5 5 0 0 1 8 0q8 4 6 18q-14 8-28 0Z", "M16 12h1M24 12h1M13 24q7 6 14 0"],
    child: ["soft", "M20 4a8 8 0 1 0 .1 0ZM8 37q0-16 12-16t12 16Z", "M17 11h1M22 11h1M17 15q3 2 6 0"]
  };
  function icon(name, o) {
    o = o || {};
    var d = ICONS[name], s = svg("svg", { viewBox: "0 0 40 40", class: "icon", "aria-hidden": "true" });
    if (o.size) { s.style.width = o.size + "px"; s.style.height = o.size + "px"; }
    svg("path", { d: d[1], fill: "var(--" + (o.color || d[0]) + ")", stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" }, s);
    if (d[2]) svg("path", { d: d[2], fill: "none", stroke: "var(--ink)", "stroke-width": 2, "stroke-linecap": "round" }, s);
    if (o.mark && o.color) { svg("circle", { cx: 31, cy: 31, r: 8.5, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.5 }, s); write(s, 31, 35, MARK[o.color] || "", 12); }
    return s;
  }

  function write(s, x, y, text, size, fill) {
    var tx = svg("text", { x: x, y: y, "text-anchor": "middle", "font-size": size || 14, "font-weight": 800, fill: "var(--" + (fill || "ink") + ")" }, s);
    tx.textContent = text; return tx;
  }

  // A story card: short lines, each with a speaker button. lines: [text | { text, pic? }]. o: { onLine(i) }.
  // Returns { node, mark(i, cls), text() }.
  function story(lines, o) {
    var node = el("div", "story"), rows = [], all = [];
    lines.forEach(function (l, i) {
      var line = typeof l === "string" ? { text: l } : l, row = el("div", "line");
      var b = btn("speaker", "🔊", function () { speak(line.text); if (o && o.onLine) o.onLine(i); });
      b.setAttribute("aria-label", ui("listen") + " " + (i + 1));
      add(row, b, line.pic, el("p", "", line.text)); add(node, row); rows.push(row); all.push(line.text);
    });
    return { node: node, mark: function (i, cls) { rows[i].classList.add(cls); }, text: function () { return all.join(" "); } };
  }

  // A little scene where things are tapped on and off. o: { scene: "table"|"pond"|"shelf"|"bus", kinds: [{ id, icon,
  // color?, mark?, label? }], start?: { kindId: n }, rows? (one row per kind, in columns, to compare), max? (20),
  // fixed? (only shows), onChange? }. Each wing button adds one of its kind; a token on stage leaves when tapped.
  // Returns { node, add(kind), remove(i), count(kind?), set(kind, n), clear(), value() (total as string, null until
  // touched), number() (writes 1, 2, 3 on the tokens), mark(i, cls) }.
  function stage(o) {
    var held = [], touched = false, max = o.max || 20, node = el("div", "stage " + (o.scene || "table")), floor = el("div", "floor"), wings = el("div", "row wings");
    function kind(id) { return o.kinds.filter(function (k) { return k.id === id; })[0]; }
    function count(id) { return id === undefined ? held.length : held.filter(function (h) { return h === id; }).length; }
    function draw(numbers) {
      floor.textContent = "";
      var lanes = o.rows ? o.kinds.map(function (k) { var lane = el("div", "lane"); add(floor, lane); return { id: k.id, node: lane, n: 0 }; }) : null, seen = {};
      held.forEach(function (id, i) {
        var k = kind(id), tok = o.fixed ? el("span", "token") : btn("token", undefined, function () { remove(i); });
        add(tok, icon(k.icon, { color: k.color, mark: k.mark }));
        tok.setAttribute("aria-label", (k.label || thing(k.icon).one) + " " + (i + 1));
        seen[id] = (seen[id] || 0) + 1;
        if (numbers) add(tok, el("b", "", String(o.rows ? seen[id] : i + 1)));
        add(lanes ? lanes.filter(function (l) { return l.id === id; })[0].node : floor, tok);
      });
    }
    function changed() { touched = true; if (o.onChange) o.onChange(held.length); }
    function push(id) { if (count() < max * (o.rows ? o.kinds.length : 1) && count(id) < max) held.push(id); }
    function addOne(id) { push(id); draw(); changed(); }
    function remove(i) { held.splice(i, 1); draw(); changed(); }
    function set(id, n) { held = held.filter(function (h) { return h !== id; }); for (var i = 0; i < n; i++) push(id); draw(); }
    if (!o.fixed) o.kinds.forEach(function (k) {
      var b = btn("wing", "+", function () { addOne(k.id); }); add(b, icon(k.icon, { color: k.color, mark: k.mark }));
      b.setAttribute("aria-label", "+ " + (k.label || thing(k.icon).one)); add(wings, b);
    });
    o.kinds.forEach(function (k) { for (var i = 0; i < ((o.start || {})[k.id] || 0); i++) push(k.id); });
    add(node, floor, o.fixed ? null : wings); draw();
    return {
      node: node, add: addOne, remove: remove, count: count, set: set, clear: function () { held = []; draw(); },
      value: function () { return touched ? String(held.length) : null; }, number: function () { draw(true); },
      mark: function (i, cls) { var all = floor.querySelectorAll(".token"); if (all[i]) all[i].classList.add(cls); }
    };
  }

  // Labelled bars on one common scale. o: { max, rows: [{ label?, value, color?, fixed?, min?, max?, step?, big?,
  // cuts? (equal parts), shade? (parts shaded from the left), segments? [{ size, color, text? }], text? (on a fixed
  // bar), bracket? { from, to, text? } }], onChange?(values), onPart?(row, part) (the parts of `cuts` become buttons) }.
  // A movable bar gets − and + ends and never shows its number. Returns { node, get(i), values(), set(i, v), cut(i, n),
  // shade(i, k), bracket(i, from, to, text), mark(i, cls), value() ("a,b" of the movable bars, null until moved) }.
  function bars(o) {
    var rows = o.rows.map(function (r) { var c = {}; for (var k in r) c[k] = r[k]; return c; }), moved = false, node = el("div", "bars"), views = [];
    var top = o.max || Math.max.apply(null, rows.map(function (r) { return r.max || r.value; }));
    var wide = function (v) { return (v / top) * 100 + "%"; };
    function draw(i) {
      var r = rows[i], fill = views[i].fill, under = views[i].under;
      fill.textContent = ""; under.textContent = ""; fill.style.width = wide(r.segments ? r.segments.reduce(function (a, s) { return a + s.size; }, 0) : r.value);
      if (r.segments) r.segments.forEach(function (s) {
        var part = el("span", "part", (MARK[s.color] || "") + (s.text === undefined ? "" : " " + s.text));
        part.style.flex = s.size + " 1 0"; part.style.background = s.color ? "var(--" + s.color + ")" : "var(--paper)"; add(fill, part);
      });
      else for (var k = 0, n = r.cuts || 1; k < n; k++) {
        (function (k2) {
          var on = r.shade !== undefined && k2 < r.shade, part = o.onPart ? btn("part", undefined, function () { moved = true; o.onPart(i, k2); }) : el("span", "part");
          part.style.flex = "1 1 0"; part.style.background = r.shade === undefined || on ? "var(--" + (r.color || "blue") + ")" : "var(--paper)";
          if (on) part.classList.add("shade");
          if (o.onPart) part.setAttribute("aria-label", (r.label || "") + " " + (k2 + 1) + (on ? " ■" : ""));
          if (r.fixed && r.text !== undefined && n === 1) part.textContent = r.text;
          add(fill, part);
        })(k);
      }
      if (r.bracket) {
        var br = el("span", "bracket", r.bracket.text === undefined ? "" : String(r.bracket.text));
        br.style.marginLeft = wide(r.bracket.from); br.style.width = wide(r.bracket.to - r.bracket.from); add(under, br);
      }
    }
    function values() { return rows.map(function (r) { return r.value; }); }
    var moving = rows.some(function (r) { return !r.fixed; }), jumping = rows.some(function (r) { return !r.fixed && r.big; });
    function gap() { return el("span", "end"); }
    rows.forEach(function (r, i) {
      var row = el("div", "barrow"), line = el("div", "ends"), track = el("div", "track"), fill = el("div", "fill"), under = el("div", "under");
      if (r.label) add(row, el("span", "name", r.label));
      add(track, fill);
      function end(sign, by) {
        var b = btn("end", sign + (by > (r.step || 1) ? by : ""), function () {
          var v = Math.min(r.max === undefined ? top : r.max, Math.max(r.min || 0, r.value + (sign === "−" ? -by : by)));
          if (v === r.value) return;
          r.value = v; moved = true; draw(i); if (o.onChange) o.onChange(values());
        });
        b.setAttribute("aria-label", (r.label || String(i + 1)) + " " + sign + " " + by); return b;
      }
      if (moving) add(line, jumping ? (r.big && !r.fixed ? end("−", r.big) : gap()) : null, r.fixed ? gap() : end("−", r.step || 1));
      add(line, track);
      if (moving) add(line, r.fixed ? gap() : end("+", r.step || 1), jumping ? (r.big && !r.fixed ? end("+", r.big) : gap()) : null);
      add(row, line, under); add(node, row); views.push({ row: row, fill: fill, under: under }); draw(i);
    });
    return {
      node: node, values: values, get: function (i) { return rows[i].value; },
      set: function (i, v) { rows[i].value = v; draw(i); }, cut: function (i, n) { rows[i].cuts = n; draw(i); },
      shade: function (i, k) { rows[i].shade = k; draw(i); },
      bracket: function (i, from, to, text) { rows[i].bracket = { from: from, to: to, text: text }; draw(i); },
      mark: function (i, cls) { views[i].row.classList.add(cls); },
      value: function () { return moved ? rows.filter(function (r) { return !r.fixed; }).map(function (r) { return r.value; }).join(",") : null; }
    };
  }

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

  // The detective town behind the opening and closing screens: lit windows, a clock tower, the evidence board, a
  // sweeping lens and puzzle pieces dropping into place.
  var PIECE = "M3 7h6a3 3 0 1 1 6 0h6v6a3 3 0 1 1 0 6v3H3Z";
  function fairScene(pose) {
    var s = svg("svg", { viewBox: "0 0 400 300", class: "scene", "aria-hidden": "true" });
    function o(tag, a, to) { return svg(tag, a, to || s); }
    function later(node, i) { node.style.animationDelay = (-i * 0.53).toFixed(2) + "s"; return node; }
    function shape(tag, a, fill, to) { a.fill = "var(--" + fill + ")"; a.stroke = "var(--ink)"; if (!a["stroke-width"]) a["stroke-width"] = 2; return o(tag, a, to); }
    o("rect", { x: 0, y: 0, width: 400, height: 262, rx: 18, fill: "var(--night)" });
    shape("circle", { cx: 348, cy: 40, r: 18 }, "glow");
    [[40, 30], [120, 54], [238, 26], [300, 72]].forEach(function (p, i) { later(o("circle", { class: "lamp", cx: p[0], cy: p[1], r: 2.5, fill: "var(--paper)" }), i); });
    // Town houses.
    [[0, 132, 62], [62, 160, 54], [282, 150, 58], [340, 124, 60]].forEach(function (h, k) {
      shape("rect", { x: h[0], y: h[1], width: h[2], height: 262 - h[1] }, "town");
      shape("path", { d: "M" + (h[0] - 4) + " " + h[1] + "l" + (h[2] / 2 + 4) + " -26 " + (h[2] / 2 + 4) + " 26z" }, "wood");
      for (var i = 0; i < 4; i++) later(shape("rect", { class: "lamp", x: h[0] + 10 + (i % 2) * (h[2] - 34), y: h[1] + 14 + Math.floor(i / 2) * 32, width: 14, height: 16, rx: 3 }, "glow"), k + i);
    });
    // The clock tower.
    shape("rect", { x: 174, y: 70, width: 52, height: 192 }, "town");
    shape("path", { d: "M168 70l32-40 32 40z" }, "wood");
    shape("circle", { cx: 200, cy: 98, r: 18 }, "paper");
    o("path", { d: "M200 86v12l9 6", fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" });
    // The evidence board: pinned cards joined by string.
    shape("rect", { x: 12, y: 160, width: 98, height: 76, rx: 6, "stroke-width": 2 }, "soft");
    [[22, 170], [74, 172], [44, 204]].forEach(function (p, k) {
      shape("rect", { x: p[0], y: p[1], width: 26, height: 24, rx: 2 }, "paper");
      o("text", { x: p[0] + 13, y: p[1] + 18, "text-anchor": "middle", "font-size": 13, fill: "var(--ink)" }).textContent = ["●", "▲", "?"][k];
    });
    o("path", { d: "M35 172L87 174L57 206Z", fill: "none", stroke: "var(--hot)", "stroke-width": 2 });
    [[35, 172], [87, 174], [57, 206]].forEach(function (p) { shape("circle", { cx: p[0], cy: p[1], r: 3 }, "red"); });
    o("path", { d: "M30 236v28M92 236v28", stroke: "var(--wood)", "stroke-width": 6 });
    // Puzzle pieces dropping into place.
    [[118, 66, "blue"], [250, 56, "yellow"], [262, 112, "green"], [110, 118, "purple"]].forEach(function (p, i) {
      var at = o("g", { transform: "translate(" + p[0] + " " + p[1] + ") scale(1.3)" });
      var g = later(o("g", { class: "piece" }, at), i);
      shape("path", { d: PIECE, "stroke-width": 1.5 }, p[2], g);
    });
    // The magnifying glass sweeping on the right.
    var lens = o("g", { class: "lens" });
    o("path", { d: "M352 214l24 30", stroke: "var(--wood)", "stroke-width": 11, "stroke-linecap": "round" }, lens);
    o("circle", { cx: 336, cy: 196, r: 26, fill: "var(--glow)", "fill-opacity": 0.45, stroke: "var(--ink)", "stroke-width": 9 }, lens);
    o("circle", { cx: 336, cy: 196, r: 26, fill: "none", stroke: "var(--accent)", "stroke-width": 5 }, lens);
    o("path", { d: "M0 262Q200 240 400 262V300H0z", fill: "var(--ground)" });
    for (var c = 0; c < 22; c++) o("ellipse", { cx: 10 + (c % 11) * 37 + (c > 10 ? 18 : 0), cy: c > 10 ? 290 : 274, rx: 12, ry: 5, fill: "none", stroke: "var(--ink)", "stroke-width": 1, opacity: 0.35 });
    var hop = o("g", { class: "hop" }), friend = nouk(pose || "happy");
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

  // One of the ten puzzle pieces of the progress row: filled when done.
  function mark(done) {
    var s = svg("svg", { viewBox: "2 2 23 21", class: done ? "on" : "", "aria-hidden": "true" });
    svg("path", { d: PIECE }, s); return s;
  }

  function show() {
    var r = nextRound(), tries = 0, asked = clock(), over = false;
    app.textContent = ""; document.body.classList.remove("intro");
    var lights = el("div", "lights"); lights.setAttribute("aria-label", ui("round", { n: at + 1, total: TOTAL }));
    for (var i = 0; i < TOTAL; i++) add(lights, mark(i < at));
    var goal = el("div", "goal panel"), words = el("p", "", r.goal), listen = btn("", "🔊", function () { speak(r.goal); });
    listen.setAttribute("aria-label", ui("listen")); add(goal, words, listen);
    var board = el("div", "counter"), foot = el("div", "foot"), say = el("div", "say panel"), actions = el("div", "row");
    say.setAttribute("role", "status");
    var friend = nouk(""), check = btn("primary", ui("check"), judge);
    function pose(p) { var f = nouk(p); foot.replaceChild(f, friend); friend = f; }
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
    var theme = document.getElementById("world-theme"), young = /^(k|g1)$/.test((theme && theme.getAttribute("data-variant")) || "");
    if (st.sound && (young || r.voice)) speak(r.speech || r.goal);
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

  return { play: play, t: t, el: el, add: add, btn: btn, svg: svg, write: write, wheel: wheel, sorter: sorter, stepper: stepper, choice: choice, bar: bar, table: table, level: level, num: num, money: money, pct: pct, pad: pad, say: speak, speak: speak, story: story, stage: stage, bars: bars, slots: slots, icon: icon, names: names, thing: thing, nouk: nouk, int: int, pick: pick, shuffle: shuffle, MARK: MARK, lang: function () { return st.lang; } };
})();
