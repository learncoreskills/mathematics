import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Cash } from "./CoinBeltGame.js";
import type { NameMoneyGame as NameMoneyData } from "./types.js";

const CSS = `
.fg--w-namemoney .nm-table{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,560px);padding:.8rem;border-radius:22px;border:6px solid #8a5a2b;background:#f1d8ad}
.fg--w-namemoney .nm-spot{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:.3rem;width:150px;min-height:136px;padding:.3rem;border:3px solid transparent;border-radius:16px;background:transparent;cursor:pointer}
.fg--w-namemoney .nm-spot:focus-visible{outline:4px solid var(--ink)}
.fg--w-namemoney .nm-spot:disabled{cursor:default}
.fg--w-namemoney .nm-art{display:grid;place-items:center;flex:1;pointer-events:none}
.fg--w-namemoney .nm-slot{display:grid;place-items:center;width:100%;min-height:44px;border-radius:999px;border:3px dashed #8a5a2b;background:#fff;color:var(--ink);font-weight:800}
.fg--w-namemoney .nm-full{border-style:solid;border-color:var(--c1)}
.fg--w-namemoney .nm-box{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.6rem;width:min(96vw,560px);min-height:76px;padding:.6rem;border-radius:18px;border:4px solid var(--c2);background:#fff}
.fg--w-namemoney .nm-name{min-width:96px;min-height:52px;padding:.3rem 1rem;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:1.15rem;cursor:grab;touch-action:none}
.fg--w-namemoney .nm-name[aria-pressed="true"]{background:var(--c2);outline:4px solid var(--ink)}
.fg--w-namemoney .nm-name:disabled{cursor:default}
`;

interface Drag {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Name the Coins: drag (or tap, then tap) each name label onto the coin or note it names. */
export function NameMoneyGame({ scene, outcome, onAnswer }: SceneRendererProps<NameMoneyData>) {
  useGameStyles("w-namemoney", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pieces, names, words, skin, ui } = scene;
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string>();
  const [drag, setDrag] = useState<Drag>();
  const dragged = useRef(false);

  const textOf = (id: string): string => names.find((n) => n.id === id)?.text ?? "";
  const used = new Set(Object.values(placed));
  const full = pieces.every((p) => placed[p.id] !== undefined);

  const place = (name: string, spot: string): void => {
    const next = Object.fromEntries(Object.entries(placed).filter(([at, id]) => at !== spot && id !== name));
    setPlaced({ ...next, [spot]: name });
    setHeld(undefined);
    announce(`${words.put}: ${textOf(name)}`);
  };

  const tapSpot = (spot: string): void => {
    if (held !== undefined) {
      place(held, spot);
      return;
    }
    const name = placed[spot];
    if (name === undefined) return;
    setPlaced(Object.fromEntries(Object.entries(placed).filter(([at]) => at !== spot)));
    announce(`${words.back}: ${textOf(name)}`);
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
      const spot = under.map((el) => el.closest("[data-spot]")?.getAttribute("data-spot")).find((s) => typeof s === "string");
      if (typeof spot === "string") place(drag.id, spot);
    }
    setDrag(undefined);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-namemoney">
      <div className="nm-table" role="group" aria-label={words.table}>
        {pieces.map((m) => {
          const name = placed[m.id];
          const piece = `${m.kind === "coin" ? words.coinPiece : words.notePiece} ${m.value}`;
          return (
            <button key={m.id} type="button" className="nm-spot" data-spot={m.id} disabled={locked} aria-label={name === undefined ? piece : `${piece}: ${textOf(name)}`} onClick={() => tapSpot(m.id)}>
              <span className="nm-art">
                <Cash money={m} />
              </span>
              <span className={`nm-slot${name === undefined ? "" : " nm-full"}`}>{name === undefined ? "🏷️" : textOf(name)}</span>
            </button>
          );
        })}
      </div>
      <div className="nm-box" role="group" aria-label={words.box}>
        {names
          .filter((n) => !used.has(n.id))
          .map((n) => (
            <button
              key={n.id}
              type="button"
              className="nm-name"
              aria-pressed={held === n.id}
              disabled={locked}
              style={drag?.id === n.id ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: "relative", zIndex: 5 } : undefined}
              onPointerDown={(event) => down(event, n.id)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setDrag(undefined)}
              onClick={() => {
                // A drag ends with a click on the label too; that one is not a tap.
                if (dragged.current) {
                  dragged.current = false;
                  return;
                }
                setHeld(held === n.id ? undefined : n.id);
                speak(n.text, words.lang);
              }}
            >
              {n.text}
            </button>
          ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(pieces.map((m) => placed[m.id]).join("."))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
