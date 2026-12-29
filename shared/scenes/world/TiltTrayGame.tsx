import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeTray, rolls, trayThingKey, turned, type TrayPose, type TrayThing } from "../../world-games/tilttray.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import { drawn } from "./SlideRampGame.js";
import type { TiltTrayGame as TiltTrayData } from "./types.js";

const CSS = `
.fg--w-tilttray .tt-beach{width:min(94vw,390px);margin:0 auto;padding:8px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 30%,#f6dfa4 30%,#eecb7c);color:#17212b;box-sizing:border-box}
.fg--w-tilttray .tt-sign{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.fg--w-tilttray .tt-sign span{padding:6px 10px;border:3px solid #17212b;border-radius:14px;background:#fff;font-weight:800;font-size:18px}
.fg--w-tilttray .tt-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:4px;min-height:84px}
.fg--w-tilttray .tt-tray{padding:6px 4px;border:6px solid #8a5a2b;border-radius:14px;background:#e7c08a;transition:transform .5s}
.fg--w-tilttray .tt-tray[data-tilt]{transform:rotate(5deg)}
.fg--w-tilttray .tt-cell{display:flex;flex-direction:column;align-items:center;gap:2px}
.fg--w-tilttray .tt-thing{width:70px;height:70px;padding:2px;border:3px solid #17212b;border-radius:14px;background:#fff;cursor:pointer}
.fg--w-tilttray .tt-thing svg,.fg--w-tilttray .tt-pic svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-tilttray .tt-turn{width:56px;height:48px;border:3px solid #17212b;border-radius:14px;background:var(--c2);color:#17212b;font-size:26px;font-weight:800;cursor:pointer}
.fg--w-tilttray .tt-gap{width:70px;height:70px;border:3px dashed #8a5a2b55;border-radius:14px;box-sizing:border-box}
.fg--w-tilttray .tt-pic{display:block;width:60px;height:60px}
.fg--w-tilttray .tt-roll{animation:tt-roll 1s ease-in both}
.fg--w-tilttray .tt-tower{display:block;width:84px;margin:0 auto}
.fg--w-tilttray .tt-basket{margin:14px auto 8px;padding:4px;width:92%;min-height:76px;border:4px solid #7c4a1e;border-radius:8px 8px 36px 36px;background:repeating-linear-gradient(45deg,#d9a45b,#d9a45b 8px,#c8904f 8px,#c8904f 16px);box-sizing:border-box}
.fg--w-tilttray .tt-go{display:flex;justify-content:center;margin:8px 0}
.fg--w-tilttray button:focus-visible{outline:4px solid var(--ink)}
@keyframes tt-roll{from{transform:translateY(-110px) rotate(-360deg)}to{transform:translateY(0) rotate(0deg)}}
@media (prefers-reduced-motion:reduce){.fg--w-tilttray .tt-roll{animation:none}.fg--w-tilttray .tt-tray{transition:none}}
`;

const shape = (t: TrayThing, pose: TrayPose): ReturnType<typeof drawn> => drawn({ id: t.id, solid: t.solid, look: t.look, colour: t.colour, pose, test: "ramp" }, pose);

/** One solid sitting on the bottom edge of its box. */
function Pic({ t, pose }: { t: TrayThing; pose: TrayPose }) {
  const { thing, foot } = shape(t, pose);
  return (
    <svg viewBox={`0 ${foot - 80} 100 82`} aria-hidden="true">
      <svg x={0} y={0} width={100} height={100} viewBox="0 0 100 100" overflow="visible">
        <Solid thing={thing} />
      </svg>
    </svg>
  );
}

/** The things that stayed, stacked one on the flat top of the other. */
function Tower({ things, poses }: { things: TrayThing[]; poses: (t: TrayThing) => TrayPose }) {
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
  return (
    <svg className="tt-tower" viewBox={`0 ${level - 16} 100 ${18 - level}`} style={{ height: (18 - level) * 0.84 }} aria-hidden="true">
      {parts}
    </svg>
  );
}

