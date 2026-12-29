import { useState, type KeyboardEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { Door } from "../../../fractopia-games/doorPaint.js";
import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { DoorPaintGame as Data } from "./types.js";

const CSS = `
.fg--door-paint .dp-ticket{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center;padding:.5rem 1rem;border:3px dashed var(--c1);border-radius:14px;background:#fff;font-size:1.25rem;font-weight:800}
.fg--door-paint .dp-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center;font-weight:800}
.fg--door-paint .dp-door,.fg--door-paint .dp-num{min-width:52px;min-height:52px;padding:.35rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--door-paint .dp-door[aria-pressed="true"],.fg--door-paint .dp-num[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 5px var(--c1)}
.fg--door-paint .dp-mini{display:block;width:78px;height:54px}
.fg--door-paint .dp-big{width:min(80vw,340px);height:auto;filter:drop-shadow(0 7px 0 rgba(0,0,0,.16))}
.fg--door-paint .dp-tile{fill:#fff6e6;stroke:#c9b59a;stroke-width:.8}
.fg--door-paint [data-on] .dp-tile{fill:var(--c1);stroke:#fff}
.fg--door-paint .dp-cut{fill:none;stroke:#3a2e57;stroke-width:3;stroke-linecap:round;pointer-events:none}
.fg--door-paint g[role=button]{cursor:pointer}
.fg--door-paint g[role=button]:focus-visible .dp-tile{stroke:#3a2e57;stroke-width:2.5;stroke-dasharray:4 3}
.fg--door-paint button:disabled{cursor:default}
`;

const W = 30;
const H = 20;

/** The thick lines: the frame and every edge between tiles of two different parts. */
function cuts(tiles: number[]): string {
  let d = `M0 0H${4 * W}V${4 * H}H0Z`;
  tiles.forEach((part, i) => {
    const [row, col] = [Math.floor(i / 4), i % 4];
    if (col < 3 && tiles[i + 1] !== part) d += `M${(col + 1) * W} ${row * H}v${H}`;
    if (row < 3 && tiles[i + 4] !== part) d += `M${col * W} ${(row + 1) * H}h${W}`;
  });
  return d;
}

/** The tiles of each part, so a child who cannot see the door can still compare the parts. */
const sizes = ({ tiles }: Door): number[] => [0, 1, 2, 3].map((part) => tiles.filter((p) => p === part).length);

const tile = (i: number) => <rect key={i} className="dp-tile" x={(i % 4) * W} y={Math.floor(i / 4) * H} width={W} height={H} />;

/** Paint Three Quarters: pick the door in quarters, tap three parts to paint them, then build the fraction painted. */
export function DoorPaintGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("door-paint", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, k, doors } = scene;
  const [doorId, setDoorId] = useState<Door["id"]>(doors[0]!.id);
  const [painted, setPainted] = useState<Partial<Record<Door["id"], number[]>>>({});
  const [top, setTop] = useState<number | null>(null);
  const [bottom, setBottom] = useState<number | null>(null);

  const door = doors.find((d) => d.id === doorId) ?? doors[0]!;
  const on = painted[door.id] ?? [];
  const parts = sizes(door);

  const toggle = (part: number): void => {
    if (locked) return;
    const had = on.includes(part);
    setPainted({ ...painted, [door.id]: had ? on.filter((x) => x !== part) : [...on, part] });
    announce(`${ui["dpPart"]} ${part + 1}: ${ui[had ? "dpOff" : "dpOn"]}`);
  };
  const keys = (part: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    toggle(part);
  };

  // With one door (tier 1) each row says what its number counts; later the child knows.
  const first = doors.length === 1;
  const rows = [
    { name: ui[first ? "dpTopHelp" : "dpTop"], value: top, set: setTop },
    { name: ui[first ? "dpBottomHelp" : "dpBottom"], value: bottom, set: setBottom },
  ];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="door-paint">
      <div className="dp-ticket">
        <span>{ui["dpPaint"]}</span>
        <span>{ui[`dpW${k}`]}</span>
      </div>
      {doors.length > 1 && (
        <div className="dp-row" role="group" aria-label={ui["dpDoors"]}>
          {doors.map((d, i) => (
            <button
              key={d.id}
              type="button"
              className="dp-door"
              aria-label={`${ui["dpDoor"]} ${i + 1}, ${ui["dpTiles"]}: ${sizes(d).join(", ")}`}
              aria-pressed={d.id === door.id}
              disabled={locked}
              onClick={() => setDoorId(d.id)}
            >
              <svg className="dp-mini" viewBox="-2 -2 124 84" aria-hidden="true">
                {d.tiles.map((_, at) => tile(at))}
                <path className="dp-cut" d={cuts(d.tiles)} />
              </svg>
            </button>
          ))}
        </div>
      )}
      <svg className="dp-big" viewBox="-2 -2 124 84" role="group" aria-label={ui["dpBig"]}>
        {[0, 1, 2, 3].map((part) => {
          const has = on.includes(part);
          return (
            <g
              key={`${door.id}-${part}`}
              role="button"
              tabIndex={locked ? -1 : 0}
              aria-label={`${ui["dpPart"]} ${part + 1}, ${ui["dpTiles"]}: ${parts[part]}, ${ui[has ? "dpOn" : "dpOff"]}`}
              aria-pressed={has}
              aria-disabled={locked}
              data-on={has ? true : undefined}
              onClick={() => toggle(part)}
              onKeyDown={keys(part)}
            >
              {door.tiles.map((p, at) => (p === part ? tile(at) : null))}
            </g>
          );
        })}
        <path className="dp-cut" d={cuts(door.tiles)} />
      </svg>
      <Frac n={top ?? "?"} d={bottom ?? "?"} />
      {rows.map((row, i) => (
        <div key={i} className="dp-row" role="group" aria-label={row.name}>
          <span>{row.name}</span>
          {[1, 2, 3, 4].map((n) => (
            <button key={n} type="button" className="dp-num" aria-label={`${row.name}: ${n}`} aria-pressed={row.value === n} disabled={locked} onClick={() => row.set(n)}>
              {n}
            </button>
          ))}
        </div>
      ))}
      <button type="button" className="fg-go" disabled={locked || top === null || bottom === null} onClick={() => send(`${door.id}:${on.length}:${top}/${bottom}`)}>
        {ui["dpDone"]}
      </button>
      {region}
    </GameShell>
  );
}
