import { useState, type KeyboardEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { pieceSize, type SignPiece } from "../../../fractopia-games/signWrite.js";
import type { PlateId, SlicePlate } from "../../../fractopia-games/sliceFix.js";
import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { SliceFixGame as Data } from "./types.js";

const CSS = `
.fg--slice-fix .sf-ticket{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center;padding:.5rem 1rem;border:3px dashed var(--c1);border-radius:14px;background:#fff;font-size:1.25rem;font-weight:800}
.fg--slice-fix .sf-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--slice-fix .sf-plate,.fg--slice-fix .sf-name{min-width:64px;min-height:56px;padding:.35rem .6rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--slice-fix .sf-plate[aria-pressed="true"],.fg--slice-fix .sf-name[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 5px var(--c1)}
.fg--slice-fix .sf-mini{display:block;width:56px;height:56px}
.fg--slice-fix .sf-pie{width:min(68vw,270px);height:auto;filter:drop-shadow(0 7px 0 rgba(0,0,0,.16))}
.fg--slice-fix .sf-space{fill:#f4f1ea;stroke:#3a2e57;stroke-width:1.5;stroke-linejoin:round}
.fg--slice-fix .sf-space[data-on]{fill:#ffc94d;stroke:#b8621f;stroke-width:2.5}
.fg--slice-fix .sf-top{fill:#d9432f;stroke:#fff;stroke-width:1;pointer-events:none;animation:fg-pop .3s ease backwards}
.fg--slice-fix g[role=button]{cursor:pointer}
.fg--slice-fix g[role=button]:focus-visible .sf-space{stroke:var(--c1);stroke-width:5}
.fg--slice-fix button:disabled{cursor:default}
`;

/** A point on the circle, `turn` of the way round from the top. */
const at = (turn: number, r: number): [number, number] => [50 + r * Math.sin(turn * 2 * Math.PI), 50 - r * Math.cos(turn * 2 * Math.PI)];

const xy = (p: [number, number]): string => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

const path = ({ pts, arc }: SignPiece): string => {
  if (arc !== undefined) return `M50 50 L${xy(at(arc[0], 46))} A46 46 0 ${arc[1] - arc[0] > 0.5 ? 1 : 0} 1 ${xy(at(arc[1], 46))} Z`;
  return `M${(pts ?? []).map(xy).join(" L")} Z`;
};

/** Where the topping sits: inside the slice. */
const middle = ({ pts, arc }: SignPiece): [number, number] => {
  if (arc !== undefined) return at((arc[0] + arc[1]) / 2, 28);
  const p = pts ?? [];
  return [p.reduce((s, [x]) => s + x, 0) / p.length, p.reduce((s, [, y]) => s + y, 0) / p.length];
};

/** Sizes in twelfths of the plate, so a child who cannot see the picture can still compare the parts. */
const sizes = ({ pieces }: SlicePlate): number[] => {
  const all = pieces.map(pieceSize);
  const whole = all.reduce((a, b) => a + b, 0);
  return all.map((s) => Math.round((12 * s) / whole));
};

/** Slice It Right: tap the plate's spaces to add or take off slices until the pizza matches the order, then serve. */
export function SliceFixGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("slice-fix", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, ticket, k, plates, start, naming } = scene;
  const [plateId, setPlateId] = useState<PlateId>(start.plate);
  const [filled, setFilled] = useState<Partial<Record<PlateId, number[]>>>({ [start.plate]: start.on });
  const [name, setName] = useState<number | null>(null);

  const plate = plates.find((p) => p.id === plateId) ?? plates[0]!;
  const on = filled[plate.id] ?? [];
  const parts = sizes(plate);

  const toggle = (i: number): void => {
    if (locked) return;
    const had = on.includes(i);
    setFilled({ ...filled, [plate.id]: had ? on.filter((x) => x !== i) : [...on, i] });
    announce(`${ui["sfSpace"]} ${i + 1}: ${ui[had ? "sfOff" : "sfOn"]}`);
  };
  const keys = (i: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    toggle(i);
  };
  const serve = (): void => send(naming ? `${plate.id}:${on.length}:${name}` : `${plate.id}:${on.length}`);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="slice-fix">
      <div className="sf-ticket">
        <span>{ui[ticket === "leave" ? "sfLeave" : "order"]}</span>
        {ticket === "digits" && <Frac n={k} d={4} />}
        <span>{ui[`sfW${k}`]}</span>
      </div>
      {plates.length > 1 && (
        <div className="sf-row" role="group" aria-label={ui["sfPlates"]}>
          {plates.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className="sf-plate"
              aria-label={`${ui["sfPlate"]} ${i + 1}: ${sizes(p).join(", ")}`}
              aria-pressed={p.id === plate.id}
              disabled={locked}
              onClick={() => setPlateId(p.id)}
            >
              <svg className="sf-mini" viewBox="0 0 100 100" aria-hidden="true">
                {p.pieces.map((piece, j) => (
                  <path key={j} className="sf-space" d={path(piece)} />
                ))}
              </svg>
            </button>
          ))}
        </div>
      )}
      <svg className="sf-pie" viewBox="0 0 100 100" role="group" aria-label={ui["sfPizza"]}>
        {plate.pieces.map((piece, i) => {
          const has = on.includes(i);
          const [x, y] = middle(piece);
          return (
            <g
              key={`${plate.id}-${i}`}
              role="button"
              tabIndex={locked ? -1 : 0}
              aria-label={`${ui["sfSpace"]} ${i + 1}, ${ui["sfSize"]} ${parts[i]}: ${ui[has ? "sfOn" : "sfOff"]}`}
              aria-pressed={has}
              aria-disabled={locked}
              onClick={() => toggle(i)}
              onKeyDown={keys(i)}
            >
              <path className="sf-space" data-on={has ? true : undefined} d={path(piece)} />
              {has && <circle className="sf-top" cx={x} cy={y} r={5} />}
            </g>
          );
        })}
      </svg>
      {naming && (
        <div className="sf-row" role="group" aria-label={ui["sfName"]}>
          <span>{ui["sfName"]}</span>
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" className="sf-name" aria-pressed={name === n} disabled={locked} onClick={() => setName(n)}>
              {ui[`sfW${n}`]}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="fg-go" disabled={locked || (naming && name === null)} onClick={serve}>
        {ui["sfServe"]}
      </button>
      {region}
    </GameShell>
  );
}
