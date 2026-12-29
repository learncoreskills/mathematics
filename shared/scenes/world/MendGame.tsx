import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MendGame as Data, MendPiece } from "./types.js";

const CSS = `
.fg--w-mend .md-box{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.4rem;width:min(94vw,540px);padding:.5rem .7rem;border-radius:20px;border:4px dashed var(--c2);background:color-mix(in srgb,var(--c2) 16%,white);color:var(--ink)}
.fg--w-mend .md-loop{font-size:1.8rem;line-height:1}
.fg--w-mend .md-slots{display:flex;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-mend .md-slot{min-width:56px;min-height:56px;display:grid;place-items:center;border-radius:14px;border:3px solid var(--c2);background:#fff;font-size:1.9rem;line-height:1}
.fg--w-mend .md-slot-empty{border-style:dashed;opacity:.55}
.fg--w-mend .md-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-mend .md-undo:disabled{opacity:.5;cursor:default}
.fg--w-mend .md-tune{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.35rem;width:min(96vw,560px);padding:.7rem .4rem;margin:0;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-mend .md-col{display:flex;flex-direction:column;align-items:center;gap:.15rem}
.fg--w-mend .md-beat{min-width:52px;min-height:62px;padding:.2rem;border:3px solid var(--ink);border-bottom-width:6px;border-radius:14px;background:color-mix(in srgb,var(--c1) 12%,white);color:var(--ink);font:inherit;font-size:1.9rem;line-height:1.1;cursor:pointer;display:grid;place-items:center}
.fg--w-mend .md-beat:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-mend .md-beat:disabled{cursor:default}
.fg--w-mend .md-beat:focus-visible,.fg--w-mend .md-pad:focus-visible,.fg--w-mend .md-undo:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-mend .md-gap{border-style:dashed;background:#fff;color:var(--c1);font-weight:900}
.fg--w-mend .md-beat[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-6px) scale(1.08);box-shadow:0 6px 0 rgba(0,0,0,.2)}
.fg--w-mend .md-ghost{font-size:1.1rem;line-height:1;opacity:.55;min-height:1.2rem}
.fg--w-mend .md-name{font-size:.7rem;font-weight:800;color:var(--ink)}
.fg--w-mend .md-bar{width:3px;align-self:stretch;background:var(--c1);margin:0 .15rem;border-radius:2px}
.fg--w-mend .md-pads{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-mend .md-pad{min-width:84px;min-height:84px;padding:.2rem .5rem;border-radius:18px;border:4px solid var(--c1);background:#fff;color:var(--ink);font:inherit;font-size:2.4rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-mend .md-pad:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-mend .md-pad:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-mend .md-pad:disabled{opacity:.5;cursor:default}
.fg--w-mend .md-pad small{font-size:.8rem;font-weight:800}
.fg--w-mend .md-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
`;

/**
 * Mend the rhythm: tap the sounds that repeat into the repeat box (the unit), then mend the tune: tap a beat, then the
 * sound that belongs there. Check when no beat is missing and the repeat box is not empty.
 */
export function MendGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("w-mend", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { row: start, pads, maxUnit, bars, stamp, captions, words, skin, ui } = scene;
  const [unit, setUnit] = useState<string[]>([]);
  const [row, setRow] = useState<string[]>(start);
  const [sel, setSel] = useState<number | null>(null);
  const padOf = (id: string): MendPiece | undefined => pads.find((p) => p.id === id);
  const ready = unit.length > 0 && row.every((id) => id !== "");

  const tap = (p: MendPiece): void => {
    if (locked) return;
    if (sel !== null) {
      setRow(row.map((id, i) => (i === sel ? p.id : id)));
      announce(`${words.beat} ${sel + 1}: ${p.name}`);
      setSel(null);
      return;
    }
    if (unit.length >= maxUnit) {
      announce(words.full);
      return;
    }
    setUnit([...unit, p.id]);
    announce(`${words.unit}: ${p.name}`);
  };

  const hint = sel !== null ? words.pickPad : unit.length === 0 ? words.pickUnit : words.pickBeat;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mend">
      <div className="md-box" role="group" aria-label={words.unit}>
        <span className="md-loop" aria-hidden="true">
          🔁
        </span>
        <ul className="md-slots">
          {Array.from({ length: maxUnit }, (_, k) => {
            const p = padOf(unit[k] ?? "");
            return (
              <li key={k} className={`md-slot${p === undefined ? " md-slot-empty" : ""}`} aria-label={p === undefined ? undefined : p.name}>
                <span aria-hidden="true">{p?.emoji ?? ""}</span>
              </li>
            );
          })}
        </ul>
        <button type="button" className="md-undo" disabled={locked || unit.length === 0} onClick={() => setUnit(unit.slice(0, -1))}>
          {ui["undo"]}
        </button>
      </div>
      <div className="md-tune" role="group" aria-label={words.row}>
        {row.map((id, i) => {
          const p = padOf(id);
          const ghost = stamp && unit.length > 0 ? padOf(unit[i % unit.length]!) : undefined;
          return (
            <span key={i} style={{ display: "contents" }}>
              {bars > 0 && i > 0 && i % bars === 0 && <span className="md-bar" aria-hidden="true" />}
              <span className="md-col">
                <button
                  type="button"
                  className={`md-beat${p === undefined ? " md-gap" : ""}`}
                  aria-pressed={sel === i}
                  aria-label={`${words.beat} ${i + 1}: ${p?.name ?? words.empty}`}
                  disabled={locked}
                  onClick={() => setSel(sel === i ? null : i)}
                >
                  <span aria-hidden="true">{p?.emoji ?? "?"}</span>
                </button>
                {captions && (
                  <span className="md-name" aria-hidden="true">
                    {p?.name ?? "?"}
                  </span>
                )}
                {stamp && (
                  <span className="md-ghost" aria-hidden="true">
                    {ghost?.emoji ?? ""}
                  </span>
                )}
              </span>
            </span>
          );
        })}
      </div>
      <p className="fg-hint">{hint}</p>
      <div className="md-pads" role="group" aria-label={words.pads}>
        {pads.map((p) => (
          <button key={p.id} type="button" className="md-pad" aria-label={p.name} disabled={locked} onClick={() => tap(p)}>
            <span aria-hidden="true">{p.emoji}</span>
            <small aria-hidden="true">{p.name}</small>
          </button>
        ))}
      </div>
      <div className="md-actions">
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(`${unit.join(".")}|${row.join(".")}`)}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
