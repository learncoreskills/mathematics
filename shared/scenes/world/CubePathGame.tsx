import { useRef, useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { CUBE_STEPS, PATH_MAX_CUBES, judgePath, landing, type PathThingKey } from "../../world-games/cubepath.js";
import type { CubePathGame as PathData } from "./types.js";

/** Pixels in a quarter cube: a cube is 48px wide. */
const STEP = 12;

const CSS = `
.fg--w-cubepath .cp-view{max-width:94vw;overflow-x:auto;padding:.6rem;border-radius:18px;border:4px solid var(--c1);background:#cfeaf7;align-self:center}
.fg--w-cubepath .cp-board{position:relative;margin:0 auto;height:112px}
.fg--w-cubepath .cp-thing{position:absolute;top:4px;height:40px}
.fg--w-cubepath .cp-end{position:absolute;top:0;bottom:0;width:0;border-left:3px dashed #455a64;pointer-events:none}
.fg--w-cubepath .cp-cube{position:absolute;top:52px;box-sizing:border-box;width:48px;height:48px;padding:0;border:2px solid #212121;background:#ffb74d;opacity:.82;cursor:grab;touch-action:none}
.fg--w-cubepath .cp-cube[aria-pressed="true"]{box-shadow:inset 0 0 0 5px #ffffff}
.fg--w-cubepath .cp-bar,.fg--w-cubepath .cp-tags{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:420px;align-self:center}
.fg--w-cubepath .cp-btn,.fg--w-cubepath .cp-tag{min-width:56px;min-height:52px;padding:0 .7rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:900;cursor:pointer}
.fg--w-cubepath .cp-tag[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--w-cubepath .cp-btn:disabled,.fg--w-cubepath .cp-tag:disabled{opacity:.5;cursor:default}
.fg--w-cubepath .cp-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
`;

/** Each thing drawn from its very left end (x = 0) to its very right end (x = 100). */
const ART: Record<PathThingKey, { d: string; fill: string }> = {
  fish: { d: "M0 20Q22 0 56 9Q74 13 82 18L100 4V36L82 22Q74 27 56 31Q22 40 0 20Z", fill: "#00695c" },
  oar: { d: "M0 8H26V32H0zM26 16H94V24H26zM94 11H100V29H94z", fill: "#8d5524" },
  rope: { d: "M0 9H5V31H0zM5 15H95V25H5zM95 9H100V31H95z", fill: "#795548" },
  plank: { d: "M0 9H100V31H0z", fill: "#6d4c41" },
  ladder: { d: "M0 6H100V12H0zM0 28H100V34H0zM0 12H3V28H0zM24 12H27V28H24zM49 12H52V28H49zM73 12H76V28H73zM97 12H100V28H97z", fill: "#5d4037" },
};

const letter = (i: number): string => String.fromCharCode(65 + i);

/** Cube Path: lay cubes end to end along a thing, then tag the path. Answer: the number, or the fault in the path. */
export function CubePathGame({ scene, outcome, onAnswer }: SceneRendererProps<PathData>) {
  useGameStyles("w-cubepath", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { thing, name, start, len, board, guides, tags, words, skin, ui } = scene;
  const [cubes, setCubes] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [tag, setTag] = useState<number | null>(null);
  const drag = useRef<{ i: number; x: number; at: number } | null>(null);

  const cubeName = (i: number): string => `${words.cube} ${letter(i)}`;

  const place = (i: number, to: number) => {
    if (locked) return;
    const at = Math.min(board - CUBE_STEPS, Math.max(0, to));
    setCubes((c) => c.map((old, j) => (j === i ? at : old)));
    announce(`${cubeName(i)}: ${String(at)}`);
  };

  const nudge = (i: number, by: number) => {
    const at = cubes[i];
    if (at !== undefined) place(i, at + by);
  };

  const take = () => {
    setCubes((c) => [...c, landing(c, scene)]);
    setPicked(cubes.length);
    announce(cubeName(cubes.length));
  };

  const putBack = () => {
    if (picked === null) return;
    setCubes((c) => c.filter((_, j) => j !== picked));
    setPicked(null);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cubepath">
      <p className="cp-q">{words.rule}</p>
      <div className="cp-view">
        <div className="cp-board" role="group" aria-label={words.quay} style={{ width: board * STEP }}>
          <svg
            className="cp-thing"
            role="img"
            aria-label={name}
            style={{ left: start * STEP, width: len * CUBE_STEPS * STEP }}
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            fill={ART[thing].fill}
          >
            <path d={ART[thing].d} />
          </svg>
          {[start, start + len * CUBE_STEPS].slice(0, guides).map((at) => (
            <span key={at} className="cp-end" style={{ left: at * STEP - 1 }} aria-hidden="true" />
          ))}
          {cubes.map((at, i) => (
            <button
              key={i}
              type="button"
              className="cp-cube"
              style={{ left: at * STEP }}
              aria-pressed={picked === i}
              aria-label={cubeName(i)}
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
                const moved = Math.round((e.clientX - d.x) / STEP);
                if (Number.isFinite(moved) && d.at + moved !== at) place(i, d.at + moved);
              }}
              onPointerUp={() => {
                drag.current = null;
              }}
              onPointerCancel={() => {
                drag.current = null;
              }}
            />
          ))}
        </div>
      </div>
      <div className="cp-bar">
        <button type="button" className="cp-btn" disabled={locked || cubes.length >= PATH_MAX_CUBES} onClick={take}>
          {words.take}
        </button>
        <button
          type="button"
          className="cp-btn"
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
          className="cp-btn"
          aria-label={words.right}
          disabled={locked || picked === null}
          onClick={() => {
            if (picked !== null) nudge(picked, 1);
          }}
        >
          ▶
        </button>
        <button type="button" className="cp-btn" disabled={locked || picked === null} onClick={putBack}>
          {words.back}
        </button>
      </div>
      <p className="cp-q">{words.tags}</p>
      <div className="cp-tags" role="group" aria-label={words.tags}>
        {Array.from({ length: tags }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="cp-tag"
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
        disabled={locked || tag === null || cubes.length === 0}
        onClick={() => {
          if (tag !== null) send(judgePath(cubes, start, len, tag));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
