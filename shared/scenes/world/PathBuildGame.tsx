import { useState } from "react";

import { useAnnounce } from "@learncoreskills/activity-ui";
import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { PATH_PIECES, PATH_TOP, judgePath, pathHeight, type PathForm } from "../../world-games/pathbuild.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PathBuildGame as PathBuildData } from "./types.js";

const CSS = `
.fg--w-pathbuild .pb-map{display:block;width:min(96vw,640px);background:#eef8ef;border:4px solid var(--c1);border-radius:18px}
.fg--w-pathbuild .pb-depot{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,640px)}
.fg--w-pathbuild .pb-piece{width:88px;height:88px;padding:4px;border:3px solid var(--c1);border-radius:14px;background:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-pathbuild .pb-piece svg{display:block;width:100%;height:100%}
.fg--w-pathbuild .pb-piece:disabled{opacity:.4;cursor:default}
.fg--w-pathbuild .pb-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-pathbuild .pb-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-pathbuild .pb-undo:disabled{opacity:.5;cursor:default}
`;

const levelY = (h: number): number => 150 - 50 * h;

/** The line of one piece, from (x, y) to 100 units further right (up or down by 50 when it climbs). */
function line(form: PathForm, x: number, y: number): string {
  const end = x + 100;
  const y1 = y - 50 * PATH_PIECES[form].rise;
  switch (form) {
    case "arch":
      return `M ${x} ${y} C ${x + 20} ${y - 55} ${x + 80} ${y - 55} ${end} ${y}`;
    case "dip":
      return `M ${x} ${y} C ${x + 20} ${y + 55} ${x + 80} ${y + 55} ${end} ${y}`;
    case "gentle":
      return `M ${x} ${y} Q ${x + 50} ${y - 44} ${end} ${y}`;
    case "wave":
      return `M ${x} ${y} C ${x + 15} ${y - 45} ${x + 35} ${y - 45} ${x + 50} ${y} C ${x + 65} ${y + 45} ${x + 85} ${y + 45} ${end} ${y}`;
    case "swoopUp":
      return `M ${x} ${y} Q ${x + 15} ${y - 75} ${end} ${y1}`;
    case "swoopDown":
      return `M ${x} ${y} Q ${x + 85} ${y - 25} ${end} ${y1}`;
    default:
      return `M ${x} ${y} L ${end} ${y1}`;
  }
}

function Road({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#4a4f57" strokeWidth={13} />
      <path d={d} stroke="#ffffff" strokeWidth={2} strokeDasharray="7 6" />
    </g>
  );
}

/** Build the Path: lay road pieces one after another, from the house to the lighthouse. */
export function PathBuildGame({ scene, outcome, onAnswer }: SceneRendererProps<PathBuildData>) {
  useGameStyles("w-pathbuild", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [path, setPath] = useState<PathForm[]>([]);
  const { palette, straight, curved, start, goal, words, skin, ui } = scene;
  const total = straight + curved;
  const end = pathHeight(start, path);
  const width = total * 100;

  const lay = (form: PathForm) => {
    setPath([...path, form]);
    announce(`${path.length + 1}: ${words[form]}`);
  };
  const undo = () => {
    setPath(path.slice(0, -1));
    announce(ui["undo"] ?? "");
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pathbuild">
      <svg
        className="pb-map"
        viewBox={`-70 0 ${width + 140} 200`}
        role="img"
        aria-label={`${words.road}: ${words.house}, ${path.length === 0 ? words.empty : path.map((f) => words[f]).join(", ")}. ${words.light}`}
      >
        {Array.from({ length: total }, (_, i) => (
          <rect key={i} x={i * 100 + 3} y={4} width={94} height={192} rx={10} fill="none" stroke="#9bb8a4" strokeWidth={2} strokeDasharray="6 8" />
        ))}
        {path.map((form, i) => (
          <Road key={i} d={line(form, i * 100, levelY(pathHeight(start, path.slice(0, i))))} />
        ))}
        <circle cx={width} cy={levelY(goal)} r={12} fill="#e5484d" />
        <circle cx={0} cy={levelY(start)} r={9} fill="#2f6f4e" />
        <circle cx={path.length * 100} cy={levelY(end)} r={6} fill="#ffd23f" stroke="#4a4f57" strokeWidth={3} />
        <text x={-38} y={levelY(start) + 14} fontSize={42} textAnchor="middle">
          🏠
        </text>
        <text x={width + 40} y={levelY(goal) + 14} fontSize={42} textAnchor="middle">
          🗼
        </text>
      </svg>
      <div className="pb-depot" role="group" aria-label={words.depot}>
        {palette.map((form) => {
          const next = end + PATH_PIECES[form].rise;
          return (
            <button
              key={form}
              type="button"
              className="pb-piece"
              aria-label={words[form]}
              disabled={locked || path.length >= total || next < 0 || next > PATH_TOP}
              onClick={() => lay(form)}
            >
              <svg viewBox="-8 -8 116 116" aria-hidden="true">
                <Road d={line(form, 0, 50 + 25 * PATH_PIECES[form].rise)} />
              </svg>
            </button>
          );
        })}
      </div>
      <div className="pb-actions">
        <button type="button" className="pb-undo" disabled={locked || path.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || path.length < total} onClick={() => send(judgePath(path, scene))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
