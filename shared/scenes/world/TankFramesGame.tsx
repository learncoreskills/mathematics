import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeTank } from "../../world-games/tankframes.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TankFramesGame as TankFramesData } from "./types.js";

const CSS = `
.fg--w-tankframes .tk-tanks{display:flex;gap:1.2rem;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.fg--w-tankframes .tk-tank{display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:900}
.fg--w-tankframes .tk-grid{display:grid;grid-template-columns:repeat(5,52px);gap:4px}
.fg--w-tankframes .tk-place{width:52px;height:52px;display:grid;place-items:center;border:2px solid var(--ink);border-radius:8px;background:#fff;font-size:1.9rem;padding:0;line-height:1}
.fg--w-tankframes button.tk-place{cursor:pointer}
.fg--w-tankframes button.tk-place:disabled{cursor:default}
.fg--w-tankframes .tk-moved{background:var(--c2)}
.fg--w-tankframes button.tk-place[aria-pressed="true"]{background:var(--c2);border-width:5px}
.fg--w-tankframes .tk-closed{width:276px;height:108px;display:grid;place-items:center;border-radius:14px;border:3px solid var(--ink);background:color-mix(in srgb,var(--c1) 30%,white);font-size:2.6rem}
.fg--w-tankframes .tk-sum{display:flex;gap:.45rem;flex-wrap:wrap;justify-content:center;align-items:center;font-size:1.8rem;font-weight:900;margin:0}
.fg--w-tankframes .tk-slot{min-width:48px;height:48px;display:grid;place-items:center;border:3px dashed var(--c1);border-radius:10px;background:#fff;color:var(--ink)}
.fg--w-tankframes .tk-pad{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800}
.fg--w-tankframes .tk-keys{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;max-width:560px}
.fg--w-tankframes .tk-key{min-width:48px;height:48px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-tankframes .tk-key[aria-pressed="true"]{background:var(--c2)}
.fg--w-tankframes .tk-key:disabled{opacity:.5;cursor:default}
.fg--w-tankframes .tk-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-tankframes .tk-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const CAN = "🛢️";
const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

interface Work {
  /** Which cans of tank B were moved or marked. */
  sent: number[];
  pump?: number;
  rest?: number;
  total?: number;
}

/** Tank Ten Frames: fill tank A up to ten with cans from tank B, then finish the sum. */
export function TankFramesGame({ scene, outcome, onAnswer }: SceneRendererProps<TankFramesData>) {
  useGameStyles("w-tankframes", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, mode, holes, words, skin, ui } = scene;
  const [history, setHistory] = useState<Work[]>([{ sent: [] }]);
  const work = history[history.length - 1]!;
  const { sent, pump, rest, total } = work;
  const count = mode === "pump" ? pump : sent.length;
  const ready = !!count && rest !== undefined && total !== undefined;

  const change = (next: Partial<Work>, say: string): void => {
    setHistory([...history, { ...work, ...next }]);
    announce(say);
  };
  // A tank has ten places: once tank A is full, no more cans can move into it.
  const toggle = (i: number): void => {
    if (sent.includes(i)) change({ sent: sent.filter((x) => x !== i) }, `${words.back} ${i + 1}`);
    else if (mode === "mark" || sent.length < holes.length) change({ sent: [...sent, i] }, `${words.cell} ${i + 1}`);
  };

  const pad = (label: string, from: number, to: number, value: number | undefined, pick: (n: number) => Partial<Work>) => (
    <div className="tk-pad" role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <div className="tk-keys">
        {range(from, to).map((n) => (
          <button
            key={n}
            type="button"
            className="tk-key"
            aria-label={`${label} ${n}`}
            aria-pressed={value === n}
            disabled={locked}
            onClick={() => change(pick(n), `${label} ${n}`)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  const tankA = range(0, 9).map((i) => {
    const hole = holes.indexOf(i);
    const can = mode === "move" && hole >= 0 ? sent[hole] : undefined;
    if (can !== undefined) {
      return (
        <button key={i} type="button" className="tk-place tk-moved" aria-label={`${words.back} ${can + 1}`} disabled={locked} onClick={() => toggle(can)}>
          {CAN}
        </button>
      );
    }
    return (
      <span key={i} className="tk-place" aria-hidden="true">
        {hole < 0 ? CAN : ""}
      </span>
    );
  });

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tankframes">
      <div className="tk-tanks">
        <div className="tk-tank" role="group" aria-label={`${words.tankA}: ${a} ${words.cans}`}>
          <span aria-hidden="true">{words.tankA}</span>
          <div className="tk-grid">{tankA}</div>
        </div>
        <div className="tk-tank" role="group" aria-label={`${words.tankB}: ${b} ${words.cans}`}>
          <span aria-hidden="true">{words.tankB}</span>
          {mode === "pump" ? (
            <div className="tk-closed" role="img" aria-label={`${words.closed}: ${b}`}>
              🔒 {b}
            </div>
          ) : (
            <div className="tk-grid">
              {range(0, 9).map((i) =>
                i < b && !(mode === "move" && sent.includes(i)) ? (
                  <button
                    key={i}
                    type="button"
                    className="tk-place"
                    aria-label={`${words.cell} ${i + 1}`}
                    aria-pressed={mode === "mark" ? sent.includes(i) : undefined}
                    disabled={locked}
                    onClick={() => toggle(i)}
                  >
                    {CAN}
                  </button>
                ) : (
                  <span key={i} className="tk-place" aria-hidden="true" />
                ),
              )}
            </div>
          )}
        </div>
      </div>
      <p className="tk-sum">
        <span>
          {a} + {b} = 10 +
        </span>
        <span className="tk-slot">{rest ?? "?"}</span>
        <span>=</span>
        <span className="tk-slot">{total ?? "?"}</span>
      </p>
      {outcome === "correct" ? (
        <p className="tk-sum">
          {a} + {b} = {a} + {holes.length} + {b - holes.length} = {a + b}
        </p>
      ) : null}
      {mode === "pump" ? pad(words.pump, 1, 9, pump, (n) => ({ pump: n })) : null}
      {pad(words.stay, 1, 9, rest, (n) => ({ rest: n }))}
      {pad(words.all, 10, 19, total, (n) => ({ total: n }))}
      <div className="tk-actions">
        <button type="button" className="tk-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(judgeTank([a, b], count!, rest!, total!))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
