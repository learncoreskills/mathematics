import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Cash } from "./CoinBeltGame.js";
import type { CoinShelfGame as CoinShelfData } from "./types.js";

const CSS = `
.fg--w-coinshelf .vs-box{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(96vw,620px);min-height:84px;padding:.6rem;border-radius:18px;border:4px solid var(--c2);background:#fff}
.fg--w-coinshelf .vs-case{display:flex;flex-direction:column;gap:.5rem;width:min(96vw,620px);padding:.5rem;border-radius:18px;border:6px solid #8a5a2b;background:#f1d8ad}
.fg--w-coinshelf .vs-shelf{display:flex;align-items:center;gap:.5rem;min-height:84px;padding:.2rem .2rem .4rem;border-bottom:8px solid #8a5a2b}
.fg--w-coinshelf .vs-sign{flex:none;width:72px;min-height:72px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1.8rem;cursor:pointer}
.fg--w-coinshelf .vs-row{display:flex;flex-wrap:wrap;gap:.4rem;flex:1}
.fg--w-coinshelf .vs-tray{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.15rem;max-width:176px;min-width:72px;min-height:64px;padding:.3rem;border-radius:14px;border:3px solid #8a5a2b;background:#fffaf0;cursor:grab;touch-action:none}
.fg--w-coinshelf .vs-tray svg{width:auto;height:46px;pointer-events:none}
.fg--w-coinshelf .vs-tray[aria-pressed="true"]{background:#fff1b8;outline:4px solid var(--ink)}
.fg--w-coinshelf button:focus-visible{outline:4px solid var(--ink)}
.fg--w-coinshelf button:disabled{cursor:default}
`;

interface Drag {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Coin Value Shelves: add up each tray of money, then drag (or tap, then tap the sign) it onto the shelf worth the same. */
export function CoinShelfGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinShelfData>) {
  useGameStyles("w-coinshelf", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, shelves, words, skin, ui } = scene;
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<string>();
  const [drag, setDrag] = useState<Drag>();
  const dragged = useRef(false);

  const nameOf = (id: string): string => {
    const at = items.findIndex((i) => i.id === id);
    const money = items[at]?.money ?? [];
    return `${words.tray} ${at + 1}: ${money.map((m) => `${m.kind === "coin" ? words.coinPiece : words.notePiece} ${m.value}`).join(", ")}`;
  };
  const full = items.every((i) => placed[i.id] !== undefined);

  const place = (id: string, shelf: number): void => {
    setPlaced({ ...placed, [id]: shelf });
    setHeld(undefined);
    announce(`${words.put} ${shelf}`);
  };

  const takeBack = (id: string): void => {
    setPlaced(Object.fromEntries(Object.entries(placed).filter(([at]) => at !== id)));
    announce(`${words.back}: ${nameOf(id)}`);
  };

  const down = (event: PointerEvent<HTMLButtonElement>, id: string): void => {
    dragged.current = false;
    if (typeof event.currentTarget.setPointerCapture === "function") event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id, x: event.clientX, y: event.clientY, dx: 0, dy: 0 });
  };

  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    if (drag === undefined) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) dragged.current = true;
    if (dragged.current) setDrag({ ...drag, dx, dy });
  };

  const up = (event: PointerEvent<HTMLButtonElement>): void => {
    if (drag !== undefined && dragged.current) {
      const under = document.elementsFromPoint(event.clientX, event.clientY);
      const shelf = under.map((el) => el.closest("[data-shelf]")?.getAttribute("data-shelf")).find((s) => typeof s === "string");
      if (typeof shelf === "string") place(drag.id, Number(shelf));
    }
    setDrag(undefined);
  };

  const tray = (id: string, onTap: () => void) => (
    <button
      key={id}
      type="button"
      className="vs-tray"
      aria-label={nameOf(id)}
      aria-pressed={held === id}
      disabled={locked}
      style={drag?.id === id ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: "relative", zIndex: 5 } : undefined}
      onPointerDown={(event) => down(event, id)}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setDrag(undefined)}
      onClick={() => {
        // A drag ends with a click on the tray too; that one is not a tap.
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        onTap();
      }}
    >
      {items
        .find((i) => i.id === id)
        ?.money.map((m, at) => (
          <Cash key={at} money={m} />
        ))}
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinshelf">
      <div className="vs-box" role="group" aria-label={words.trays}>
        {items.filter((i) => placed[i.id] === undefined).map((i) => tray(i.id, () => setHeld(held === i.id ? undefined : i.id)))}
      </div>
      <div className="vs-case">
        {shelves.map((shelf) => (
          <div key={shelf} className="vs-shelf" data-shelf={shelf} role="group" aria-label={`${words.shelf} ${shelf}`}>
            <button type="button" className="vs-sign" aria-label={`${words.shelf} ${shelf}`} disabled={locked} onClick={() => held !== undefined && place(held, shelf)}>
              {shelf}
            </button>
            <div className="vs-row">{items.filter((i) => placed[i.id] === shelf).map((i) => tray(i.id, () => takeBack(i.id)))}</div>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(items.map((i) => `${i.id}=s${placed[i.id]}`).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
