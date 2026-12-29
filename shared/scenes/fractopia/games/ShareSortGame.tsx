import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { ShareSortGame as Data } from "./types.js";

const CSS = `
.fg--share-sort .ss-tray{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:100%;min-height:112px;padding:.5rem 0}
.fg--share-sort .ss-cake{width:104px;height:104px;padding:4px;border:4px solid transparent;border-radius:16px;background:#fff;cursor:grab;touch-action:none;position:relative}
.fg--share-sort .ss-cake[aria-pressed="true"]{border-color:var(--c1);background:var(--c2);transform:scale(1.06)}
.fg--share-sort .ss-cake.ss-drag{z-index:5;cursor:grabbing}
.fg--share-sort svg{width:100%;height:100%;display:block;pointer-events:none}
.fg--share-sort .ss-part{fill:#f3cf92;stroke:#5a3512;stroke-width:3;stroke-linejoin:round}
.fg--share-sort .ss-grid{fill:none;stroke:#5a3512;stroke-width:1;opacity:.35}
.fg--share-sort .ss-empty{margin:auto;font-weight:800}
.fg--share-sort .ss-bins{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:.5rem;width:100%}
.fg--share-sort .ss-bin{display:flex;flex-direction:column;gap:.35rem;padding:.35rem;min-width:0;border:4px solid #a86b32;border-radius:12px 12px 24px 24px;background:#f6dfb8}
.fg--share-sort .ss-put{min-height:56px;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:1.1rem;font-weight:900;cursor:pointer}
.fg--share-sort .ss-put:disabled{opacity:.6;cursor:default}
.fg--share-sort .ss-in{display:flex;flex-wrap:wrap;gap:.25rem;justify-content:center;min-height:56px}
.fg--share-sort .ss-kept{width:52px;height:52px;padding:2px;border:2px solid #7b4a2d;border-radius:10px;background:#fff;cursor:pointer}
.fg--share-sort.fg--wrong .ss-bins{animation:fg-shake .4s ease 3}
`;

function Cake({ pieces, grid }: { pieces: Data["cakes"][number]; grid: boolean }) {
  return (
    <svg viewBox="-3 -3 126 126" aria-hidden="true">
      {pieces.map((piece, i) => (
        <polygon key={i} className="ss-part" points={piece.map((p) => p.join(",")).join(" ")} />
      ))}
      {grid && <path className="ss-grid" d={[20, 40, 60, 80, 100].map((k) => `M${k} 0V120M0 ${k}H120`).join("")} />}
    </svg>
  );
}

/** Look-Alike Cuts: pick a cake and a box (or drag the cake there); tap a boxed cake to take it back. */
export function ShareSortGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("share-sort", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, cakes, bins, grid } = scene;
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [chosen, setChosen] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ cake: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);
  const waiting = cakes.map((_, i) => i).filter((i) => placed[i] === undefined);
  const name = (i: number): string => `${ui["ssCake"]} ${i + 1}`;
  const word = (bin: string): string => ui[`ssBin_${bin}`] ?? bin;

  const put = (cake: number, bin: string) => {
    if (locked) return;
    setPlaced({ ...placed, [cake]: bin });
    setChosen(null);
    announce(`${name(cake)}: ${word(bin)}`);
  };

  const takeBack = (cake: number) => {
    if (locked) return;
    const rest = { ...placed };
    delete rest[cake];
    setPlaced(rest);
    announce(`${ui["ssBack"]} ${name(cake)}`);
  };

  const down = (cake: number, e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (locked) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ cake, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    dragged.current = true;
    // The dragged cake ignores the pointer, so the box under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-bin]");
    e.currentTarget.style.pointerEvents = "";
    const own = e.currentTarget.closest(".fg");
    const bin = target?.getAttribute("data-bin");
    if (target != null && bin != null && own !== null && own.contains(target)) put(drag.cake, bin);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="share-sort">
      <p className="fg-hint">{ui["ssTip"]}</p>
      <div className="ss-tray">
        {waiting.length === 0 && <p className="ss-empty">{ui["ssAll"]}</p>}
        {waiting.map((i) => (
          <button
            key={i}
            type="button"
            className={`ss-cake${drag?.cake === i ? " ss-drag" : ""}`}
            style={drag?.cake === i ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
            aria-label={name(i)}
            aria-pressed={chosen === i}
            disabled={locked}
            onPointerDown={(e) => down(i, e)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => setDrag(null)}
            onClick={() => {
              if (dragged.current) dragged.current = false;
              else setChosen(chosen === i ? null : i);
            }}
          >
            <Cake pieces={cakes[i]!} grid={grid} />
          </button>
        ))}
      </div>
      <div className="ss-bins">
        {bins.map((bin) => (
          <div className="ss-bin" key={bin} data-bin={bin}>
            <button type="button" className="ss-put" disabled={locked || chosen === null} onClick={() => chosen !== null && put(chosen, bin)}>
              {word(bin)}
            </button>
            <div className="ss-in">
              {cakes.map((pieces, i) =>
                placed[i] === bin ? (
                  <button type="button" className="ss-kept" key={i} aria-label={`${ui["ssBack"]} ${name(i)}`} disabled={locked} onClick={() => takeBack(i)}>
                    <Cake pieces={pieces} grid={grid} />
                  </button>
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || waiting.length > 0} onClick={() => send(cakes.map((_, i) => placed[i]).join(""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
