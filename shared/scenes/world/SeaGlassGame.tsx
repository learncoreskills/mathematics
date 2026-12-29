import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { code, decode, type Quarter } from "../../world-games/jigfill.js";
import { glassCells, joinPair, judgeGlass, type GlassPiece } from "../../world-games/seaglass.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SeaGlassGame as SeaGlassData } from "./types.js";

const COLOURS = ["#4dd0c4", "#81c784", "#64b5f6", "#ffb74d", "#ba9be8"];
/** Pixels for one grid square: the glowing shape and the tray share it, so sizes compare truly. */
const UNIT = 40;

const CSS = `
.fg--w-seaglass .sg-beach{width:min(94vw,390px);margin:0 auto;padding:10px;display:flex;flex-direction:column;align-items:center;gap:10px;border-radius:22px;background:linear-gradient(#f6dfa4,#eecb7c);color:#17212b;box-sizing:border-box}
.fg--w-seaglass .sg-target{display:flex;align-items:center;justify-content:center;width:200px;height:200px;border-radius:18px;background:#fbeec4}
.fg--w-seaglass .sg-target svg{overflow:visible;filter:drop-shadow(0 0 6px #fff) drop-shadow(0 0 10px #ffb300)}
.fg--w-seaglass .sg-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px;border:4px solid #8a5a2b;border-radius:16px;background:#e7c08a}
.fg--w-seaglass .sg-piece{display:flex;align-items:center;justify-content:center;width:96px;height:96px;padding:0;border:3px solid #17212b;border-radius:14px;background:#fff;cursor:pointer;touch-action:manipulation}
.fg--w-seaglass .sg-piece[aria-pressed="true"]{background:#fff3b0;box-shadow:0 0 0 4px #17212b;transform:translateY(-4px)}
.fg--w-seaglass .sg-piece svg{pointer-events:none;overflow:visible}
`;

/** The three corners of a quarter triangle. */
function corners([x, y, q]: Quarter): [number, number][] {
  const ring: [number, number][] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  return [ring[q]!, ring[(q + 1) % 4]!, [x + 0.5, y + 0.5]];
}

/** A shape made of quarters, with a line round its outside only, so no inner joins show. */
function Blob({ cells, fill }: { cells: Quarter[]; fill: string }) {
  const edges = new Map<string, [number, number][]>();
  for (const c of cells) {
    const p = corners(c);
    for (let i = 0; i < 3; i++) {
      const ends = [p[i]!, p[(i + 1) % 3]!];
      const key = ends.map(String).sort().join("|");
      if (edges.has(key)) edges.delete(key);
      else edges.set(key, ends);
    }
  }
  return (
    <g>
      {cells.map((c) => (
        <polygon key={code(c)} points={corners(c).join(" ")} fill={fill} stroke={fill} strokeWidth={0.02} />
      ))}
      {[...edges.entries()].map(([key, [a, b]]) => (
        <line key={key} x1={a![0]} y1={a![1]} x2={b![0]} y2={b![1]} stroke="#17212b" strokeWidth={0.06} strokeLinecap="round" />
      ))}
    </g>
  );
}

function Pic({ cells, children }: { cells: Quarter[]; children: ReactNode }) {
  const w = Math.max(...cells.map((c) => c[0])) + 1;
  const h = Math.max(...cells.map((c) => c[1])) + 1;
  return (
    <svg width={w * UNIT} height={h * UNIT} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {children}
    </svg>
  );
}

export function SeaGlassGame({ scene, outcome, onAnswer }: SceneRendererProps<SeaGlassData>) {
  useGameStyles("w-seaglass", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { target, pieces, canTurn, words, skin, ui } = scene;
  const [held, setHeld] = useState<number[]>([]);
  const [joined, setJoined] = useState<[number, number]>();
  const spots = target.map(decode);

  const name = (p: GlassPiece, i: number): string =>
    `${words.piece} ${i + 1}: ${words[p.kind]}${p.kind !== "square" && p.turn > 0 ? `, ${words.turned} ${p.turn}` : ""}`;

  // A third pick lets go of the oldest one, so there are never more than two.
  const toggle = (i: number): void => {
    const next = held.includes(i) ? held.filter((k) => k !== i) : [...held, i].slice(-2);
    setHeld(next);
    announce(next.map((k) => name(pieces[k]!, k)).join(" + "));
  };

  const go = (): void => {
    const [i, j] = held as [number, number];
    const verdict = judgeGlass(target, pieces[i]!, pieces[j]!, canTurn);
    if (verdict === "fits") setJoined([i, j]);
    send(verdict);
  };

  const laid = joined ? joinPair(target, pieces[joined[0]]!, pieces[joined[1]]!, canTurn) : undefined;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-seaglass">
      <div className="sg-beach">
        <div className="sg-target" role="img" aria-label={words.target}>
          <Pic cells={spots}>
            <Blob cells={spots} fill="#fffde7" />
            {joined && laid
              ? laid.map((s, k) => {
                  const p = pieces[joined[k]!]!;
                  const cells = glassCells(p.kind, s.turn).map(([x, y, q]) => [x + s.x, y + s.y, q] as const);
                  return <Blob key={p.id} cells={cells} fill={COLOURS[p.colour]!} />;
                })
              : null}
          </Pic>
        </div>
        <div className="sg-tray" role="group" aria-label={words.tray}>
          {pieces.map((p, i) => {
            const cells = glassCells(p.kind, p.turn);
            return (
              <button key={p.id} type="button" className="sg-piece" aria-label={name(p, i)} aria-pressed={held.includes(i)} disabled={locked} onClick={() => toggle(i)}>
                <Pic cells={cells}>
                  <Blob cells={cells} fill={COLOURS[p.colour]!} />
                </Pic>
              </button>
            );
          })}
        </div>
        <button type="button" className="fg-go" disabled={locked || held.length < 2} onClick={go}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
