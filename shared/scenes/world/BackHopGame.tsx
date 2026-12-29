import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeBackHop, tenBelow } from "../../world-games/backhop.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BackHopGame as BackHopData } from "./types.js";

const CSS = `
.fg--w-backhop .bh-path{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;max-width:430px;margin:0 auto;padding:.6rem;border-radius:18px;background:#2e6b3a}
.fg--w-backhop .bh-tick{width:5px;height:22px;border-radius:3px;background:#fff}
.fg--w-backhop .bh-spot{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:68px;height:68px;padding:0 4px;border:3px solid var(--c2);border-radius:12px;background:#fff;color:#1d2330;font-size:1.5rem;font-weight:900}
.fg--w-backhop .bh-flag{background:#ffd34d;border-color:#b8860b}
.fg--w-backhop .bh-arc{padding:.1rem .6rem;border:3px dashed #fff;border-radius:999px;color:#fff;font-size:1.2rem;font-weight:900}
.fg--w-backhop .bh-slide{display:flex;align-items:center;justify-content:center;gap:.4rem;max-width:340px;margin:0 auto;color:var(--ink);font-weight:900}
.fg--w-backhop .bh-slide input{flex:1;min-width:110px;height:48px;accent-color:var(--c1)}
.fg--w-backhop .bh-sum{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem;color:var(--ink);font-size:1.5rem;font-weight:900}
.fg--w-backhop .bh-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;max-width:340px;margin:0 auto}
.fg--w-backhop button.bh-btn{min-width:52px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-backhop button.bh-btn[aria-pressed="true"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-backhop button.bh-btn:disabled{opacity:.5;cursor:default}
`;

type Box = "ten" | "end";
type Hop = "first" | "second";
interface State {
  first: number;
  second: number;
  ten: string;
  end: string;
  at: Box;
  /** The hop just changed, so one drag of a slider is one step to undo. */
  moved?: Hop | undefined;
}

/** Back Over Ten Hop: set two hops back (to the ten, then the rest) and write where the rabbit stops. */
export function BackHopGame({ scene, outcome, onAnswer }: SceneRendererProps<BackHopData>) {
  useGameStyles("w-backhop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, findTen, squares, words, skin, ui } = scene;
  const [history, setHistory] = useState<State[]>([{ first: 0, second: 0, ten: "", end: "", at: findTen ? "ten" : "end" }]);
  const now = history[history.length - 1]!;
  const flag = findTen ? now.ten || "?" : String(tenBelow(a));

  const push = (next: State, spoken: string): void => {
    const same = next.moved !== undefined && next.moved === now.moved;
    setHistory([...(same ? history.slice(0, -1) : history), next]);
    announce(spoken);
  };
  const setHop = (hop: Hop, value: number): void => {
    const length = Math.min(9, Math.max(0, value));
    push({ ...now, [hop]: length, moved: hop }, `${words[hop === "first" ? "hop1" : "hop2"]} ${length}`);
  };
  const type = (digit: number): void => {
    const box = now.at;
    // A full box starts again, so a child can retype it without erasing first.
    const written = `${now[box].length >= 2 ? "" : now[box]}${digit}`;
    const at: Box = box === "ten" && written.length >= 2 ? "end" : box;
    push({ ...now, [box]: written, at, moved: undefined }, `${words[box]} ${written}`);
  };
  const erase = (): void => {
    const box: Box = now[now.at] === "" && findTen ? "ten" : now.at;
    push({ ...now, [box]: now[box].slice(0, -1), at: box, moved: undefined }, words.erase);
  };

  const boxButton = (box: Box) => (
    <button
      type="button"
      className="bh-btn"
      aria-label={`${words[box]}: ${now[box] || words.empty}`}
      aria-pressed={now.at === box}
      disabled={locked}
      onClick={() => push({ ...now, at: box, moved: undefined }, words[box])}
    >
      {now[box] || "?"}
    </button>
  );

  const slider = (hop: Hop, name: string) => (
    <div className="bh-slide">
      <span aria-hidden="true">{name}</span>
      <button type="button" className="bh-btn" aria-label={`${words.less} ${name}`} disabled={locked || now[hop] === 0} onClick={() => setHop(hop, now[hop] - 1)}>
        −
      </button>
      <input type="range" min={0} max={9} value={now[hop]} aria-label={name} disabled={locked} onChange={(e) => setHop(hop, Number(e.target.value))} />
      <button type="button" className="bh-btn" aria-label={`${words.more} ${name}`} disabled={locked || now[hop] === 9} onClick={() => setHop(hop, now[hop] + 1)}>
        +
      </button>
    </div>
  );

  // The drawing keeps the same size whatever the sliders say, so it never shows whether a hop fits.
  const ticks = (count: number, key: string) => (squares ? Array.from({ length: count }, (_, i) => <span key={`${key}${i}`} className="bh-tick" />) : null);
  const complete = now.first > 0 && now.second > 0 && now.end !== "" && (!findTen || now.ten !== "");

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-backhop">
      <div className="bh-path" role="img" aria-label={`${words.path}: ${words.end} ${now.end || "?"}, ${words.flag} ${flag}, ${words.start} ${a}`}>
        <span className="bh-spot">
          <span>🏁</span>
          {now.end || "?"}
        </span>
        <span className="bh-arc">← {now.second || "?"}</span>
        {ticks(9, "l")}
        <span className="bh-spot bh-flag">
          <span>🚩</span>
          {flag}
        </span>
        {ticks(a - tenBelow(a) - 1, "r")}
        <span className="bh-arc">← {now.first || "?"}</span>
        <span className="bh-spot">
          <span>🐇</span>
          {a}
        </span>
      </div>
      {slider("first", words.hop1)}
      {slider("second", words.hop2)}
      <div className="bh-sum" role="group" aria-label={words.slots}>
        {findTen && (
          <>
            <span aria-hidden="true">🚩</span>
            {boxButton("ten")}
          </>
        )}
        <span>
          {a} − {b} = {a} − {now.first || "?"} − {now.second || "?"} =
        </span>
        {boxButton("end")}
      </div>
      <div className="bh-row" role="group" aria-label={words.keys}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="bh-btn" aria-label={`${words.digit} ${d}`} disabled={locked} onClick={() => type(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="bh-btn" aria-label={words.erase} disabled={locked || (now.ten === "" && now.end === "")} onClick={erase}>
          ⌫
        </button>
      </div>
      <div className="bh-row">
        <button type="button" className="bh-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || !complete}
          onClick={() => send(judgeBackHop({ a, b, findTen }, { ten: Number(now.ten), first: now.first, second: now.second, end: Number(now.end) }))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
