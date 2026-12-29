import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { PairOffGame as Data } from "./types.js";

const CSS = `
.fg--pair-off .po-basket{width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:.5rem;padding:.6rem;border:4px solid #a86b32;border-radius:14px 14px 30px 30px;background:#fbe9c8}
.fg--pair-off .po-grip{min-width:160px;min-height:52px;padding:.3rem 1rem;border:3px dashed var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:grab;touch-action:none;position:relative}
.fg--pair-off .po-grip.po-drag{z-index:5;cursor:grabbing}
.fg--pair-off .po-toys{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;min-height:48px;font-size:1.9rem}
.fg--pair-off .po-jumble{display:grid;grid-template-columns:repeat(5,52px);gap:4px}
.fg--pair-off .po-toy{width:52px;height:52px;padding:0;border:3px solid transparent;border-radius:50%;background:#fff;font-size:1.7rem;cursor:pointer}
.fg--pair-off .po-toy[aria-pressed="true"]{border-color:var(--ink);background:var(--c2)}
.fg--pair-off .po-line{display:flex;align-items:center;gap:.4rem;width:100%;min-height:48px;padding:.1rem .4rem;box-sizing:border-box;border-radius:12px;background:#fff;font-size:1.6rem;overflow-x:auto}
.fg--pair-off .po-line span{flex:none;width:2.2rem;text-align:center}
.fg--pair-off .po-number{font-size:3rem;font-weight:900;line-height:1}
.fg--pair-off .po-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:center}
.fg--pair-off .po-btn{min-width:52px;min-height:52px;padding:.3rem .8rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--pair-off .po-btn:disabled{opacity:.45;cursor:default}
.fg--pair-off .po-bins{display:flex;gap:.6rem;width:100%;align-items:stretch}
.fg--pair-off .po-bin{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:.4rem;padding:.4rem;border:4px solid var(--c1);border-radius:16px;background:#fff}
.fg--pair-off .po-wait{margin:0;font-weight:800;text-align:center}
`;

