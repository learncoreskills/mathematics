import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRally } from "../../world-games/tenrally.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TenRallyGame as TenRallyData } from "./types.js";

const CSS = `
.fg--w-tenrally .tr-hand{display:flex;gap:1.2rem;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.fg--w-tenrally .tr-held{display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:84px;padding:.5rem .7rem;border:4px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-size:2rem;font-weight:900}
.fg--w-tenrally button.tr-held{cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-tenrally button.tr-held[aria-pressed="true"]{background:var(--c2)}
.fg--w-tenrally .tr-grid{display:grid;grid-template-columns:repeat(5,18px);gap:3px}
.fg--w-tenrally .tr-cell{width:18px;height:18px;border:2px solid var(--ink);border-radius:4px;display:grid;place-items:center}
.fg--w-tenrally .tr-loose{border-color:transparent}
.fg--w-tenrally .tr-dot{width:10px;height:10px;border-radius:50%;background:var(--c1)}
.fg--w-tenrally .tr-route{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.45rem;align-items:center}
.fg--w-tenrally .tr-leg{display:flex;align-items:center;gap:.45rem;font-size:1.5rem;font-weight:900;padding:.3rem .8rem;border-radius:999px;background:color-mix(in srgb,var(--c1) 12%,white)}
.fg--w-tenrally .tr-slot{min-width:44px;height:44px;display:grid;place-items:center;border:3px dashed var(--c1);border-radius:10px;background:#fff}
.fg--w-tenrally .tr-fan{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;max-width:420px}
.fg--w-tenrally .tr-pick{width:52px;height:66px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-tenrally .tr-pick:disabled,.fg--w-tenrally button.tr-held:disabled{opacity:.5;cursor:default}
.fg--w-tenrally .tr-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-tenrally .tr-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-tenrally .tr-car{font-size:2rem;display:inline-block;transform:scaleX(-1)}
.fg--w-tenrally.fg--correct .tr-car{animation:fg-pop .6s ease 2}
`;

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** `count` dots, either in the ten frame's boxes or loose in rows of five. */
function Dots({ count, frame, label }: { count: number; frame: boolean; label: string }) {
  return (
    <span className="tr-grid" role="img" aria-label={`${count} ${label}`}>
      {range(0, (frame ? 10 : count) - 1).map((i) => (
        <span key={i} className={frame ? "tr-cell" : "tr-cell tr-loose"}>
          {i < count ? <span className="tr-dot" /> : null}
        </span>
      ))}
    </span>
  );
}

/** Ten Card Rally: fill the start card up to 10, add what is left of the other card, drive to the finish. */
export function TenRallyGame({ scene, outcome, onAnswer }: SceneRendererProps<TenRallyData>) {
  useGameStyles("w-tenrally", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, choose, frames, words, skin, ui } = scene;
  const [start, setStart] = useState<number | undefined>(choose ? undefined : cards[0]);
  // The cards played so far: the part that fills the ten, the part left over, the finish number.
  const [played, setPlayed] = useState<number[]>([]);
  const [partner, rest, total] = played;
  const other = start === undefined ? undefined : start === cards[0] ? cards[1] : cards[0];
  const full = played.length === 3;
  const show = (n: number | undefined): string => (n === undefined ? "?" : String(n));

  const legs: (string | number | undefined)[][] = [
    [start, "+", partner, "=", 10],
    [other, "=", partner, "+", rest],
    [10, "+", rest, "=", total],
  ];

  const play = (n: number): void => {
    setPlayed([...played, n]);
    announce(String(n));
  };
  const undo = (): void => {
    if (played.length > 0) setPlayed(played.slice(0, -1));
    else setStart(undefined);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tenrally">
      <div className="tr-hand" role="group" aria-label={words.hand}>
        {cards.map((n, i) => {
          const face = (
            <>
              <span>{n}</span>
              {frames ? <Dots count={n} frame={i === 0} label={words.dots} /> : null}
            </>
          );
          return choose ? (
            <button
              key={i}
              type="button"
              className="tr-held"
              aria-label={`${words.start} ${n}`}
              aria-pressed={start === n}
              disabled={locked || played.length > 0}
              onClick={() => setStart(n)}
            >
              {face}
            </button>
          ) : (
            <div key={i} className="tr-held">
              {face}
            </div>
          );
        })}
      </div>
      <ol className="tr-route" aria-label={words.route}>
        {legs.map((leg, row) => (
          <li key={row} className="tr-leg" aria-label={leg.map((x) => (x === undefined ? words.empty : x)).join(" ")}>
            {row === 0 ? (
              <span className="tr-car" aria-hidden="true">
                🏎️
              </span>
            ) : null}
            {leg.map((x, i) =>
              i % 2 === 1 ? (
                <span key={i} aria-hidden="true">
                  {x}
                </span>
              ) : (
                <span key={i} className={typeof x === "number" && x === 10 && (row === 2 ? i === 0 : i === 4) ? undefined : "tr-slot"} aria-hidden="true">
                  {show(x as number | undefined)}
                </span>
              ),
            )}
            {row === 2 ? <span aria-hidden="true">🏁</span> : null}
          </li>
        ))}
      </ol>
      <div className="tr-fan" role="group" aria-label={words.fan}>
        {(played.length >= 2 ? range(11, 19) : range(1, 9)).map((n) => (
          <button
            key={n}
            type="button"
            className="tr-pick"
            aria-label={`${played.length >= 2 ? words.flag : words.card} ${n}`}
            disabled={locked || full || start === undefined}
            onClick={() => play(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="tr-actions">
        <button type="button" className="tr-undo" disabled={locked || (played.length === 0 && (!choose || start === undefined))} onClick={undo}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || !full}
          onClick={() => send(judgeRally(cards, start!, partner!, rest!, total!))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