export function TiltTrayGame({ scene, outcome, onAnswer }: SceneRendererProps<TiltTrayData>) {
  useGameStyles("w-tilttray", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, roll, stay, canTurn, names, words, skin, ui } = scene;
  const [loaded, setLoaded] = useState<string[]>([]);
  const [changed, setChanged] = useState<Record<string, TrayPose>>({});
  const [tilted, setTilted] = useState(false);

  const poseOf = (t: TrayThing): TrayPose => changed[t.id] ?? t.pose;
  const onTray = loaded.map((id) => items.find((t) => t.id === id)!);
  const now = onTray.map((t) => ({ ...t, pose: poseOf(t) }));
  const gone = now.filter(rolls);
  const kept = now.filter((t) => !rolls(t));
  const frozen = locked || tilted;

  const describe = (t: TrayThing): string => {
    const pose = poseOf(t);
    return `${items.indexOf(t) + 1}: ${names[trayThingKey(t)] ?? ""}${pose === "any" ? "" : `, ${words[pose]}`}`;
  };
  const tilt = (): void => {
    if (frozen || loaded.length === 0) return;
    setTilted(true);
    announce(`${words.rolled}: ${gone.length}. ${words.stayed}: ${kept.length}.`);
    send(judgeTray(now, roll, stay));
  };
  const right = tilted && judgeTray(now, roll, stay) === "right";

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tilttray">
      <div className="tt-beach" role="group" aria-label={words.stage}>
        <div className="tt-sign">
          <span>
            🧺 {words.roll}: {tilted ? `${gone.length} ${words.of} ${roll}` : roll}
          </span>
          {stay > 0 ? (
            <span>
              🏗️ {words.stay}: {tilted ? `${kept.length} ${words.of} ${stay}` : stay}
            </span>
          ) : null}
        </div>
        <div className="tt-row tt-tray" role="group" aria-label={words.tray} data-tilt={tilted || undefined}>
          {right && kept.length > 0 ? (
            <Tower things={kept} poses={poseOf} />
          ) : tilted ? (
            kept.map((t) => (
              <span key={t.id} className="tt-pic">
                <Pic t={t} pose={t.pose} />
              </span>
            ))
          ) : (
            onTray.map((t) => (
              <span key={t.id} className="tt-cell">
                <button
                  type="button"
                  className="tt-thing"
                  aria-label={`${words.off} ${describe(t)}`}
                  disabled={locked}
                  onClick={() => setLoaded(loaded.filter((id) => id !== t.id))}
                >
                  <Pic t={t} pose={poseOf(t)} />
                </button>
                {canTurn ? (
                  <button
                    type="button"
                    className="tt-turn"
                    aria-label={`${words.turn} ${items.indexOf(t) + 1}`}
                    disabled={locked}
                    onClick={() => {
                      const pose = turned(poseOf(t));
                      setChanged({ ...changed, [t.id]: pose });
                      announce(`${names[trayThingKey(t)] ?? ""}${pose === "any" ? "" : `, ${words[pose]}`}`);
                    }}
                  >
                    ↻
                  </button>
                ) : null}
              </span>
            ))
          )}
        </div>
        <div className="tt-row tt-basket" role="group" aria-label={words.basket}>
          {tilted
            ? gone.map((t) => (
                <span key={t.id} className="tt-pic tt-roll">
                  <Pic t={t} pose={t.pose} />
                </span>
              ))
            : null}
        </div>
        <div className="tt-go">
          <button type="button" className="fg-go" disabled={frozen || loaded.length === 0} onClick={tilt}>
            {words.tilt}
          </button>
        </div>
        <div className="tt-row" role="group" aria-label={words.shelf}>
          {items.map((t) =>
            loaded.includes(t.id) ? (
              <span key={t.id} className="tt-gap" />
            ) : (
              <button key={t.id} type="button" className="tt-thing" aria-label={`${words.add} ${describe(t)}`} disabled={frozen} onClick={() => setLoaded([...loaded, t.id])}>
                <Pic t={t} pose={poseOf(t)} />
              </button>
            ),
          )}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
