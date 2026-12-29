import { useRef, useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { CLIP_STEPS, GAP_MAX_CLIPS, judgeRow, slide, type GapThingKey } from "../../world-games/mindgap.js";
import type { MindGapGame as GapData } from "./types.js";

/** Pixels in a quarter clip: a clip is 48px wide. */
const STEP = 12;

const CSS = `
.fg--w-mindgap .mg-view{max-width:94vw;overflow-x:auto;padding:.6rem;border-radius:18px;border:4px solid var(--c1);background:#cfeaf7;align-self:center}
.fg--w-mindgap .mg-board{position:relative;margin:0 auto;height:112px}
.fg--w-mindgap .mg-thing{position:absolute;top:4px;left:0;height:40px}
.fg--w-mindgap .mg-end{position:absolute;top:0;bottom:0;width:0;border-left:3px dashed #455a64;pointer-events:none}
.fg--w-mindgap .mg-clip{position:absolute;top:52px;box-sizing:border-box;width:48px;height:48px;padding:0;border:2px solid #212121;border-radius:6px;background:rgba(255,255,255,.6);cursor:grab;touch-action:none}
.fg--w-mindgap .mg-clip svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-mindgap .mg-clip[aria-pressed="true"]{background:rgba(255,213,79,.75)}
.fg--w-mindgap .mg-bar,.fg--w-mindgap .mg-tags{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:420px;align-self:center}
.fg--w-mindgap .mg-btn,.fg--w-mindgap .mg-tag{min-width:56px;min-height:52px;padding:0 .7rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:900;cursor:pointer}
.fg--w-mindgap .mg-tag[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--w-mindgap .mg-btn:disabled,.fg--w-mindgap .mg-tag:disabled{opacity:.5;cursor:default}
.fg--w-mindgap .mg-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
`;

/** Each thing drawn from its very left end (x = 0) to its very right end (x = 100). */
const ART: Record<GapThingKey, { d: string; fill: string }> = {
  fish: { d: "M0 20Q22 0 56 9Q74 13 82 18L100 4V36L82 22Q74 27 56 31Q22 40 0 20Z", fill: "#00695c" },
  oar: { d: "M0 8H26V32H0zM26 16H94V24H26zM94 11H100V29H94z", fill: "#8d5524" },
  rope: { d: "M0 9H5V31H0zM5 15H95V25H5zM95 9H100V31H95z", fill: "#795548" },
  plank: { d: "M0 9H100V31H0z", fill: "#6d4c41" },
  ladder: { d: "M0 6H100V12H0zM0 28H100V34H0zM0 12H3V28H0zM24 12H27V28H24zM49 12H52V28H49zM73 12H76V28H73zM97 12H100V28H97z", fill: "#5d4037" },
};

/** A paper clip that fills the whole width of its box, so touching boxes are touching clips. */
const CLIP = (
  <svg viewBox="0 0 48 44" aria-hidden="true" fill="none" stroke="#37474f" strokeWidth="3" strokeLinecap="round">
    <path d="M12 28H33A5 5 0 0 0 33 18H11A8.5 8.5 0 0 0 11 35H33A13 13 0 0 0 33 9H10" />
  </svg>
);

const letter = (i: number): string => String.fromCharCode(65 + i);

/** Mind the Gap: mend a badly laid row of clips, then tag the true length. Answer: the number, or the fault left. */
export function MindGapGame({ scene, outcome, onAnswer }: SceneRendererProps<GapData>) {
  useGameStyles("w-mindgap", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { thing, name, len, board, guides, tags, words, skin, ui } = scene;
  const [clips, setClips] = useState<number[]>(scene.clips);
  const [picked, setPicked] = useState<number | null>(null);
  const [tag, setTag] = useState<number | null>(null);
  const drag = useRef<{ i: number; x: number; at: number } | null>(null);

  const clipName = (i: number): string => `${words.clip} ${letter(i)}`;
  const last = clips[clips.length - 1] ?? 0;
  const canAdd = clips.length < GAP_MAX_CLIPS && last + 2 * CLIP_STEPS <= board;

  const nudge = (i: number, by: number) => {
    if (locked) return;
    setClips((c) => slide(c, i, by, board));
    announce(clipName(i));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mindgap">
      <p className="mg-q">
        {words.worker} {scene.clips.length}
      </p>
      <p className="mg-q">{words.rule}</p>
      <p className="mg-q">{words.how}</p>
      <div className="mg-view">
        <div className="mg-board" role="group" aria-label={words.quay} style={{ width: board * STEP }}>
          <svg
            className="mg-thing"
            role="img"
            aria-label={name}
            style={{ width: len * CLIP_STEPS * STEP }}
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            fill={ART[thing].fill}
          >
            <path d={ART[thing].d} />
          </svg>
          {[0, len * CLIP_STEPS].slice(0, guides).map((at) => (
            <span key={at} className="mg-end" style={{ left: Math.max(0, at * STEP - 1) }} aria-hidden="true" />
          ))}
          {clips.map((at, i) =>
            // The first clip is already at the start of the thing and stays there.
            i === 0 ? (
              <span key={i} className="mg-clip" role="img" aria-label={clipName(i)} style={{ left: 0 }}>
                {CLIP}
              </span>
            ) : (
              <button
                key={i}
                type="button"
                className="mg-clip"
                style={{ left: at * STEP }}
                aria-pressed={picked === i}
                aria-label={clipName(i)}
                onClick={() => setPicked(i)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                  e.preventDefault();
                  setPicked(i);
                  nudge(i, e.key === "ArrowLeft" ? -1 : 1);
                }}
                onPointerDown={(e) => {
                  setPicked(i);
                  drag.current = { i, x: e.clientX, at };
                  if ("setPointerCapture" in e.currentTarget) e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (d === null || d.i !== i) return;
                  const by = d.at + Math.round((e.clientX - d.x) / STEP) - at;
                  if (Number.isFinite(by) && by !== 0) nudge(i, by);
                }}
                onPointerUp={() => {
                  drag.current = null;
                }}
                onPointerCancel={() => {
                  drag.current = null;
                }}
              >
                {CLIP}
              </button>
            ),
          )}
        </div>
      </div>
      <div className="mg-bar">
        <button
          type="button"
          className="mg-btn"
          aria-label={words.left}
          disabled={locked || picked === null}
          onClick={() => {
            if (picked !== null) nudge(picked, -1);
          }}
        >
          ◀
        </button>
        <button
          type="button"
          className="mg-btn"
          aria-label={words.right}
          disabled={locked || picked === null}
          onClick={() => {
            if (picked !== null) nudge(picked, 1);
          }}
        >
          ▶
        </button>
        <button
          type="button"
          className="mg-btn"
          disabled={locked || !canAdd}
          onClick={() => setClips((c) => [...c, (c[c.length - 1] ?? 0) + CLIP_STEPS])}
        >
          {words.add}
        </button>
        <button
          type="button"
          className="mg-btn"
          disabled={locked || clips.length <= 1}
          onClick={() => {
            setClips((c) => c.slice(0, -1));
            if (picked === clips.length - 1) setPicked(null);
          }}
        >
          {words.remove}
        </button>
        <button
          type="button"
          className="mg-btn"
          disabled={locked}
          onClick={() => {
            setClips(scene.clips);
            setPicked(null);
          }}
        >
          {words.reset}
        </button>
      </div>
      <p className="mg-q">{words.tags}</p>
      <div className="mg-tags" role="group" aria-label={words.tags}>
        {Array.from({ length: tags }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="mg-tag"
            disabled={locked}
            aria-pressed={tag === n}
            aria-label={`${words.tag} ${String(n)}`}
            onClick={() => setTag(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || tag === null}
        onClick={() => {
          if (tag !== null) send(judgeRow(clips, len, tag));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
