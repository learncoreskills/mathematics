import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeCrate } from "../../world-games/cratecrack.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CrateCrackGame as CrateCrackData } from "./types.js";

const CSS = `
.fg--w-cratecrack .cc-yard{display:flex;flex-direction:column;align-items:center;gap:.5rem;width:min(96vw,440px);margin:0 auto;padding:.6rem;border-radius:20px;background:#d9efc2;border:4px solid var(--c1);color:#1d2330}
.fg--w-cratecrack .cc-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;margin:0}
.fg--w-cratecrack .cc-five{display:grid;grid-template-columns:repeat(5,48px);justify-content:center;gap:4px}
.fg--w-cratecrack button.cc-chick{width:48px;height:48px;padding:0;border:2px solid #b8860b;border-radius:12px;background:#fff8d6;font-size:1.6rem;cursor:pointer}
.fg--w-cratecrack button.cc-crate{display:flex;flex-direction:column;align-items:center;justify-content:center;width:62px;height:62px;padding:0;border:4px solid #6b3f16;border-radius:8px;background:repeating-linear-gradient(0deg,#e3b273 0 12px,#c98a46 12px 15px);color:#2b1704;font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-cratecrack .cc-open{width:100%;padding:.4rem;border:4px dashed #6b3f16;border-radius:14px;background:#f3ddb8}
.fg--w-cratecrack .cc-night{background:#4a3520;color:#fff}
.fg--w-cratecrack .cc-truck{width:100%;min-height:64px;padding:.4rem;border-radius:14px 30px 10px 10px;background:#cfe0ff;border-bottom:8px solid #333}
.fg--w-cratecrack .cc-label{margin:0;font-weight:900;text-align:center}
.fg--w-cratecrack button.cc-btn{min-width:52px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-cratecrack button.cc-btn[aria-pressed="true"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-cratecrack button:disabled{cursor:default;opacity:.55}
.fg--w-cratecrack .cc-slot{display:flex;align-items:center;justify-content:center;gap:.5rem;color:var(--ink);font-weight:900}
`;

type Box = "first" | "second" | "left";
interface State {
  /** Loose chicks and chicks of the open crate that are on the truck, by place. */
  loose: number[];
  inside: number[];
  open: number | null;
  /** The number taken from the dark crate. */
  dark: number;
  /** A chick left a crate while loose chicks were still waiting. */
  early: boolean;
  first: string;
  second: string;
  left: string;
  at: Box;
}

