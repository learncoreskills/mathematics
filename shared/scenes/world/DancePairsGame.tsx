import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { DANCE_SPOTS, judgeDance } from "../../world-games/dancepairs.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DancePairsGame as DancePairsData } from "./types.js";

const CSS = `
.fg--w-dancepairs .dp-card{display:flex;gap:1.2rem;justify-content:center;flex-wrap:wrap;margin:0;padding:.4rem 1rem;border:3px solid var(--c1);border-radius:14px;background:#fff;font-size:1.3rem;font-weight:900}
.fg--w-dancepairs .dp-edge{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;width:min(94vw,360px);min-height:84px;padding:14px 4px}
.fg--w-dancepairs .dp-floor{display:flex;justify-content:center;gap:4px;width:min(96vw,380px);padding:10px 4px;border-radius:20px;background:var(--c2);border:3px solid var(--c1)}
.fg--w-dancepairs .dp-spot{display:flex;flex-direction:column;align-items:center;flex:1 1 0;min-width:0;padding:4px 0;border-radius:999px;border:3px dashed var(--c1);background:#fff}
.fg--w-dancepairs .dp-spot[data-full="true"]{border-style:solid;background:#ffe27a}
.fg--w-dancepairs .dp-link{width:6px;height:10px;background:#d9d4ee}
.fg--w-dancepairs .dp-spot[data-full="true"] .dp-link{background:var(--ink)}
.fg--w-dancepairs button.dp-dancer,.fg--w-dancepairs button.dp-free{width:52px;height:52px;padding:0;border-radius:50%;font-size:1.9rem;line-height:1;cursor:pointer}
.fg--w-dancepairs button.dp-dancer{border:3px solid transparent;background:transparent;touch-action:none}
.fg--w-dancepairs button.dp-dancer[aria-pressed="true"]{border-color:var(--c1);background:#ffe27a}
.fg--w-dancepairs button.dp-free{border:2px dotted var(--ink);background:transparent}
.fg--w-dancepairs .dp-ask{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;width:min(96vw,420px)}
.fg--w-dancepairs .dp-ask p{margin:0;width:100%;text-align:center;font-weight:800}
.fg--w-dancepairs button.dp-pick{min-width:48px;min-height:48px;padding:.2rem .6rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-dancepairs button.dp-pick[aria-pressed="true"]{background:#ffe27a;border-color:var(--ink)}
.fg--w-dancepairs button:disabled{cursor:default;opacity:.5}
.fg--w-dancepairs .dp-floor button.dp-dancer:disabled{opacity:1}
`;

const NUMBERS = Array.from({ length: DANCE_SPOTS * 2 }, (_, i) => i + 1);

