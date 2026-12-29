import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce } from "@learncoreskills/activity-ui";
import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRoads, type RoadBin, type RoadPiece } from "../../world-games/roadsort.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RoadSortGame as RoadSortData } from "./types.js";

const CSS = `
.fg--w-roadsort .rd-bench{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;min-height:110px;width:min(96vw,640px);padding:.5rem;border:3px dashed var(--c1);border-radius:16px;background:#fff;color:var(--ink)}
.fg--w-roadsort .rd-piece{width:96px;height:96px;padding:2px;border:3px solid var(--c1);border-radius:14px;background:#eef8ef;cursor:grab;touch-action:none}
.fg--w-roadsort .rd-piece[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 4px var(--c2)}
.fg--w-roadsort .rd-piece svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-roadsort .rd-crates{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.6rem;width:min(96vw,680px)}
.fg--w-roadsort .rd-crate{flex:1 1 180px;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.4rem;border:4px solid #8a5a2b;border-radius:16px;background:#fbe9c8;color:var(--ink)}
.fg--w-roadsort .rd-drop{width:100%;min-height:56px;border:3px solid #8a5a2b;border-radius:12px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-roadsort .rd-inside{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;min-height:70px}
.fg--w-roadsort .rd-inside .rd-piece{width:68px;height:68px;cursor:pointer}
`;

function Line({ piece }: { piece: RoadPiece }) {
  const road = piece.stuff === "road";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`rotate(${piece.turn} 50 50)`} fill="none">
        <path d={piece.path} stroke={road ? "#4a4f57" : "#a8672a"} strokeWidth={road ? 13 : 9} strokeLinecap="round" />
        <path d={piece.path} stroke={road ? "#ffffff" : "#f0c27a"} strokeWidth={road ? 2 : 3} strokeDasharray={road ? "7 6" : "4 5"} />
      </g>
    </svg>
  );
}

/** Cove Road Depot: put every drawn road and rope into the straight crate, the curved crate (or the "both" crate). */
export function RoadSortGame({ scene, outcome, onAnswer }: SceneRendererProps<RoadSortData>) {
  useGameStyles("w-roadsort", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Partial<Record<string, RoadBin>>>({});
  const [held, setHeld] = useState<string>();
  const dragged = useRef<string | undefined>(undefined);
  const { pieces, bins, words, skin, ui } = scene;
  const nameOf = (p: RoadPiece) => `${p.stuff === "road" ? words.road : words.rope} ${pieces.indexOf(p) + 1}`;
  const bench = pieces.filter((p) => placed[p.id] === undefined);

  const put = (id: string, bin: RoadBin) => {
    const p = pieces.find((x) => x.id === id);
    if (locked || p === undefined) return;
    setPlaced({ ...placed, [id]: bin });
    setHeld(undefined);
    announce(`${nameOf(p)}: ${words[bin]}`);
  };
  const takeBack = (p: RoadPiece) => {
    setPlaced({ ...placed, [p.id]: undefined });
    announce(`${nameOf(p)}: ${words.bench}`);
  };
  // Dragging: whatever crate lies under the finger or mouse when it lifts receives the piece.
  const drop = (e: PointerEvent) => {
    const id = dragged.current;
    dragged.current = undefined;
    if (id === undefined || typeof document.elementFromPoint !== "function") return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-bin]")?.getAttribute("data-bin");
    const bin = bins.find((b) => b === under);
    if (bin !== undefined) put(id, bin);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-roadsort">
      <div onPointerDownCapture={() => (dragged.current = undefined)} onPointerUp={drop} onPointerCancel={() => (dragged.current = undefined)} style={{ display: "contents" }}>
        <div className="rd-bench" role="group" aria-label={words.bench}>
          {bench.length === 0 ? <p>{words.empty}</p> : null}
          {bench.map((p) => (
            <button
              key={p.id}
              type="button"
              className="rd-piece"
              aria-label={nameOf(p)}
              aria-pressed={held === p.id}
              disabled={locked}
              onPointerDown={() => (dragged.current = p.id)}
              onClick={() => setHeld(held === p.id ? undefined : p.id)}
            >
              <Line piece={p} />
            </button>
          ))}
        </div>
        <div className="rd-crates">
          {bins.map((bin) => (
            <div key={bin} className="rd-crate" data-bin={bin}>
              <button type="button" className="rd-drop" aria-label={words[bin]} disabled={locked} onClick={() => held !== undefined && put(held, bin)}>
                {words[bin]}
              </button>
              <div className="rd-inside">
                {pieces
                  .filter((p) => placed[p.id] === bin)
                  .map((p) => (
                    <button key={p.id} type="button" className="rd-piece" aria-label={`${words.back} ${nameOf(p)}`} disabled={locked} onClick={() => takeBack(p)}>
                      <Line piece={p} />
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || bench.length > 0} onClick={() => send(judgeRoads(pieces, placed))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
