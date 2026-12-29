import { useEffect, useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Back, Front, place, speak } from "./ToyRoomGame.js";
import type { WordBasketsGame as WordBasketsData } from "./types.js";

const CSS = `
.fg--w-wordbaskets .wb-room{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:100%}
.fg--w-wordbaskets .wb-station{position:relative;width:224px;height:180px;border-radius:18px;border:3px solid color-mix(in srgb,var(--c1) 45%,white);background:linear-gradient(#f4f9ff 0 170px,#d9b98a 170px)}
.fg--w-wordbaskets .wb-station svg{position:absolute;left:0;top:0;pointer-events:none}
.fg--w-wordbaskets .wb-front{z-index:2}
.fg--w-wordbaskets .wb-toy{position:absolute;z-index:1;width:48px;height:48px;display:grid;place-items:center;font-size:2.1rem;line-height:1;border:3px solid transparent;border-radius:50%}
.fg--w-wordbaskets .wb-lit{border-color:var(--ink);background:var(--c2)}
.fg--w-wordbaskets .wb-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;min-height:62px;width:100%}
.fg--w-wordbaskets .wb-tag{width:62px;height:56px;font-size:2rem;line-height:1;border:3px solid var(--c1);border-radius:8px 24px 24px 8px;background:#fff;color:var(--ink);cursor:grab;touch-action:none}
.fg--w-wordbaskets .wb-tag[aria-pressed="true"]{border-color:var(--ink);background:var(--c2)}
.fg--w-wordbaskets .wb-bins{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:100%}
.fg--w-wordbaskets .wb-bin{display:flex;flex-direction:column;align-items:center;gap:.3rem;width:136px;min-height:170px;padding:.4rem;border:4px solid #8a5a2b;border-radius:10px 10px 36px 36px;background:repeating-linear-gradient(45deg,#f3dcb4 0 8px,#ebcf9f 8px 16px)}
.fg--w-wordbaskets .wb-word{width:100%;min-height:52px;font-size:1.15rem;font-weight:800;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);cursor:pointer}
.fg--w-wordbaskets .wb-say{width:52px;min-height:48px;font-size:1.3rem;border:2px solid var(--c1);border-radius:999px;background:#fff;cursor:pointer}
.fg--w-wordbaskets .wb-in{display:flex;flex-wrap:wrap;justify-content:center;gap:.2rem}
.fg--w-wordbaskets .wb-ghost{position:fixed;z-index:50;transform:translate(-50%,-50%);font-size:2.6rem;pointer-events:none}
`;

/** Word Baskets: find each toy in the room, then drag (or tap) its tag into the basket with its position word. */
export function WordBasketsGame({ scene, outcome, onAnswer }: SceneRendererProps<WordBasketsData>) {
  useGameStyles("w-wordbaskets", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { stations, toys, tags, bins, words, skin, ui, ariaLabel } = scene;
  const [homes, setHomes] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const prompt = ariaLabel ?? "";

  useEffect(() => {
    speak(prompt, words.lang);
  }, [prompt, words.lang]);

  const toyOf = (id: string) => toys.find((t) => t.id === id)!;
  const left = tags.filter((id) => homes[id] === undefined);

  const put = (id: string, bin: { id: string; label: string }): void => {
    if (locked) return;
    setHomes((now) => ({ ...now, [id]: bin.id }));
    setChosen(null);
    speak(bin.label, words.lang);
    announce(`${toyOf(id).name}, ${bin.label}`);
  };
  const back = (id: string): void => {
    if (locked) return;
    setHomes((now) => Object.fromEntries(Object.entries(now).filter(([k]) => k !== id)));
    setChosen(id);
  };

  const down = (id: string, e: PointerEvent<HTMLButtonElement>): void => {
    if (locked) return;
    dragged.current = false;
    start.current = { id, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>): void => {
    const from = start.current;
    if (!from) return;
    if (!from.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return;
    from.moved = true;
    setChosen(from.id);
    setDrag({ id: from.id, x: e.clientX, y: e.clientY });
  };
  const up = (e: PointerEvent<HTMLButtonElement>): void => {
    const from = start.current;
    start.current = null;
    setDrag(null);
    if (!from?.moved) return;
    dragged.current = true;
    const target = typeof document.elementFromPoint === "function" ? document.elementFromPoint(e.clientX, e.clientY) : null;
    const binId = target?.closest("[data-bin]")?.getAttribute("data-bin");
    const bin = bins.find((b) => b.id === binId);
    if (bin) put(from.id, bin);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-wordbaskets">
      <button type="button" className="wb-say" aria-label={words.hear} onClick={() => speak(prompt, words.lang)}>
        <span aria-hidden="true">🔊</span>
      </button>
      <div className="wb-room" role="group" aria-label={words.room}>
        {stations.map((s) => (
          <div key={s.id} className="wb-station" data-thing={s.id}>
            <svg width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Back id={s.id} />
            </svg>
            {toys
              .filter((t) => t.at === s.id)
              .map((t) => (
                <span key={t.id} role="img" aria-label={t.seen} className={chosen === t.id ? "wb-toy wb-lit" : "wb-toy"} style={place(s.id, t.rel, 0, 1)}>
                  {t.emoji}
                </span>
              ))}
            <svg className="wb-front" width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Front id={s.id} />
            </svg>
          </div>
        ))}
      </div>
      <div className="wb-tray" role="group" aria-label={words.tray}>
        {left.map((id) => (
          <button
            key={id}
            type="button"
            className="wb-tag"
            aria-label={`${words.tag} ${toyOf(id).name}`}
            aria-pressed={chosen === id}
            disabled={locked}
            onPointerDown={(e) => down(id, e)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => {
              start.current = null;
              setDrag(null);
            }}
            onClick={() => {
              // The click that ends a drag must not change the choice again.
              if (dragged.current) {
                dragged.current = false;
                return;
              }
              setChosen(chosen === id ? null : id);
              announce(toyOf(id).name);
            }}
          >
            <span aria-hidden="true">{toyOf(id).emoji}</span>
          </button>
        ))}
      </div>
      <div className="wb-bins" role="group" aria-label={words.baskets}>
        {bins.map((b) => (
          <div key={b.id} className="wb-bin" data-bin={b.id}>
            <button type="button" className="wb-word" disabled={locked} onClick={() => (chosen ? put(chosen, b) : speak(b.label, words.lang))}>
              {b.label}
            </button>
            <button type="button" className="wb-say" aria-label={`${words.hear}: ${b.label}`} onClick={() => speak(b.label, words.lang)}>
              <span aria-hidden="true">🔊</span>
            </button>
            <div className="wb-in">
              {tags
                .filter((id) => homes[id] === b.id)
                .map((id) => (
                  <button key={id} type="button" className="wb-tag" aria-label={`${toyOf(id).name}, ${b.label}`} disabled={locked} onClick={() => back(id)}>
                    <span aria-hidden="true">{toyOf(id).emoji}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || left.length > 0} onClick={() => send(tags.map((id) => `${id}=${homes[id]!}`).join(","))}>
        {ui["go"]}
      </button>
      {drag && (
        <span className="wb-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {toyOf(drag.id).emoji}
        </span>
      )}
      {region}
    </GameShell>
  );
}
