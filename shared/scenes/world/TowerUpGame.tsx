import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeDrop, towerThingKey, turnedPose, type TowerPose, type TowerThing } from "../../world-games/towerup.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import { drawn } from "./SlideRampGame.js";
import type { TowerUpGame as TowerUpData } from "./types.js";

const CSS = `
.fg--w-towerup .tu-beach{width:min(94vw,390px);margin:0 auto;padding:8px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 45%,#f6dfa4 45%,#eecb7c);color:#17212b;box-sizing:border-box}
.fg--w-towerup .tu-count{display:block;width:max-content;margin:0 auto 4px;padding:4px 12px;border:3px solid #17212b;border-radius:14px;background:#fff;font-weight:800;font-size:20px}
.fg--w-towerup .tu-site{position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-height:270px;border-bottom:8px solid #b7862f}
.fg--w-towerup .tu-tower{display:block;width:70px;overflow:visible}
.fg--w-towerup .tu-fall{position:absolute;left:50%;bottom:0;width:70px;height:70px;margin-left:-35px;animation:tu-fall 1.3s ease-in both}
.fg--w-towerup .tu-fall>svg,.fg--w-towerup .tu-thing>svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-towerup .tu-undo{display:flex;justify-content:center;min-height:52px;margin:6px 0}
.fg--w-towerup .tu-off{min-width:120px;min-height:48px;border:3px solid #17212b;border-radius:14px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:17px;cursor:pointer}
.fg--w-towerup .tu-shelf{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:6px;padding:6px;border:4px solid #8a5a2b;border-radius:16px;background:#e7c08a}
.fg--w-towerup .tu-cell{display:flex;flex-direction:column;align-items:center;gap:4px}
.fg--w-towerup .tu-thing{width:74px;height:74px;padding:2px;border:3px solid #17212b;border-radius:14px;background:#fff;cursor:pointer}
.fg--w-towerup .tu-turn{width:74px;height:48px;border:3px solid #17212b;border-radius:14px;background:var(--c2);color:#17212b;font-size:26px;font-weight:800;cursor:pointer}
.fg--w-towerup .tu-gap{width:74px;height:74px;border:3px dashed #8a5a2b88;border-radius:14px;box-sizing:border-box}
.fg--w-towerup button:focus-visible{outline:4px solid var(--ink)}
@keyframes tu-fall{0%{transform:translate(0,-220px) rotate(0deg)}45%{transform:translate(0,-160px) rotate(-12deg)}100%{transform:translate(120px,0) rotate(220deg)}}
@media (prefers-reduced-motion:reduce){.fg--w-towerup .tu-fall{animation-duration:1ms}}
`;

/** The drawing of a thing in a pose; a cone on its point is the standing cone turned upside down. */
function shape(t: TowerThing, pose: TowerPose): ReturnType<typeof drawn> {
  const turn = { id: t.id, solid: t.solid, look: t.look, colour: t.colour, pose: "up" as const, test: "ramp" as const };
  if (pose !== "tip") return drawn(turn, pose);
  const up = drawn(turn, "up");
  return { thing: { ...up.thing, angle: 180 }, foot: up.foot, top: up.top };
}

/** One solid sitting on the bottom edge of its box. */
function Pic({ t, pose }: { t: TowerThing; pose: TowerPose }) {
  const { thing, foot } = shape(t, pose);
  return (
    <svg viewBox={`0 ${foot - 80} 100 82`} aria-hidden="true">
      <svg x={0} y={0} width={100} height={100} viewBox="0 0 100 100" overflow="visible">
        <Solid thing={thing} />
      </svg>
    </svg>
  );
}

/** The pieces that stay, each on the flat top of the one below. */
function Tower({ things, poses }: { things: TowerThing[]; poses: (t: TowerThing) => TowerPose }) {
  let level = 0;
  const parts = things.map((t) => {
    const { thing, foot, top } = shape(t, poses(t));
    const y = level - foot;
    level -= foot - (t.solid === "cube" ? 32 : top);
    return (
      <svg key={t.id} x={0} y={y} width={100} height={100} viewBox="0 0 100 100" overflow="visible">
        <Solid thing={thing} />
      </svg>
    );
  });
  // Room above for the top face of a cube.
  const height = 20 - level;
  return (
    <svg className="tu-tower" viewBox={`0 ${level - 16} 100 ${height}`} style={{ height: height * 0.7 }} aria-hidden="true">
      {parts}
    </svg>
  );
}

export function TowerUpGame({ scene, outcome, onAnswer }: SceneRendererProps<TowerUpData>) {
  useGameStyles("w-towerup", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, floors, canTurn, names, words, skin, ui } = scene;
  const [built, setBuilt] = useState<string[]>([]);
  const [changed, setChanged] = useState<Record<string, TowerPose>>({});
  const [fallen, setFallen] = useState<string>();

  const poseOf = (t: TowerThing): TowerPose => changed[t.id] ?? t.pose;
  const find = (id: string): TowerThing => items.find((t) => t.id === id)!;
  const tower = built.map(find);
  const frozen = locked || fallen !== undefined || built.length >= floors;

  const name = (t: TowerThing, pose: TowerPose): string => `${names[towerThingKey(t)] ?? ""}${pose === "any" ? "" : `, ${words[pose]}`}`;
  const count = (n: number): string => `${words.tower}: ${n} ${words.of} ${floors}`;

  const drop = (t: TowerThing): void => {
    if (frozen) return;
    const verdict = judgeDrop(tower[tower.length - 1], { solid: t.solid, pose: poseOf(t) });
    if (verdict !== "holds") {
      setFallen(t.id);
      announce(words.fell);
      send(verdict);
      return;
    }
    const next = [...built, t.id];
    setBuilt(next);
    announce(count(next.length));
    if (next.length === floors) send("right");
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-towerup">
      <div className="tu-beach" role="group" aria-label={words.stage}>
        <span className="tu-count">🏖️ {count(built.length)}</span>
        <div className="tu-site">
          {tower.length > 0 ? <Tower things={tower} poses={poseOf} /> : null}
          {fallen !== undefined ? (
            <span className="tu-fall">
              <Pic t={find(fallen)} pose={poseOf(find(fallen))} />
            </span>
          ) : null}
        </div>
        <div className="tu-undo">
          {built.length > 0 && !frozen ? (
            <button type="button" className="tu-off" onClick={() => setBuilt(built.slice(0, -1))}>
              {ui["undo"]}
            </button>
          ) : null}
        </div>
        <div className="tu-shelf" role="group" aria-label={words.shelf}>
          {items.map((t, i) =>
            built.includes(t.id) || fallen === t.id ? (
              <span key={t.id} className="tu-gap" />
            ) : (
              <span key={t.id} className="tu-cell">
                <button type="button" className="tu-thing" aria-label={`${words.add} ${i + 1}: ${name(t, poseOf(t))}`} disabled={frozen} onClick={() => drop(t)}>
                  <Pic t={t} pose={poseOf(t)} />
                </button>
                {canTurn && (t.solid === "cylinder" || t.solid === "cone") ? (
                  <button
                    type="button"
                    className="tu-turn"
                    aria-label={`${words.turn} ${i + 1}`}
                    disabled={frozen}
                    onClick={() => {
                      const pose = turnedPose(t.solid, poseOf(t));
                      setChanged({ ...changed, [t.id]: pose });
                      announce(name(t, pose));
                    }}
                  >
                    ↻
                  </button>
                ) : null}
              </span>
            ),
          )}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