const places = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** Crack the Crate of Ten: load the loose chicks, open a crate for the rest, then write how many stay. */
export function CrateCrackGame({ scene, outcome, onAnswer }: SceneRendererProps<CrateCrackData>) {
  useGameStyles("w-cratecrack", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, mode, words, skin, ui } = scene;
  const ones = a % 10;
  const tens = (a - ones) / 10;
  const numbers = mode === "numbers";
  const [history, setHistory] = useState<State[]>([
    { loose: [], inside: [], open: null, dark: 0, early: false, first: "", second: "", left: "", at: numbers ? "first" : "left" },
  ]);
  const now = history[history.length - 1]!;

  const push = (next: State, spoken: string): void => {
    setHistory([...history, next]);
    announce(spoken);
  };
  const waiting = now.loose.length < ones;
  const toggle = (list: number[], i: number): number[] => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
  const moveLoose = (i: number): void => push({ ...now, loose: toggle(now.loose, i) }, `${words.loose} ${i + 1}`);
  const moveInside = (i: number): void => {
    const adding = !now.inside.includes(i);
    push({ ...now, inside: toggle(now.inside, i), early: now.early || (adding && waiting) }, `${words.inside} ${i + 1}`);
  };
  const setDark = (value: number): void => push({ ...now, dark: value, early: now.early || (value > now.dark && waiting) }, `${words.second} ${value}`);

  const type = (digit: number): void => {
    const box = now.at;
    // The two parts are one digit each; a full box for what stays starts again.
    const written = box === "left" && now.left.length < 2 ? `${now.left}${digit}` : String(digit);
    const at: Box = box === "first" ? "second" : "left";
    push({ ...now, [box]: written, at }, `${words[box]} ${written}`);
  };

  const boxButton = (box: Box) => (
    <div className="cc-slot">
      <span aria-hidden="true">{words[box]}</span>
      <button
        type="button"
        className="cc-btn"
        aria-label={`${words[box]}: ${now[box] || words.empty}`}
        aria-pressed={now.at === box}
        disabled={locked}
        onClick={() => push({ ...now, at: box }, words[box])}
      >
        {now[box] || "?"}
      </button>
    </div>
  );

  const chick = (label: string, i: number, onClick: () => void) => (
    <button key={i} type="button" className="cc-chick" aria-label={`${label} ${i + 1}`} disabled={locked} onClick={onClick}>
      🐥
    </button>
  );

  const complete = now.left !== "" && (numbers ? now.first !== "" && now.second !== "" : now.loose.length + now.inside.length + now.dark > 0);
  const submit = (): void => {
    const first = numbers ? Number(now.first) : now.loose.length;
    const second = numbers ? Number(now.second) : mode === "dark" ? now.dark : now.inside.length;
    send(judgeCrate({ a, b }, { first, second, early: now.early, left: Number(now.left) }));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cratecrack">
      {!numbers && (
        <div className="cc-yard">
          <div className="cc-row" role="group" aria-label={words.pen}>
            {places(tens).map((i) =>
              i === now.open ? null : (
                <button
                  key={i}
                  type="button"
                  className="cc-crate"
                  aria-label={`${words.openCrate} ${i + 1}`}
                  disabled={locked || now.open !== null}
                  onClick={() => push({ ...now, open: i }, words.open)}
                >
                  <span aria-hidden="true">📦</span>10
                </button>
              ),
            )}
          </div>
          <div className="cc-row" role="group" aria-label={words.loose}>
            {places(ones).map((i) => (now.loose.includes(i) ? null : chick(words.loose, i, () => moveLoose(i))))}
          </div>
          {now.open !== null && mode === "see" && (
            <div className="cc-open" role="group" aria-label={words.open}>
              <p className="cc-label">{words.open}</p>
              <div className="cc-five">
                {places(10).map((i) => (now.inside.includes(i) ? <span key={i} /> : chick(words.inside, i, () => moveInside(i))))}
              </div>
            </div>
          )}
          {now.open !== null && mode === "dark" && (
            <div className="cc-open cc-night" role="group" aria-label={words.open}>
              <p className="cc-label">{words.dark}</p>
              <div className="cc-row">
                <button type="button" className="cc-btn" aria-label={words.less} disabled={locked || now.dark === 0} onClick={() => setDark(now.dark - 1)}>
                  −
                </button>
                <span className="cc-label">
                  {words.second}: {now.dark}
                </span>
                <button type="button" className="cc-btn" aria-label={words.more} disabled={locked || now.dark === 10} onClick={() => setDark(now.dark + 1)}>
                  +
                </button>
              </div>
            </div>
          )}
          <div className="cc-truck" role="group" aria-label={words.truck}>
            <p className="cc-label">
              🚚 {words.truck}: {b}
            </p>
            <div className="cc-five">
              {places(ones).map((i) => (now.loose.includes(i) ? chick(`${words.back} ${words.loose}`, i, () => moveLoose(i)) : null))}
              {places(10).map((i) => (now.inside.includes(i) ? chick(`${words.back} ${words.inside}`, i, () => moveInside(i)) : null))}
            </div>
          </div>
        </div>
      )}
      <div className="cc-row" role="group" aria-label={words.slots}>
        {numbers && (
          <>
            <span className="cc-slot">
              🚚 {a} − {b}
            </span>
            {boxButton("first")}
            {boxButton("second")}
          </>
        )}
        {boxButton("left")}
      </div>
      <div className="cc-row" role="group" aria-label={words.keys}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="cc-btn" aria-label={`${words.digit} ${d}`} disabled={locked} onClick={() => type(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="cc-btn" aria-label={words.erase} disabled={locked || now[now.at] === ""} onClick={() => push({ ...now, [now.at]: now[now.at].slice(0, -1) }, words.erase)}>
          ⌫
        </button>
      </div>
      <div className="cc-row">
        <button type="button" className="cc-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !complete} onClick={submit}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
