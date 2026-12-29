import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HarbourLoad, HarbourScaleGame as HarbourData } from "./types.js";

const CSS = `
.fg--w-harbour .hs-scale{width:min(96vw,560px);display:flex;flex-direction:column;align-items:center}
.fg--w-harbour .hs-pans{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;width:100%;align-items:end}
.fg--w-harbour .hs-pan{min-height:150px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:.3rem;padding:.4rem .3rem 0;border-bottom:12px solid var(--c1);border-radius:0 0 22px 22px;background:color-mix(in srgb,var(--c1) 10%,white);transition:transform .5s ease}
.fg--w-harbour .hs-mine{background:color-mix(in srgb,var(--c2) 24%,white)}
.fg--w-harbour .hs-down{transform:translateY(22px)}
.fg--w-harbour .hs-up{transform:translateY(-14px)}
.fg--w-harbour .hs-star{font-size:1.4rem}
.fg--w-harbour .hs-load{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center;align-items:flex-end;margin:0;padding:0 0 .3rem;list-style:none}
.fg--w-harbour .hs-crate{min-width:52px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:.2rem .35rem;border:3px solid #6b3f16;border-radius:9px;background:#f2c276;color:#2b1704;font-size:1.4rem;font-weight:900}
.fg--w-harbour button.hs-crate{cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.22)}
.fg--w-harbour button.hs-crate:disabled{opacity:.55;cursor:default}
.fg--w-harbour .hs-cubes{display:grid;grid-template-columns:repeat(3,9px);gap:2px}
.fg--w-harbour .hs-cubes i{width:9px;height:9px;background:#6b3f16;border-radius:2px}
.fg--w-harbour .hs-balloon{min-width:52px;min-height:60px;display:grid;place-items:center;border-radius:50%;border:3px solid #9b1c31;background:#ffd0d8;color:#5c0a18;font-size:1.3rem;font-weight:900}
.fg--w-harbour .hs-slot{min-width:52px;min-height:52px;display:grid;place-items:center;border:3px dashed var(--ink);border-radius:9px;font-size:1.3rem}
.fg--w-harbour .hs-beam{width:80%;height:8px;margin-top:30px;border-radius:8px;background:var(--ink);transition:transform .5s ease}
.fg--w-harbour .hs-foot{font-size:2rem;line-height:1}
.fg--w-harbour .hs-sum{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem;font-size:1.7rem;font-weight:900;color:var(--ink);margin:.2rem 0;padding:.2rem .9rem;border-radius:999px;background:#fff}
.fg--w-harbour .hs-note{margin:.1rem 0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-harbour .hs-rack{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;min-height:62px}
.fg--w-harbour .hs-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-harbour .hs-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

function Weight({ n, cubes }: { n: number; cubes: boolean }) {
  return (
    <>
      <span aria-hidden="true">{n}</span>
      {cubes ? (
        <span className="hs-cubes" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      ) : null}
    </>
  );
}

/** One side of the number sentence, e.g. "9 − 3" or "5 + 2 + ▢". */
function side(load: HarbourLoad, added: number[] | undefined): string {
  const fixed = load.crates.join(" + ");
  const away = load.balloon === undefined ? "" : ` − ${load.balloon}`;
  const loaded = added === undefined ? "" : added.length === 0 ? " + ▢" : added.map((n) => ` + ${n}`).join("");
  return `${fixed}${away}${loaded}`;
}

/** Harbour Scale: load the starred pan until it weighs the same as the other, then let the scale go. */
export function HarbourScaleGame({ scene, outcome, onAnswer }: SceneRendererProps<HarbourData>) {
  useGameStyles("w-harbour", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  /** Indexes into the stock, in the order the crates were put on. */
  const [placed, setPlaced] = useState<number[]>([]);
  const { left, right, starred, stock, once, most, cubes, words, skin, ui } = scene;
  const added = placed.map((i) => stock[i]!);
  const weight = (l: HarbourLoad, extra: number[]): number => [...l.crates, ...extra].reduce((a, b) => a + b, 0) - (l.balloon ?? 0);
  const lw = weight(left, starred === "left" ? added : []);
  const rw = weight(right, starred === "right" ? added : []);
  const released = outcome !== "pending";
  const tilt = !released || lw === rw ? "" : lw > rw ? "left" : "right";

  const put = (i: number): void => {
    if (locked || placed.length >= most || (once && placed.includes(i))) return;
    setPlaced([...placed, i]);
    announce(`${words.add} ${stock[i]}`);
  };
  const take = (at: number): void => {
    setPlaced(placed.filter((_, k) => k !== at));
    announce(`${words.off} ${added[at]}`);
  };

  const pan = (name: "left" | "right", load: HarbourLoad) => {
    const mine = starred === name;
    const move = tilt === "" ? "" : tilt === name ? " hs-down" : " hs-up";
    return (
      <div
        role="group"
        aria-label={mine ? `${words[name]}, ${words.star}` : words[name]}
        className={`hs-pan${mine ? " hs-mine" : ""}${move}`}
        onDragOver={mine ? (e) => e.preventDefault() : undefined}
        onDrop={
          mine
            ? (e) => {
                e.preventDefault();
                const raw = e.dataTransfer.getData("text/plain");
                if (raw !== "") put(Number(raw));
              }
            : undefined
        }
      >
        {mine ? (
          <span className="hs-star" aria-hidden="true">
            ⭐
          </span>
        ) : null}
        <ul className="hs-load">
          {load.balloon === undefined ? null : (
            <li className="hs-balloon" aria-label={`${words.balloon} ${load.balloon}`}>
              <span aria-hidden="true">−{load.balloon}</span>
            </li>
          )}
          {load.crates.map((n, i) => (
            <li key={`f${i}`} className="hs-crate" aria-label={`${words.crate} ${n}`}>
              <Weight n={n} cubes={cubes} />
            </li>
          ))}
          {mine
            ? added.map((n, at) => (
                <li key={`p${placed[at]}-${at}`}>
                  <button type="button" className="hs-crate" disabled={locked} aria-label={`${words.off} ${n} (${at + 1})`} onClick={() => take(at)}>
                    <Weight n={n} cubes={cubes} />
                  </button>
                </li>
              ))
            : null}
          {mine && added.length === 0 ? <li className="hs-slot" aria-label={words.gap}>▢</li> : null}
        </ul>
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-harbour">
      <p className="hs-note">{words.rule}</p>
      <div className="hs-scale">
        <div className="hs-pans">
          {pan("left", left)}
          {pan("right", right)}
        </div>
        <div className="hs-beam" aria-hidden="true" style={{ transform: tilt === "" ? "none" : `rotate(${tilt === "left" ? -6 : 6}deg)` }} />
        <span className="hs-foot" aria-hidden="true">
          {released ? "▲" : "🔒"}
        </span>
      </div>
      <p className="hs-note">{!released ? words.locked : tilt === "" ? words.level : words.tipped}</p>
      <p className="hs-sum">
        <span>{side(left, starred === "left" ? added : undefined)}</span>
        <span>=</span>
        <span>{side(right, starred === "right" ? added : undefined)}</span>
      </p>
      <div className="hs-rack" role="group" aria-label={words.rack}>
        {stock.map((n, i) =>
          once && placed.includes(i) ? null : (
            <button
              key={i}
              type="button"
              className="hs-crate"
              draggable={!locked}
              disabled={locked || placed.length >= most}
              aria-label={`${words.add} ${n}`}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
              onClick={() => put(i)}
            >
              <Weight n={n} cubes={cubes} />
            </button>
          ),
        )}
      </div>
      <div className="hs-actions">
        <button type="button" className="hs-undo" disabled={locked || placed.length === 0} onClick={() => take(placed.length - 1)}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || placed.length === 0} onClick={() => send(String(added.reduce((a, b) => a + b, 0)))}>
          {words.release}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
