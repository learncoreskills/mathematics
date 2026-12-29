import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TenTrayGame as TrayData } from "./types.js";

const CSS = `
.fg--w-tentray .tt-box{box-sizing:border-box;width:min(96vw,340px);min-height:148px;padding:10px;border-radius:16px;background:#8a5a2b;display:flex;align-items:center;justify-content:center;position:relative}
.fg--w-tentray .tt-places{display:grid;grid-template-columns:repeat(5,52px);gap:8px;margin:0;padding:0;list-style:none}
.fg--w-tentray .tt-place{box-sizing:border-box;width:52px;height:52px;border-radius:50%;border:3px dashed #fdf3dd;display:flex;align-items:center;justify-content:center}
.fg--w-tentray .tt-gold{display:block;width:40px;height:40px;border-radius:50%;background:#f5c542;border:4px solid #a87400;box-sizing:border-box}
.fg--w-tentray .tt-place--new .tt-gold{background:#fff3b0;border-color:var(--c2)}
.fg--w-tentray .tt-lid{align-self:stretch;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:10px;background:#5c3a1a;border:3px solid #f5c542;color:#fff;font-size:3rem;font-weight:900}
.fg--w-tentray .tt-slot{width:64px;height:8px;border-radius:4px;background:#120a03}
.fg--w-tentray .tt-fall{position:absolute;top:8px;left:calc(50% - 20px);animation:tt-fall .35s ease-in forwards}
@keyframes tt-fall{from{transform:translateY(-24px);opacity:1}to{transform:translateY(48px);opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-tentray .tt-fall{animation-duration:.01s}}
.fg--w-tentray .tt-zone{box-sizing:border-box;width:min(96vw,340px);display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:6px}
.fg--w-tentray .tt-spare,.fg--w-tentray .tt-num,.fg--w-tentray .tt-again{min-width:52px;height:52px;padding:0;border-radius:12px;border:3px solid var(--c1);background:#fff;color:#1d1208;font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-tentray .tt-spare{width:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;touch-action:none}
.fg--w-tentray .tt-again{padding:0 14px;font-size:1.1rem}
.fg--w-tentray button:disabled{cursor:default}
.fg--w-tentray .tt-how,.fg--w-tentray .tt-full{margin:0;font-weight:700;color:var(--ink);text-align:center}
`;

const SPARE = 6;

/** Fill the Ten Tray: put (drag or tap) into the tray the coins that make 10, seen or unseen. */
export function TenTrayGame({ scene, outcome, onAnswer }: SceneRendererProps<TrayData>) {
  useGameStyles("w-tentray", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, start, filled, drops, words, skin, ui } = scene;
  const [put, setPut] = useState(0);
  const [shut, setShut] = useState(mode === "lid");
  const solved = outcome === "correct";
  const partner = 10 - start;
  // Open tray only: once it is full the lid shuts and the child says how many they put in.
  const naming = mode === "fill" && put >= partner;
  const closed = !solved && (naming || shut);

  const add = (): void => {
    if (locked || naming) return;
    if (mode === "fill") {
      setPut(put + 1);
      announce(put + 1 >= partner ? words.ask : words.clink);
    } else if (put < drops) {
      setPut(put + 1);
      announce(words.clink);
    }
  };
  const drop = (x: number, y: number): void => {
    if (typeof document.elementFromPoint !== "function") return;
    if (document.elementFromPoint(x, y)?.closest("[data-tt]")) add();
  };

  // The places of the coins put in: the empty ones, in order.
  const gaps = Array.from({ length: 10 }, (_, i) => i).filter((i) => !filled.includes(i));
  const added = new Set(solved ? gaps : gaps.slice(0, put));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tentray">
      <div className="tt-box" data-tt="tray" role="group" aria-label={words.tray}>
        {closed ? (
          <div className="tt-lid" role="img" aria-label={`${words.lid} ${mode === "dark" ? "?" : String(start)}`}>
            {mode !== "fill" ? <span className="tt-slot" /> : null}
            {mode === "dark" ? "?" : start}
          </div>
        ) : (
          <ol className="tt-places">
            {Array.from({ length: 10 }, (_, i) => {
              const has = filled.includes(i) || added.has(i);
              return (
                <li key={i} className={`tt-place${solved && added.has(i) ? " tt-place--new" : ""}`} aria-label={`${words.place} ${String(i + 1)}: ${has ? words.coin : words.empty}`}>
                  {has ? <span className="tt-gold" aria-hidden="true" /> : null}
                </li>
              );
            })}
          </ol>
        )}
        {closed && !naming && put > 0 ? <span key={put} className="tt-gold tt-fall" aria-hidden="true" /> : null}
      </div>
      {solved ? (
        <p className="tt-full">{`${String(start)} ${words.and} ${String(partner)} ${words.make}`}</p>
      ) : (
        <p className="tt-how">{naming ? words.ask : mode !== "fill" && !shut ? words.look : words.how}</p>
      )}
      {solved ? null : naming ? (
        <div className="tt-zone">
          {Array.from({ length: 10 }, (_, i) => (
            <button key={i} type="button" className="tt-num" aria-label={`${words.say} ${String(i + 1)}`} disabled={locked} onClick={() => send(String(i + 1))}>
              {i + 1}
            </button>
          ))}
        </div>
      ) : mode !== "fill" && !shut ? (
        <button type="button" className="fg-go" disabled={locked} onClick={() => setShut(true)}>
          {words.shut}
        </button>
      ) : (
        <>
          <div className="tt-zone">
            {Array.from({ length: SPARE }, (_, i) => (
              <button
                key={i}
                type="button"
                className="tt-spare"
                aria-label={`${words.spare} ${String(i + 1)}`}
                disabled={locked}
                onClick={add}
                onPointerUp={(e) => drop(e.clientX, e.clientY)}
              >
                <span className="tt-gold" aria-hidden="true" />
              </button>
            ))}
          </div>
          {mode !== "fill" ? (
            <div className="tt-zone">
              <button type="button" className="tt-again" disabled={locked || put === 0} onClick={() => setPut(0)}>
                {words.again}
              </button>
              <button type="button" className="fg-go" disabled={locked || put === 0} onClick={() => send(String(put))}>
                {words.done}
              </button>
            </div>
          ) : null}
        </>
      )}
      {region}
    </GameShell>
  );
}
