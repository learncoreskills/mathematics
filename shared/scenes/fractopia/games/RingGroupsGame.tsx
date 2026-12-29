import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { ringAnswer } from "../../../fractopia-games/ringGroups.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { RingGroupsGame as Data } from "./types.js";

const CSS = `
.fg--ring-groups .rg-sand{position:relative;width:100%;max-width:400px;border:4px solid #c99a4b;border-radius:22px;background:#fbe9c0;overflow:hidden;touch-action:none}
.fg--ring-groups .rg-sand svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg--ring-groups .rg-field{position:relative;display:grid;width:100%}
.fg--ring-groups .rg-animal{position:relative;aspect-ratio:1;min-width:48px;min-height:48px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;font-size:1.7rem;cursor:pointer}
.fg--ring-groups .rg-animal[aria-pressed="true"]{border:3px dashed var(--ink);background:#fff}
.fg--ring-groups .rg-animal:disabled{cursor:default}
.fg--ring-groups .rg-badge{position:absolute;right:0;bottom:0;min-width:1.2rem;border-radius:999px;color:#fff;font-size:.8rem;font-weight:900;line-height:1.2rem}
.fg--ring-groups .rg-half{position:absolute;left:0;top:0;font-size:.8rem;line-height:1}
.fg--ring-groups .rg-row{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center}
.fg--ring-groups .rg-btn{min-width:48px;min-height:48px;padding:.3rem .7rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--ring-groups .rg-btn[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--ring-groups .rg-btn:disabled{opacity:.45;cursor:default}
.fg--ring-groups .rg-tag{border:4px solid;border-radius:999px;padding:.1rem .7rem;font-weight:800;background:#fff}
.fg--ring-groups .rg-say{margin:0;font-weight:800;text-align:center}
`;

const COLOURS = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#b45309", "#00695c", "#ad1457", "#4e342e", "#283593", "#37474f"];

/** What the child has done for one of the two shares. */
interface Share {
  rings: number[][];
  said: number | undefined;
}

const empty = (): Share => ({ rings: [], said: undefined });