/** Fair or Left Over?: pair off the toys, then put each basket in a bin (and name the half of a fair one). */
export function PairOffGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("pair-off", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, baskets, mode, max } = scene;
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [pairs, setPairs] = useState<Record<number, number>>({});
  const [ticked, setTicked] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);

  const front = baskets.findIndex((_, i) => placed[i] === undefined);
  const basket = baskets[front];
  const done = front === -1;
  const name = (i: number): string => `${ui["poBasket"]} ${i + 1}`;
  const paired = pairs[front] ?? 0;

  const place = (choice: string): void => {
    if (locked || done) return;
    setPlaced({ ...placed, [front]: choice });
    setTicked([]);
    setAsking(false);
    announce(`${name(front)}: ${choice === "x" ? ui["poLeft"] : `${ui["poFair"]}, ${ui["poEach"]} ${choice}`}`);
  };

  const toBin = (fair: boolean): void => {
    if (locked || done) return;
    if (!fair) return place("x");
    setAsking(true);
    announce(`${ui["poAsk"]}`);
  };

  const takeBack = (i: number): void => {
    if (locked) return;
    const rest = { ...placed };
    delete rest[i];
    setPlaced(rest);
    setTicked([]);
    setAsking(false);
    announce(`${ui["poTake"]} ${name(i)}`);
  };

  const pairUp = (count: number): void => {
    if (locked || basket === undefined) return;
    setPairs({ ...pairs, [front]: count });
    announce(`${ui["poLine1"]}: ${count}. ${ui["poLine2"]}: ${count}. ${ui["poInside"]}: ${basket.n - 2 * count}`);
  };

  const down = (e: PointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    if (locked) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent): void => {
    if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
  };
  const up = (e: PointerEvent<HTMLButtonElement>): void => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    dragged.current = true;
    // The dragged handle ignores the pointer, so the bin under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-bin]");
    e.currentTarget.style.pointerEvents = "";
    const own = e.currentTarget.closest(".fg");
    if (target != null && own !== null && own.contains(target)) toBin(target.getAttribute("data-bin") === "fair");
  };

  const toys = (count: number, toy: string) => Array.from({ length: count }, (_, i) => <span key={i}>{toy}</span>);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="pair-off">
      {basket === undefined ? (
        <p className="po-wait">{ui["poDone"]}</p>
      ) : (
        <div className="po-basket" key={front}>
          <button
            type="button"
            className={`po-grip${drag !== null ? " po-drag" : ""}`}
            style={drag !== null ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
            disabled={locked}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => setDrag(null)}
            onClick={() => {
              if (dragged.current) dragged.current = false;
              else announce(`${ui["poDrag"]}`);
            }}
          >
            <span aria-hidden="true">🧺 </span>
            {name(front)}
          </button>
          {mode === "pair" && (
            <>
              <div className="po-toys" role="img" aria-label={`${ui["poInside"]}: ${basket.n - 2 * paired}`}>
                {toys(basket.n - 2 * paired, basket.toy)}
              </div>
              {(["poLine1", "poLine2"] as const).map((line, k) => (
                <div className="po-line" key={line} role="img" aria-label={`${ui[line]}: ${paired}`}>
                  <span aria-hidden="true">{k === 0 ? "🦀" : "🐬"}</span>
                  {toys(paired, basket.toy)}
                </div>
              ))}
              <div className="po-row">
                <button type="button" className="po-btn" disabled={locked || basket.n - 2 * paired < 2} onClick={() => pairUp(paired + 1)}>
                  {ui["poPair"]}
                </button>
                <button type="button" className="po-btn" disabled={locked || paired === 0} onClick={() => pairUp(0)}>
                  {ui["poReset"]}
                </button>
              </div>
            </>
          )}
          {mode === "tick" && (
            <div className="po-jumble">
              {basket.spots.map((spot, i) => (
                <button
                  key={spot}
                  type="button"
                  className="po-toy"
                  style={{ gridColumn: (spot % 5) + 1, gridRow: Math.floor(spot / 5) + 1 }}
                  aria-label={`${ui["poToy"]} ${i + 1}`}
                  aria-pressed={ticked.includes(spot)}
                  disabled={locked}
                  onClick={() => setTicked(ticked.includes(spot) ? ticked.filter((s) => s !== spot) : [...ticked, spot])}
                >
                  {basket.toy}
                </button>
              ))}
            </div>
          )}
          {mode === "number" && (
            <div className="po-row" role="img" aria-label={`${ui["poInside"]}: ${basket.n}`}>
              <span className="po-number">{basket.n}</span>
              <span className="po-number">{basket.toy}</span>
            </div>
          )}
        </div>
      )}
      {asking && !done && (
        <>
          <p className="po-wait">{ui["poAsk"]}</p>
          <div className="po-row">
            {Array.from({ length: max }, (_, i) => (
              <button key={i} type="button" className="po-btn" aria-label={`${ui["poEach"]} ${i + 1}`} disabled={locked} onClick={() => place(String(i + 1))}>
                {i + 1}
              </button>
            ))}
            <button type="button" className="po-btn" disabled={locked} onClick={() => setAsking(false)}>
              {ui["poCancel"]}
            </button>
          </div>
        </>
      )}
      <div className="po-bins">
        {[true, false].map((fair) => (
          <div className="po-bin" key={String(fair)} data-bin={fair ? "fair" : "left"}>
            <button type="button" className="po-btn" disabled={locked || done} onClick={() => toBin(fair)}>
              {fair ? ui["poFair"] : ui["poLeft"]}
            </button>
            {baskets.map((b, i) => {
              const choice = placed[i];
              if (choice === undefined || (choice !== "x") !== fair) return null;
              return (
                <button key={i} type="button" className="po-btn" aria-label={`${ui["poTake"]} ${name(i)}`} disabled={locked} onClick={() => takeBack(i)}>
                  🧺 {i + 1} {b.toy}
                  {mode === "number" ? ` ${b.n}` : ""}
                  {fair ? ` → 🦀 ${choice} 🐬 ${choice}` : ""}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(baskets.map((_, i) => placed[i]).join("-"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
