import { useEffect, useRef, useState, type ReactElement } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RewindGame as RewindData } from "./types.js";

const CSS = `
.fg--w-rewind .rw-tape{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.35rem;width:min(96vw,640px);padding:.7rem .5rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-rewind .rw-beat{min-width:46px;min-height:62px;padding:0 .1rem;display:grid;place-items:center;align-content:center;border-radius:14px;background:color-mix(in srgb,var(--c1) 14%,white);font-size:1.8rem;line-height:1.1;transition:transform .15s ease,background .15s ease}
.fg--w-rewind .rw-beat small{font-size:.65rem;font-weight:800;color:var(--ink)}
.fg--w-rewind .rw-lit{transform:scale(1.2);background:var(--c2)}
.fg--w-rewind .rw-torn{padding:0;background:none}
.fg--w-rewind .rw-slot{width:100%;height:100%;min-width:48px;min-height:62px;display:grid;place-items:center;align-content:center;border:3px dashed var(--c2);border-radius:14px;background:color-mix(in srgb,var(--c2) 18%,white);color:var(--ink);font-size:1.8rem;line-height:1.1;cursor:pointer}
.fg--w-rewind .rw-slot small{font-size:.65rem;font-weight:800}
.fg--w-rewind .rw-slot:hover:not(:disabled){transform:translateY(-2px)}
.fg--w-rewind .rw-slot.rw-sel{border-style:solid;border-color:var(--c1);box-shadow:0 0 0 4px color-mix(in srgb,var(--c1) 35%,white)}
.fg--w-rewind .rw-slot.rw-full{border-style:solid;background:color-mix(in srgb,var(--c2) 40%,white);animation:fg-pop .3s ease}
.fg--w-rewind .rw-slot:focus-visible,.fg--w-rewind .rw-pad:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-rewind .rw-ghost{opacity:.55;font-size:1.3rem}
.fg--w-rewind .rw-bar{width:2px;align-self:stretch;background:var(--c1);margin:0 .2rem}
.fg--w-rewind .rw-pads{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center}
.fg--w-rewind .rw-pad{width:88px;height:88px;border-radius:50%;border:4px solid var(--c1);background:#fff;font-size:2.5rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-rewind .rw-pad:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-rewind .rw-pad:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-rewind .rw-pad:disabled{opacity:.5}
.fg--w-rewind .rw-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-rewind .rw-btn{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-rewind .rw-btn:disabled{opacity:.5;cursor:default}
`;

const STEP_MS = 420;
let audio: AudioContext | undefined;

/** A short soft tone for a pad; silent where the browser has no audio. */
function tone(hz: number): void {
  try {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext;
    if (AC === undefined) return;
    audio ??= new AC();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.15, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.3);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.3);
  } catch {
    // No sound: the pictures carry the beat.
  }
}

/** Rewind and play on: mend a rhythm tape that is torn at both ends, before and after the piece that is left. */
export function RewindGame({ scene, outcome, onAnswer }: SceneRendererProps<RewindData>) {
  useGameStyles("w-rewind", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { row, pads, bars, captions, words, skin, ui } = scene;
  const torn = row.filter((id) => id === "").length;
  const before = row.findIndex((id) => id !== "");
  const [fills, setFills] = useState<string[]>(() => Array<string>(torn).fill(""));
  const [sel, setSel] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  const [lit, setLit] = useState(-1);
  const timers = useRef<number[]>([]);
  const padOf = (id: string) => pads.find((p) => p.id === id);
  const full = fills.every((f) => f !== "");

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const play = (): void => {
    timers.current.forEach((t) => window.clearTimeout(t));
    let blank = 0;
    const ids = row.map((id) => (id !== "" ? id : (fills[blank++] ?? "")));
    timers.current = ids.map((id, k) =>
      window.setTimeout(() => {
        setLit(k);
        const p = padOf(id);
        if (p !== undefined) tone(p.tone);
      }, k * STEP_MS),
    );
    timers.current.push(window.setTimeout(() => setLit(-1), ids.length * STEP_MS));
  };

  const place = (id: string, hz: number, name: string): void => {
    if (torn === 0) return;
    tone(hz);
    const next = fills.slice();
    next[sel] = id;
    setFills(next);
    setOrder([...order.filter((i) => i !== sel), sel]);
    for (let step = 1; step <= torn; step++) {
      const j = (sel + step) % torn;
      if (next[j] === "") {
        setSel(j);
        break;
      }
    }
    announce(name);
  };

  const undo = (): void => {
    const last = order[order.length - 1];
    if (last === undefined) return;
    setFills(fills.map((f, i) => (i === last ? "" : f)));
    setOrder(order.slice(0, -1));
    setSel(last);
  };

  let tornAt = -1;
  const cells = row.flatMap((id, k) => {
    const out: ReactElement[] = [];
    if (bars.includes(k)) out.push(<li key={`bar${k}`} className="rw-bar" aria-hidden="true" />);
    const lead = lit === k ? " rw-lit" : "";
    if (id !== "") {
      const p = padOf(id);
      out.push(
        <li key={`b${k}`} className={`rw-beat${lead}`} aria-label={`${words.beat} ${k + 1}: ${p?.name ?? ""}`}>
          <span aria-hidden="true">{p?.emoji}</span>
          {captions ? <small aria-hidden="true">{p?.name}</small> : null}
        </li>,
      );
      return out;
    }
    tornAt += 1;
    const bi = tornAt;
    const p = padOf(fills[bi] ?? "");
    const side = k < before ? words.before : words.after;
    out.push(
      <li key={`b${k}`} className={`rw-beat rw-torn${lead}`}>
        <button
          type="button"
          className={`rw-slot${bi === sel ? " rw-sel" : ""}${p !== undefined ? " rw-full" : ""}`}
          disabled={locked}
          aria-pressed={bi === sel}
          aria-label={`${words.beat} ${k + 1}: ${p?.name ?? words.empty} (${side})`}
          onClick={() => setSel(bi)}
        >
          {p !== undefined ? (
            <>
              <span aria-hidden="true">{p.emoji}</span>
              {captions ? <small aria-hidden="true">{p.name}</small> : null}
            </>
          ) : (
            <span className="rw-ghost" aria-hidden="true">
              {k < before ? "⏪" : "⏩"}
            </span>
          )}
        </button>
      </li>,
    );
    return out;
  });

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-rewind">
      <ol className="rw-tape" aria-label={words.tape}>
        {cells}
      </ol>
      <div className="rw-actions">
        <button type="button" className="rw-btn" disabled={locked} onClick={play}>
          {"🔊 "}
          {words.play}
        </button>
      </div>
      <div className="rw-pads" role="group" aria-label={words.pads}>
        {pads.map((p) => (
          <button key={p.id} type="button" className="rw-pad" disabled={locked} aria-label={p.name} onClick={() => place(p.id, p.tone, p.name)}>
            <span aria-hidden="true">{p.emoji}</span>
          </button>
        ))}
      </div>
      <div className="rw-actions">
        <button type="button" className="rw-btn" disabled={locked || order.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(fills.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