/** Ring the Groups: ring equal groups of animals for half, then smaller ones for a quarter. */
export function RingGroupsGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("ring-groups", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, mode, animal, spots, columns, max } = scene;
  const [step, setStep] = useState<0 | 1>(0);
  const [shares, setShares] = useState<[Share, Share]>([empty(), empty()]);
  const [picked, setPicked] = useState<number[]>([]);
  const sweeping = useRef<number | null>(null);
  const swept = useRef(false);

  const share = shares[step];
  const ringOf = (i: number): number => share.rings.findIndex((ring) => ring.includes(i));
  const started = picked.length > 0 || share.rings.length > 0;
  // Predict: say the number first, then ring. The other tiers: ring first, then say it.
  const fieldOpen = !locked && (mode !== "predict" || share.said !== undefined);
  const numbersOpen = !locked && (mode === "predict" ? !started : share.rings.length > 0);
  const ready = share.said !== undefined && share.rings.length > 0 && picked.length === 0;

  const update = (next: Share): void => {
    const all: [Share, Share] = [shares[0], shares[1]];
    all[step] = next;
    setShares(all);
  };

  const tap = (i: number): void => {
    if (!fieldOpen) return;
    const ring = ringOf(i);
    if (ring >= 0) {
      update({ ...share, rings: share.rings.filter((_, k) => k !== ring) });
      announce(`${ui["rgRubbed"]} ${ring + 1}`);
      return;
    }
    const next = picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i];
    setPicked(next);
    announce(`${ui["rgPicked"]}: ${next.length}`);
  };

  const draw = (): void => {
    if (!fieldOpen || picked.length === 0 || share.rings.length >= COLOURS.length) return;
    update({ ...share, rings: [...share.rings, picked] });
    setPicked([]);
    announce(mode === "count" ? `${ui["rgRing"]} ${share.rings.length + 1}: ${picked.length}` : `${ui["rgRing"]} ${share.rings.length + 1}`);
  };

  const rubAll = (): void => {
    if (locked) return;
    update(empty());
    setPicked([]);
    announce(`${ui["rgRubAll"]}`);
  };

  const go = (to: 0 | 1): void => {
    if (locked) return;
    setPicked([]);
    setStep(to);
    announce(`${ui[to === 0 ? "rgAskHalf" : "rgAskQuarter"]}`);
  };

  const check = (): void => {
    const [half, quarter] = shares;
    if (!ready || half.said === undefined || quarter.said === undefined) return;
    send(
      ringAnswer(
        half.rings.map((r) => r.length),
        half.said,
        quarter.rings.map((r) => r.length),
        quarter.said,
      ),
    );
  };

  // A finger (or mouse) dragged across the sand picks every free animal it passes.
  const sweep = (e: PointerEvent): void => {
    if (sweeping.current === null || !fieldOpen) return;
    const under = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-animal]");
    if (under == null || !e.currentTarget.contains(under)) return;
    const i = Number(under.getAttribute("data-animal"));
    const first = sweeping.current;
    if (i === first && !swept.current) return;
    swept.current = true;
    setPicked((now) => [first, i].reduce((list, k) => (ringOf(k) >= 0 || list.includes(k) ? list : [...list, k]), now));
  };

  const rows = Math.floor(Math.max(...spots) / columns) + 1;
  const centre = (i: number): string => `${(spots[i]! % columns) + 0.5} ${Math.floor(spots[i]! / columns) + 0.5}`;
  /** A rope round the ring's animals: their centres in turning order, drawn very thick with round corners. */
  const rope = (ring: number[]): string => {
    const at = ring.map((i) => ({ i, x: spots[i]! % columns, y: Math.floor(spots[i]! / columns) }));
    const cx = at.reduce((s, p) => s + p.x, 0) / at.length;
    const cy = at.reduce((s, p) => s + p.y, 0) / at.length;
    const turn = [...at].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    return `M ${turn.map((p) => centre(p.i)).join(" L ")} Z`;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="ring-groups">
      <p className="rg-say">{ui[step === 0 ? "rgAskHalf" : "rgAskQuarter"]}</p>
      <p className="rg-say">{ui["rgTap"]}</p>
      <div
        className="rg-sand"
        style={{ maxWidth: columns * 66 }}
        onPointerMove={sweep}
        onPointerUp={() => (sweeping.current = null)}
        onPointerLeave={() => (sweeping.current = null)}
        onPointerCancel={() => (sweeping.current = null)}
      >
        <svg viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
          {share.rings.map((ring, k) => (
            <path key={k} d={rope(ring)} fill={COLOURS[k]} stroke={COLOURS[k]} strokeWidth={0.86} strokeLinecap="round" strokeLinejoin="round" opacity={0.3} />
          ))}
        </svg>
        <div className="rg-field" style={{ gridTemplateColumns: `repeat(${columns},1fr)`, gridTemplateRows: `repeat(${rows},1fr)` }}>
          {spots.map((spot, i) => {
            const ring = ringOf(i);
            // First tier only: in the quarter step a shell or star remembers which half each animal was in.
            const before = mode === "count" && step === 1 ? shares[0].rings.findIndex((r) => r.includes(i)) : -1;
            return (
              <button
                key={spot}
                type="button"
                className="rg-animal"
                data-animal={i}
                style={{ gridColumn: (spot % columns) + 1, gridRow: Math.floor(spot / columns) + 1 }}
                aria-label={`${ui["rgAnimal"]} ${i + 1}${ring >= 0 ? `, ${ui["rgRing"]} ${ring + 1}` : ""}`}
                aria-pressed={picked.includes(i)}
                disabled={!fieldOpen}
                onPointerDown={(e) => {
                  e.currentTarget.releasePointerCapture?.(e.pointerId);
                  sweeping.current = i;
                  swept.current = false;
                }}
                onClick={(e) => {
                  // The click that ends a sweep is not a tap; a keyboard click (detail 0) always is.
                  const endsSweep = swept.current && e.detail > 0;
                  swept.current = false;
                  if (!endsSweep) tap(i);
                }}
              >
                <span aria-hidden="true">{animal}</span>
                {before >= 0 && (
                  <span className="rg-half" aria-hidden="true">
                    {before === 0 ? "🐚" : "⭐"}
                  </span>
                )}
                {ring >= 0 && (
                  <span className="rg-badge" style={{ background: COLOURS[ring] }} aria-hidden="true">
                    {ring + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="rg-row">
        <button type="button" className="rg-btn" disabled={!fieldOpen || picked.length === 0 || share.rings.length >= COLOURS.length} onClick={draw}>
          ⭕ {ui["rgDraw"]}
        </button>
        <button type="button" className="rg-btn" disabled={locked || (!started && share.said === undefined)} onClick={rubAll}>
          {ui["rgRubAll"]}
        </button>
      </div>
      {mode === "count" && share.rings.length > 0 && (
        <div className="rg-row">
          {share.rings.map((ring, k) => (
            <span key={k} className="rg-tag" style={{ borderColor: COLOURS[k] }}>
              {ui["rgRing"]} {k + 1}: {ring.length}
            </span>
          ))}
        </div>
      )}
      <p className="rg-say">{`${mode === "predict" ? `${ui["rgFirst"]} ` : ""}${ui[step === 0 ? "rgHowHalf" : "rgHowQuarter"]}`}</p>
      <div className="rg-row">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="rg-btn"
            aria-label={`${ui["rgNumber"]} ${n}`}
            aria-pressed={share.said === n}
            disabled={!numbersOpen}
            onClick={() => update({ ...share, said: n })}
          >
            {n}
          </button>
        ))}
      </div>
      {step === 0 ? (
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => go(1)}>
          {ui["rgNext"]}
        </button>
      ) : (
        <div className="rg-row">
          <button type="button" className="rg-btn" disabled={locked} onClick={() => go(0)}>
            ↩ {ui["rgBack"]}
          </button>
          <button type="button" className="fg-go" disabled={locked || !ready} onClick={check}>
            {ui["go"]}
          </button>
        </div>
      )}
      {region}
    </GameShell>
  );
}
