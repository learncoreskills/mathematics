import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SpliceGame as Data, SplicePiece } from "./types.js";

const CSS = `
.fg--w-splice .sp-count{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem .9rem;margin:0;padding:.35rem 1rem;border-radius:999px;border:3px solid var(--c2);background:color-mix(in srgb,var(--c2) 22%,white);color:var(--ink);font-weight:800}
.fg--w-splice .sp-count b{font-size:1.5rem;line-height:1}
.fg--w-splice .sp-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:.2rem;font-size:1rem;line-height:1}
.fg--w-splice .sp-card{display:flex;align-items:center;justify-content:center;gap:.4rem;padding:.4rem .8rem;border-radius:20px;border:4px dashed var(--c2);background:#fff;color:var(--ink);font-weight:800}
.fg--w-splice .sp-card span.sp-mini{font-size:1.8rem;line-height:1}
.fg--w-splice .sp-tune{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.3rem;width:min(96vw,560px);padding:.7rem .4rem;margin:0;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-splice .sp-cell{display:flex;align-items:flex-start;gap:.3rem}
.fg--w-splice .sp-col{display:flex;flex-direction:column;align-items:center;gap:.15rem}
.fg--w-splice .sp-beat{min-width:52px;min-height:62px;padding:.2rem;border:3px solid var(--ink);border-bottom-width:6px;border-radius:14px;background:color-mix(in srgb,var(--c1) 12%,white);color:var(--ink);font:inherit;font-size:1.9rem;line-height:1.1;cursor:pointer;display:grid;place-items:center}
.fg--w-splice .sp-beat:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-splice .sp-beat:disabled{cursor:default}
.fg--w-splice .sp-beat[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-6px) scale(1.08);box-shadow:0 6px 0 rgba(0,0,0,.2)}
.fg--w-splice .sp-name{font-size:.7rem;font-weight:800;color:var(--ink)}
.fg--w-splice .sp-slot{min-width:48px;min-height:62px;padding:0;border:3px dashed var(--c1);border-radius:14px;background:color-mix(in srgb,var(--c1) 8%,white);color:var(--c1);font:inherit;font-size:1.6rem;font-weight:900;line-height:1;cursor:pointer;display:grid;place-items:center;animation:fg-pop .25s ease}
.fg--w-splice .sp-slot:hover:not(:disabled){background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-splice .sp-slot:disabled{cursor:default}
.fg--w-splice .sp-beat:focus-visible,.fg--w-splice .sp-slot:focus-visible,.fg--w-splice .sp-pad:focus-visible,.fg--w-splice .sp-tool:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-splice .sp-pads{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-splice .sp-pad{min-width:84px;min-height:84px;padding:.2rem .5rem;border-radius:18px;border:4px solid var(--c1);background:#fff;color:var(--ink);font:inherit;font-size:2.4rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-splice .sp-pad:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-splice .sp-pad:disabled{opacity:.5;cursor:default}
.fg--w-splice .sp-pad[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-6px) scale(1.06)}
.fg--w-splice .sp-pad small{font-size:.8rem;font-weight:800}
.fg--w-splice .sp-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-splice .sp-tool{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-splice .sp-tool:disabled{opacity:.5;cursor:default}
`;

/**
 * Closed-up tune: the tune has no empty box. Find where the loop breaks, then tap a beat and "take out" to remove a
 * stowaway, or tap a sound and then a place to put a fallen beat back. Check once something has been changed.
 */
export function SpliceGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("w-splice", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { row: start, pads, unit, target, captions, counter, words, skin, ui } = scene;
  const [row, setRow] = useState<string[]>(start);
  const [history, setHistory] = useState<string[][]>([]);
  const [beat, setBeat] = useState<number | null>(null);
  const [pad, setPad] = useState<string | null>(null);
  const padOf = (id: string): SplicePiece | undefined => pads.find((p) => p.id === id);

  const commit = (next: string[], say: string): void => {
    setHistory([...history, row]);
    setRow(next);
    setBeat(null);
    setPad(null);
    announce(say);
  };

  const takeOut = (): void => {
    if (beat === null || locked) return;
    commit(
      row.filter((_, i) => i !== beat),
      `${words.takeOut}: ${padOf(row[beat]!)?.name ?? ""}`,
    );
  };

  const putIn = (at: number): void => {
    if (pad === null || locked) return;
    commit([...row.slice(0, at), pad, ...row.slice(at)], `${words.beat} ${at + 1}: ${padOf(pad)?.name ?? ""}`);
  };

  const undo = (): void => {
    const prev = history.at(-1);
    if (prev === undefined || locked) return;
    setRow(prev);
    setHistory(history.slice(0, -1));
    setBeat(null);
    setPad(null);
  };

  const hint = beat !== null ? words.pickBeat : pad !== null ? words.pickPad : words.pickAny;
  const slot = (at: number) => (
    <button key={`slot-${at}`} type="button" className="sp-slot" aria-label={`${words.place} ${at + 1}`} disabled={locked} onClick={() => putIn(at)}>
      <span aria-hidden="true">＋</span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-splice">
      <p className="sp-count">
        <span>{words.target}</span>
        <b>{target}</b>
        <span className="sp-dots" aria-hidden="true">
          {Array.from({ length: target }, (_, i) => (
            <span key={i}>🎵</span>
          ))}
        </span>
        {counter && (
          <span>
            {words.now} <b>{row.length}</b>
          </span>
        )}
      </p>
      {unit.length > 0 && (
        <div className="sp-card" role="group" aria-label={words.unit}>
          <span aria-hidden="true">🔁</span>
          {unit.map((id, i) => (
            <span key={i} className="sp-mini" aria-hidden="true">
              {padOf(id)?.emoji}
            </span>
          ))}
          <span className="sp-name">{words.unit}</span>
        </div>
      )}
      <div className="sp-tune" role="group" aria-label={words.row}>
        {row.map((id, i) => {
          const p = padOf(id);
          return (
            <span key={i} className="sp-cell">
              {pad !== null && slot(i)}
              <span className="sp-col">
                <button
                  type="button"
                  className="sp-beat"
                  aria-pressed={beat === i}
                  aria-label={`${words.beat} ${i + 1}: ${p?.name ?? ""}`}
                  disabled={locked}
                  onClick={() => {
                    setPad(null);
                    setBeat(beat === i ? null : i);
                  }}
                >
                  <span aria-hidden="true">{p?.emoji}</span>
                </button>
                {captions && (
                  <span className="sp-name" aria-hidden="true">
                    {p?.name}
                  </span>
                )}
              </span>
            </span>
          );
        })}
        {pad !== null && slot(row.length)}
      </div>
      <p className="fg-hint">{hint}</p>
      <div className="sp-pads" role="group" aria-label={words.pads}>
        {pads.map((p) => (
          <button
            key={p.id}
            type="button"
            className="sp-pad"
            aria-label={p.name}
            aria-pressed={pad === p.id}
            disabled={locked}
            onClick={() => {
              setBeat(null);
              setPad(pad === p.id ? null : p.id);
            }}
          >
            <span aria-hidden="true">{p.emoji}</span>
            <small aria-hidden="true">{p.name}</small>
          </button>
        ))}
      </div>
      <div className="sp-actions">
        <button type="button" className="sp-tool" disabled={locked || beat === null} onClick={takeOut}>
          {words.takeOut}
        </button>
        <button type="button" className="sp-tool" disabled={locked || history.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || history.length === 0} onClick={() => send(row.join("."))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
