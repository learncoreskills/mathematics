import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { BuildPartGame as Data } from "./types.js";

const CSS = `
.fg--build-part .bp-order{display:flex;gap:.5rem;align-items:center;margin:0;padding:.3rem 1rem;border:3px dashed var(--c1);border-radius:14px;background:var(--c2);font-size:1.3rem;font-weight:800}
.fg--build-part .bp-say{margin:0;font-weight:800;text-align:center}
.fg--build-part .bp-work{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-items:flex-end;width:100%}
.fg--build-part .bp-pile{display:grid;gap:4px;padding:.5rem;border:4px solid #c99a4b;border-radius:22px;background:#fbe9c0}
.fg--build-part .bp-loose{width:48px;height:48px;padding:6px;border:0;background:transparent;cursor:pointer}
.fg--build-part .bp-loose:disabled{cursor:default}
.fg--build-part .bp-cube{display:block;width:100%;height:100%;box-sizing:border-box;border:2px solid #8a7560;border-radius:5px;background:#fffdf7;box-shadow:inset -5px -5px 0 #e9dfd0}
.fg--build-part .bp-stand{display:flex;flex-direction:column;align-items:center;gap:.2rem;font-weight:800}
.fg--build-part .bp-tower{display:flex;flex-wrap:wrap-reverse;align-content:flex-start;width:56px;min-height:290px;border-bottom:8px solid var(--c1)}
.fg--build-part .bp-tower .bp-cube{width:28px;height:24px}
.fg--build-part .bp-plates{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--build-part .bp-plate{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800}
.fg--build-part .bp-dish{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-end;gap:2px;width:96px;min-height:72px;padding:.4rem;border:3px solid var(--ink);border-radius:18px 18px 40px 40px;background:#fff;color:var(--ink);font:inherit;cursor:pointer}
.fg--build-part .bp-dish .bp-cube{width:18px;height:18px}
.fg--build-part .bp-btn{min-width:48px;min-height:48px;padding:.3rem .8rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--build-part .bp-btn:disabled,.fg--build-part .bp-dish:disabled{opacity:.45;cursor:default}
.fg--build-part .bp-row{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center;align-items:center}
`;

const PILE = 0;
const TOWER = -1;

/** Build the Part: stack exactly the ordered fraction of a pile of sugar cubes. */
export function BuildPartGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("build-part", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, help, total, n, d, spots, columns } = scene;
  /** Where each cube is after every move (pile, tower or plate 1..d); the last one is now. */
  const [moves, setMoves] = useState<number[][]>(() => [Array.from({ length: total }, () => PILE)]);
  const where = moves[moves.length - 1]!;
  const count = (place: number): number => where.filter((p) => p === place).length;
  const built = count(TOWER);

  const move = (next: number[], place: number): void => {
    if (locked) return;
    setMoves([...moves, next]);
    const name = place === TOWER ? ui["bpTower"] : `${ui["bpPlate"]} ${place}`;
    announce(`${name}: ${next.filter((p) => p === place).length}`);
  };
  const stack = (i: number): void => move(where.map((p, k) => (k === i ? TOWER : p)), TOWER);
  const serve = (plate: number): void => {
    const i = where.indexOf(PILE);
    if (i >= 0) move(where.map((p, k) => (k === i ? plate : p)), plate);
  };
  const pour = (plate: number): void => move(where.map((p) => (p === plate ? TOWER : p)), TOWER);
  const undo = (): void => {
    if (locked || moves.length < 2) return;
    setMoves(moves.slice(0, -1));
    announce(`${ui["bpUndo"]}`);
  };
  const cubes = (amount: number) => Array.from({ length: amount }, (_, i) => <span key={i} className="bp-cube" aria-hidden="true" />);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="build-part">
      <p className="bp-order">
        <span aria-hidden="true">🧾</span>
        <Frac n={n} d={d} />
        <span>
          {ui["bpOf"]} {total}
        </span>
      </p>
      <p className="bp-say">{ui[`bpHow_${help}`]}</p>
      <div className="bp-work">
        <div className="bp-pile" style={{ gridTemplateColumns: `repeat(${columns},48px)`, columnGap: help === "columns" ? 18 : 4 }}>
          {spots.map((spot, i) => (
            <span key={spot} style={{ gridColumn: (spot % columns) + 1, gridRow: Math.floor(spot / columns) + 1, width: 48, height: 48 }}>
              {where[i] === PILE && (
                <button type="button" className="bp-loose" aria-label={`${ui["bpCube"]} ${i + 1}`} disabled={locked} onClick={() => stack(i)}>
                  <span className="bp-cube" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
        </div>
        <div className="bp-stand">
          <div className="bp-tower">{cubes(built)}</div>
          <span>
            {ui["bpTower"]}: {built}
          </span>
        </div>
      </div>
      {help === "plates" && (
        <div className="bp-plates">
          {Array.from({ length: d }, (_, k) => k + 1).map((plate) => (
            <div key={plate} className="bp-plate">
              <button type="button" className="bp-dish" aria-label={`${ui["bpServe"]} ${plate}`} disabled={locked || count(PILE) === 0} onClick={() => serve(plate)}>
                {cubes(count(plate))}
              </button>
              <span>{count(plate)}</span>
              <button type="button" className="bp-btn" aria-label={`${ui["bpPour"]} ${plate}`} disabled={locked || count(plate) === 0} onClick={() => pour(plate)}>
                ⤴
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="bp-row">
        <button type="button" className="bp-btn" disabled={locked || moves.length < 2} onClick={undo}>
          ↩ {ui["bpUndo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || built === 0} onClick={() => send(String(built))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
