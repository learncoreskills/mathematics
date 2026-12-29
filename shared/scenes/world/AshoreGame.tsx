import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { ashoreState, type AshoreKind } from "../../world-games/ashore.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { AshoreGame as AshoreData } from "./types.js";

const CSS = `
.fg--w-ashore .as-beach{width:min(94vw,520px);border-radius:20px;overflow:hidden;border:4px solid var(--c1)}
.fg--w-ashore .as-sea{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;min-height:64px;padding:.6rem;background:linear-gradient(#8fd3f4,#4fb3e8)}
.fg--w-ashore .as-sand{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.4rem;min-height:128px;padding:.6rem;background:#f7dfa5}
.fg--w-ashore .as-swim{width:56px;height:56px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.55);font-size:2rem;cursor:grab;touch-action:none;display:grid;place-items:center;position:relative}
.fg--w-ashore .as-swim:disabled{cursor:default}
.fg--w-ashore .as-animal{width:52px;height:52px;display:grid;place-items:center;font-size:2.2rem;animation:fg-pop .3s ease}
.fg--w-ashore .as-umbrella{font-size:5rem;line-height:1}
.fg--w-ashore .as-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,340px)}
.fg--w-ashore .as-num{width:56px;height:56px;border-radius:16px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-ashore .as-num[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 0 0 3px var(--ink)}
.fg--w-ashore .as-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-ashore .as-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-ashore .as-soft{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Reads the story aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}/gu, ""));
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Ducks Come Ashore: drag (or tap) the story's animals from the sea onto the sand, then tap how many there are. */
export function AshoreGame({ scene, outcome, onAnswer }: SceneRendererProps<AshoreData>) {
  useGameStyles("w-ashore", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, need, sea, animals, hidden, max, words, skin, ui, ariaLabel } = scene;
  /** Indexes into `sea`, in the order they came ashore. */
  const [ashore, setAshore] = useState<number[]>([]);
  const [total, setTotal] = useState<number>();
  const sand = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x: number; y: number; moved: boolean } | undefined>(undefined);
  const dragged = useRef(false);
  const lifted = !hidden || outcome !== "pending";

  const bring = (i: number): void => {
    if (locked || ashore.includes(i)) return;
    setAshore((now) => [...now, i]);
    announce(`${animals[sea[i]!].name}: ${hidden ? words.umbrella : words.sand}`);
  };

  const down = (i: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    drag.current = { i, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>): void => {
    const d = drag.current;
    if (d === undefined || locked) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    d.moved = true;
    e.currentTarget.style.transform = `translate(${String(dx)}px, ${String(dy)}px)`;
  };
  const up = (e: ReactPointerEvent<HTMLButtonElement>): void => {
    const d = drag.current;
    drag.current = undefined;
    e.currentTarget.style.transform = "";
    if (d === undefined || !d.moved) return;
    // A drag is not also a tap: swallow the click that follows it.
    dragged.current = true;
    const box = sand.current?.getBoundingClientRect();
    if (box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) bring(d.i);
  };

  const onSand: AshoreKind[] = [...Array<AshoreKind>(start).fill("duck"), ...ashore.map((i) => sea[i]!)];
  const answer = (): string => `${ashoreState(need, ashore.map((i) => sea[i]!))}-${String(total)}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-ashore">
      <button type="button" className="as-soft" onClick={() => speak(ariaLabel ?? "", words.lang)}>
        {"🔊 "}
        {words.hear}
      </button>
      <p className="as-how">{words.how}</p>
      <div className="as-beach">
        <div className="as-sea" role="group" aria-label={words.sea}>
          {sea.map((kind, i) =>
            ashore.includes(i) ? null : (
              <button
                key={i}
                type="button"
                className="as-swim"
                disabled={locked}
                aria-label={animals[kind].name}
                onPointerDown={down(i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={(e) => {
                  drag.current = undefined;
                  e.currentTarget.style.transform = "";
                }}
                onClick={(e) => {
                  // detail 0 is a keyboard press, which no drag precedes.
                  if (e.detail === 0 || !dragged.current) bring(i);
                  dragged.current = false;
                }}
              >
                <span aria-hidden="true">{animals[kind].emoji}</span>
              </button>
            ),
          )}
        </div>
        <div className="as-sand" ref={sand} role="group" aria-label={lifted ? words.sand : words.umbrella}>
          {lifted ? (
            onSand.map((kind, i) => (
              <span key={i} className="as-animal" role="img" aria-label={animals[kind].name}>
                {animals[kind].emoji}
              </span>
            ))
          ) : (
            <span className="as-umbrella" role="img" aria-label={words.umbrella}>
              ⛱️
            </span>
          )}
        </div>
      </div>
      <div className="as-actions">
        <button type="button" className="as-soft" disabled={locked || ashore.length === 0} onClick={() => setAshore(ashore.slice(0, -1))}>
          {ui["undo"]}
        </button>
      </div>
      <p className="as-how">{words.count}</p>
      <div className="as-row" role="group" aria-label={words.count}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="as-num" disabled={locked} aria-pressed={total === n} onClick={() => setTotal(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || ashore.length === 0 || total === undefined} onClick={() => send(answer())}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
