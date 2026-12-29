import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { HalfBasketsGame as Data } from "./types.js";

const CSS = `
.fg--half-baskets .hb-belt{display:flex;align-items:center;gap:.5rem;width:100%;min-height:150px;padding:.5rem;overflow:hidden;border-radius:16px;border-bottom:12px solid #6b5f7a;background:repeating-linear-gradient(90deg,#d9d3e3 0 22px,#cbc3d8 22px 44px)}
.fg--half-baskets .hb-front{flex:none;width:136px;height:136px;padding:4px;border:4px solid var(--c1);border-radius:18px;background:#fff;cursor:grab;touch-action:none;position:relative;animation:hb-in .35s ease}
.fg--half-baskets .hb-front.hb-drag{z-index:5;cursor:grabbing;animation:none}
.fg--half-baskets .hb-next{flex:none;width:58px;height:58px;opacity:.75}
.fg--half-baskets svg{width:100%;height:100%;display:block;pointer-events:none}
.fg--half-baskets .hb-part{fill:#f3cf92;stroke:#5a3512;stroke-width:2.5;stroke-linejoin:round}
.fg--half-baskets .hb-pink{fill:#e0559a}
.fg--half-baskets .hb-empty{margin:0 auto;padding:.4rem .8rem;border-radius:12px;background:#fff;font-weight:800;text-align:center}
.fg--half-baskets .hb-baskets{display:flex;gap:.6rem;width:100%;align-items:stretch}
.fg--half-baskets .hb-basket{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:.35rem;padding:.35rem;border:4px solid #a86b32;border-radius:12px 12px 28px 28px;background:repeating-linear-gradient(45deg,#f2d3a4 0 10px,#e8c38b 10px 20px)}
.fg--half-baskets .hb-toss{min-height:56px;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:1.15rem;font-weight:900;cursor:pointer}
.fg--half-baskets .hb-toss:disabled{opacity:.5;cursor:default}
.fg--half-baskets .hb-in{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center;min-height:56px}
.fg--half-baskets .hb-kept{width:56px;height:56px;padding:2px;border:2px solid #7b4a2d;border-radius:12px;background:#fff;cursor:pointer}
@keyframes hb-in{from{transform:translateX(90px);opacity:0}}
`;

type Item = Data["items"][number];

function Biscuit({ item }: { item: Item }) {
  return (
    <svg viewBox="-12 -12 124 124" aria-hidden="true">
      {item.pieces.map((piece, i) => (
        <polygon key={i} className={`hb-part${i === item.shaded ? " hb-pink" : ""}`} points={piece.map((p) => p.join(",")).join(" ")} />
      ))}
    </svg>
  );
}

/** Half Baskets: toss the biscuit at the front of the belt (tap or drag) into one of two baskets, then check. */
export function HalfBasketsGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("half-baskets", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, items } = scene;
  const [queue, setQueue] = useState<number[]>(() => items.map((_, i) => i));
  const [halves, setHalves] = useState<Record<number, boolean>>({});
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);
  const front = queue[0];
  const name = (i: number): string => `${ui["biscuit"]} ${i + 1}`;

  const toss = (half: boolean) => {
    if (locked || front === undefined) return;
    setHalves({ ...halves, [front]: half });
    setQueue(queue.slice(1));
    announce(`${name(front)}: ${half ? ui["half"] : ui["notHalf"]}`);
  };

  const takeBack = (i: number) => {
    if (locked) return;
    const rest = { ...halves };
    delete rest[i];
    setHalves(rest);
    setQueue([i, ...queue]);
    announce(`${ui["takeBack"]} ${name(i)}`);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (locked) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    dragged.current = true;
    // The dragged biscuit ignores the pointer, so the basket under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-basket]");
    e.currentTarget.style.pointerEvents = "";
    const own = e.currentTarget.closest(".fg");
    if (target != null && own !== null && own.contains(target)) toss(target.getAttribute("data-basket") === "half");
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="half-baskets">
      <div className="hb-belt">
        {front === undefined ? (
          <p className="hb-empty">{ui["allSorted"]}</p>
        ) : (
          <>
            <button
              key={front}
              type="button"
              className={`hb-front${drag !== null ? " hb-drag" : ""}`}
              style={drag !== null ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
              aria-label={name(front)}
              disabled={locked}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
              onClick={() => {
                if (dragged.current) dragged.current = false;
                else announce(`${ui["choose"]}`);
              }}
            >
              <Biscuit item={items[front]!} />
            </button>
            {queue.slice(1).map((i) => (
              <span className="hb-next" key={i}>
                <Biscuit item={items[i]!} />
              </span>
            ))}
          </>
        )}
      </div>
      <div className="hb-baskets">
        {[true, false].map((half) => (
          <div className="hb-basket" key={String(half)} data-basket={half ? "half" : "not"}>
            <button type="button" className="hb-toss" disabled={locked || front === undefined} onClick={() => toss(half)}>
              {half ? ui["half"] : ui["notHalf"]}
            </button>
            <div className="hb-in">
              {items.map((item, i) =>
                halves[i] === half ? (
                  <button type="button" className="hb-kept" key={i} aria-label={`${ui["takeBack"]} ${name(i)}`} disabled={locked} onClick={() => takeBack(i)}>
                    <Biscuit item={item} />
                  </button>
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || front !== undefined} onClick={() => send(items.map((_, i) => (halves[i] ? "y" : "n")).join(""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
