import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CubeThing, CubeThingKey } from "../../world-games/cubecount.js";
import type { CubeCountGame as CubeData } from "./types.js";

/** One cube's side in pixels: every cube is the same, and they touch. */
const SIDE = 48;

const CSS = `
.fg--w-cubecount .cc-view{max-width:94vw;overflow-x:auto;padding:.6rem;border-radius:18px;border:4px solid var(--c1);background:#eef6fb;align-self:center}
.fg--w-cubecount .cc-quay{position:relative;margin:0 auto}
.fg--w-cubecount .cc-lane{position:relative;height:52px}
.fg--w-cubecount .cc-thing{position:absolute;top:6px;height:40px}
.fg--w-cubecount .cc-end{position:absolute;top:0;bottom:0;width:0;border-left:3px dashed #455a64;pointer-events:none}
.fg--w-cubecount .cc-row{display:flex}
.fg--w-cubecount .cc-cube{box-sizing:border-box;flex:none;width:48px;height:48px;padding:0;border:2px solid #212121;background:#90caf9;cursor:pointer;font-size:1.5rem;font-weight:900;color:#212121}
.fg--w-cubecount .cc-cube:nth-child(even){background:#ffcc80}
.fg--w-cubecount .cc-cube[aria-pressed="true"]{box-shadow:inset 0 0 0 6px #212121}
.fg--w-cubecount .cc-tags{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:420px;align-self:center}
.fg--w-cubecount .cc-tag{min-width:56px;min-height:52px;border:4px solid var(--c1);border-radius:8px 18px 18px 8px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-cubecount .cc-tag[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--w-cubecount .cc-tag:disabled{opacity:.6;cursor:default}
.fg--w-cubecount .cc-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
`;

/** Each thing drawn from its very left end (x = 0) to its very right end (x = 100). */
const ART: Record<CubeThingKey, { d: string; fill: string }> = {
  pencil: { d: "M0 20L12 6H100V34H12Z", fill: "#f9a825" },
  oar: { d: "M0 8H26V32H0zM26 16H94V24H26zM94 11H100V29H94z", fill: "#8d5524" },
  rope: { d: "M0 9H5V31H0zM5 15H95V25H5zM95 9H100V31H95z", fill: "#a1887f" },
  plank: { d: "M0 9H100V31H0z", fill: "#6d4c41" },
  eel: { d: "M0 20Q8 4 20 12Q40 22 60 12Q82 6 100 20Q82 24 60 28Q40 36 20 28Q8 36 0 20Z", fill: "#2e7d32" },
};

const letter = (i: number): string => String.fromCharCode(65 + i);

/** Count the Cubes: mark the cubes beside a thing, count them, and hang the length tag on it. Answer: the number. */
export function CubeCountGame({ scene, outcome, onAnswer }: SceneRendererProps<CubeData>) {
  useGameStyles("w-cubecount", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { row, things, guides, tags, words, skin, ui } = scene;
  const [marked, setMarked] = useState<number[]>([]);
  const [tag, setTag] = useState<number | null>(null);

  const lane = (t: CubeThing | undefined) =>
    t ? (
      <div className="cc-lane" aria-hidden="true">
        <svg
          className="cc-thing"
          style={{ left: t.start * SIDE, width: t.len * SIDE }}
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          fill={ART[t.id].fill}
        >
          <path d={ART[t.id].d} />
        </svg>
      </div>
    ) : null;

  const cubeName = (i: number): string => {
    const beside = things.filter((t) => i >= t.start && i < t.start + t.len).map((t) => t.by);
    return `${words.cube} ${letter(i)}: ${beside.length > 0 ? beside.join(", ") : words.off}`;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cubecount">
      <div className="cc-view" role="group" aria-label={words.quay}>
        <div className="cc-quay" style={{ width: row * SIDE }}>
          {lane(things[0])}
          <div className="cc-row">
            {Array.from({ length: row }, (_, i) => (
              <button
                key={i}
                type="button"
                className="cc-cube"
                aria-pressed={marked.includes(i)}
                aria-label={cubeName(i)}
                onClick={() => {
                  setMarked((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]));
                  announce(cubeName(i));
                }}
              >
                {marked.includes(i) ? "✓" : ""}
              </button>
            ))}
          </div>
          {lane(things[1])}
          {guides
            ? things.flatMap((t) =>
                [t.start, t.start + t.len].map((at) => (
                  <span key={`${t.id}-${at}`} className="cc-end" style={{ left: at * SIDE - 1 }} aria-hidden="true" />
                )),
              )
            : null}
        </div>
      </div>
      <p className="cc-q">{words.tags}</p>
      <div className="cc-tags" role="group" aria-label={words.tags}>
        {Array.from({ length: tags }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="cc-tag"
            disabled={locked}
            aria-pressed={tag === n}
            aria-label={`${words.tag} ${n}`}
            onClick={() => setTag(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || tag === null} onClick={() => send(String(tag))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