export function DancePairsGame({ scene, outcome, onAnswer }: SceneRendererProps<DancePairsData>) {
  useGameStyles("w-dancepairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, n, face, nudge, words, skin, ui } = scene;
  // Which dancer stands in each place; places 2k and 2k+1 make spot k.
  const [places, setPlaces] = useState<(number | null)[]>(() => Array<number | null>(DANCE_SPOTS * 2).fill(null));
  const [chosen, setChosen] = useState<number | null>(null);
  const [saidPairs, setSaidPairs] = useState<number | null>(null);
  const [saidAlone, setSaidAlone] = useState<boolean | null>(null);
  const [saidTotal, setSaidTotal] = useState<number | null>(null);
  const from = useRef<[number, number] | null>(null);

  const waiting = Array.from({ length: n }, (_, i) => i).filter((i) => !places.includes(i));
  const current = chosen !== null && waiting.includes(chosen) ? chosen : (waiting[0] ?? null);
  const spots = Array.from({ length: DANCE_SPOTS }, (_, k) => [places[2 * k] ?? null, places[2 * k + 1] ?? null] as const);
  const full = spots.filter(([a, b]) => a !== null && b !== null).length;
  const alone = spots.filter(([a, b]) => (a === null) !== (b === null)).length;
  // Pairing is finished when at most one dancer is without a partner.
  const paired = n - 2 * full <= 1;
  const nameOf = (i: number) => `${words.dancer} ${String(i + 1)}`;

  const put = (dancer: number, at: number) => {
    if (locked || places[at] !== null) return;
    setPlaces(places.map((d, i) => (i === at ? dancer : d)));
    setChosen(null);
    announce(`${nameOf(dancer)}: ${words.spot} ${String(Math.floor(at / 2) + 1)}`);
  };
  const takeOut = (dancer: number) => {
    setPlaces(places.map((d) => (d === dancer ? null : d)));
    setChosen(dancer);
    announce(`${nameOf(dancer)}: ${words.waiting}`);
  };
  const reply = (extra: { saidPairs?: number; saidAlone?: boolean; saidTotal?: number }) => send(judgeDance(scene, { pairs: full, alone, ...extra }));

  const drag = (dancer: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      from.current = [e.clientX, e.clientY];
      if ("setPointerCapture" in HTMLElement.prototype) e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const start = from.current;
      from.current = null;
      if (start === null || Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 12) return;
      const spot = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-spot]")?.getAttribute("data-spot");
      if (spot === null || spot === undefined) return;
      const at = [2 * Number(spot), 2 * Number(spot) + 1].find((i) => places[i] === null);
      if (at !== undefined) put(dancer, at);
    },
  });

  const toggle = (name: string, shown: string, on: boolean, set: () => void) => (
    <button key={name} type="button" className="dp-pick" aria-label={name} aria-pressed={on} disabled={locked} onClick={set}>
      {shown}
    </button>
  );
  const ready = mode === "count" ? paired && saidPairs !== null && saidAlone !== null : full + alone > 0 && saidTotal !== null;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dancepairs">
      {mode === "build" ? (
        <div className="dp-card" role="group" aria-label={words.card}>
          <span>
            {scene.pairs} × 👯 {words.cardPairs}
          </span>
          <span>
            {scene.left} × 🧍 {words.cardAlone}
          </span>
        </div>
      ) : null}
      <div className="dp-edge" role="group" aria-label={words.waiting}>
        {waiting.map((i) => (
          <button
            key={i}
            type="button"
            className="dp-dancer"
            style={{ transform: `translateY(${String(nudge[i] ?? 0)}px)` }}
            aria-label={nameOf(i)}
            aria-pressed={current === i}
            disabled={locked}
            onClick={() => setChosen(i)}
            {...drag(i)}
          >
            <span aria-hidden="true">{face}</span>
          </button>
        ))}
      </div>
      <div className="dp-floor" role="group" aria-label={words.floor}>
        {spots.map((pair, k) => (
          <div key={k} className="dp-spot" data-spot={k} data-full={pair[0] !== null && pair[1] !== null}>
            {pair.map((dancer, side) => {
              const name = `${words.spot} ${String(k + 1)}, ${words.place} ${String(side + 1)}`;
              return (
                <span key={side} style={{ display: "contents" }}>
                  {side === 1 ? <span className="dp-link" aria-hidden="true" /> : null}
                  {dancer === null ? (
                    <button
                      type="button"
                      className="dp-free"
                      aria-label={name}
                      disabled={locked || current === null}
                      onClick={() => {
                        if (current !== null) put(current, 2 * k + side);
                      }}
                    />
                  ) : (
                    <button type="button" className="dp-dancer" aria-label={`${name}: ${nameOf(dancer)}`} disabled={locked} onClick={() => takeOut(dancer)}>
                      <span aria-hidden="true">{face}</span>
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {mode === "judge" ? (
        <div className="dp-ask" role="group" aria-label={words.anyAlone}>
          {[true, false].map((yes) => {
            const label = yes ? words.yesAlone : words.noAlone;
            return (
              <button key={String(yes)} type="button" className="dp-pick" aria-label={label} disabled={locked || !paired} onClick={() => reply({ saidAlone: yes })}>
                <span aria-hidden="true">{yes ? "🧍" : "👯"} </span>
                {label}
              </button>
            );
          })}
        </div>
      ) : null}
      {mode === "count" ? (
        <>
          <div className="dp-ask" role="group" aria-label={words.howMany}>
            <p aria-hidden="true">{words.howMany}</p>
            {NUMBERS.map((v) => toggle(`${words.pairsName} ${String(v)}`, String(v), saidPairs === v, () => setSaidPairs(v)))}
          </div>
          <div className="dp-ask" role="group" aria-label={words.anyAlone}>
            <p aria-hidden="true">{words.anyAlone}</p>
            {toggle(words.yes, `🧍 ${words.yes}`, saidAlone === true, () => setSaidAlone(true))}
            {toggle(words.no, `👯 ${words.no}`, saidAlone === false, () => setSaidAlone(false))}
          </div>
        </>
      ) : null}
      {mode === "build" ? (
        <div className="dp-ask" role="group" aria-label={words.total}>
          <p aria-hidden="true">{words.total}</p>
          {NUMBERS.map((v) => toggle(`${words.totalName} ${String(v)}`, String(v), saidTotal === v, () => setSaidTotal(v)))}
        </div>
      ) : null}
      {mode === "judge" ? null : (
        <button
          type="button"
          className="fg-go"
          aria-label={words.check}
          disabled={locked || !ready}
          onClick={() =>
            reply({
              ...(saidPairs !== null && { saidPairs }),
              ...(saidAlone !== null && { saidAlone }),
              ...(saidTotal !== null && { saidTotal }),
            })
          }
        >
          ✔ {words.check}
        </button>
      )}
      {region}
    </GameShell>
  );
}
