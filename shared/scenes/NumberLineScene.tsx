import { useState, type CSSProperties } from "react";

import { useAnnounce, useTranslation, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { NumberLineScene as NumberLineSceneData } from "./types.js";


const WIDTH = 600;
const HEIGHT = 140;
const PAD_X = 36;
const LINE_Y = 92;
const ARC_PEAK_Y = 38;
/** Ticks beyond this are skipped (labels would collide) — scenes are expected to be a small window. */
const MAX_TICKS = 30;
const HOP_STAGGER_MS = 350;

/**
 * A number line with the known values marked and joined by hop arcs that draw themselves in
 * turn, a frog sitting on the last known value, and a "?" bubble on the unknown. Once feedback
 * shows, the "?" turns into the value — and on a correct answer the frog hops onto it.
 */
export function NumberLineScene(props: SceneRendererProps<NumberLineSceneData>) {
  if (props.scene.hop !== undefined) return <NumberLineHop {...props} />;
  return <NumberLineDrawing {...props} />;
}

/**
 * +1 / -1 hop mode (079 F8): one button hops the frog a single tick forward (or back) from the last
 * marked value; the hop is drawn as an arc, and the answer controls unlock after it.
 */
function NumberLineHop(props: SceneRendererProps<NumberLineSceneData>) {
  const { scene, outcome } = props;
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [hopped, setHopped] = useState(false);
  const forward = scene.hop === 1;
  const last = scene.marked[scene.marked.length - 1];
  const target = last === undefined ? undefined : last + scene.step * (forward ? 1 : -1);
  const inRange = target !== undefined && target >= scene.min && target <= scene.max;
  const rest: NumberLineSceneData = { ...scene };
  delete rest.hop;
  const shown: NumberLineSceneData = hopped && target !== undefined ? { ...rest, marked: [...scene.marked, target] } : rest;

  function press() {
    if (hopped || !inRange || outcome !== "pending") return;
    setHopped(true);
    announce(t(forward ? "scene.numberLine.hoppedOn" : "scene.numberLine.hoppedBack"));
    props.onReady?.();
  }

  return (
    <div className="scene-number-line-hop">
      <NumberLineDrawing {...props} scene={shown} />
      <button type="button" className="sk-target nl-hop-button" disabled={hopped || !inRange || outcome !== "pending"} onClick={press}>
        <span aria-hidden="true">{forward ? "+1" : "−1"}</span>
        <span className="counters-step-label">{t(forward ? "scene.numberLine.hopOn" : "scene.numberLine.hopBack")}</span>
      </button>
      {region}
    </div>
  );
}

function NumberLineDrawing({
  scene,
  outcome,
  reducedMotion,
}: SceneRendererProps<NumberLineSceneData>) {
  const span = scene.max - scene.min || 1;
  const x = (v: number) => PAD_X + ((v - scene.min) / span) * (WIDTH - 2 * PAD_X);

  const ticks: number[] = [];
  if (scene.step > 0) {
    for (let v = scene.min; v <= scene.max && ticks.length < MAX_TICKS; v += scene.step)
      ticks.push(v);
  }
  const marked = new Set(scene.marked);
  const hops = scene.marked.slice(1).map((to, i) => ({ from: scene.marked[i]!, to }));
  const last = scene.marked[scene.marked.length - 1];
  const revealed = outcome !== "pending";
  const frogHops = outcome === "correct" && scene.unknown !== undefined && last !== undefined;
  const frogStyle = {
    "--hop-dx": `${frogHops ? (x(scene.unknown!) - x(last!)).toString() : "0"}px`,
  } as CSSProperties;

  return (
    <svg
      className={`scene-number-line${reducedMotion ? "" : " scene-number-line--animated"}`}
      viewBox={`0 0 ${WIDTH.toString()} ${HEIGHT.toString()}`}
      aria-hidden="true"
    >
      <line className="nl-axis" x1={PAD_X - 16} x2={WIDTH - PAD_X + 16} y1={LINE_Y} y2={LINE_Y} />
      {hops.map(({ from, to }, i) => (
        <path
          key={`${from.toString()}-${to.toString()}`}
          className="nl-hop"
          pathLength={1}
          d={`M ${x(from).toString()} ${LINE_Y.toString()} Q ${((x(from) + x(to)) / 2).toString()} ${ARC_PEAK_Y.toString()} ${x(to).toString()} ${LINE_Y.toString()}`}
          style={{ animationDelay: `${(i * HOP_STAGGER_MS).toString()}ms` }}
        />
      ))}
      {last !== undefined && scene.unknown !== undefined && (
        <path
          className="nl-hop nl-hop--next"
          d={`M ${x(last).toString()} ${LINE_Y.toString()} Q ${((x(last) + x(scene.unknown)) / 2).toString()} ${ARC_PEAK_Y.toString()} ${x(scene.unknown).toString()} ${LINE_Y.toString()}`}
        />
      )}
      {ticks.map((v) => {
        const isUnknown = v === scene.unknown;
        return (
          <g key={v} className={`nl-tick${marked.has(v) ? " nl-tick--marked" : ""}`}>
            <line x1={x(v)} x2={x(v)} y1={LINE_Y - 8} y2={LINE_Y + 8} />
            {isUnknown ? (
              <g className={`nl-unknown${revealed ? ` nl-unknown--${outcome}` : ""}`}>
                <circle cx={x(v)} cy={LINE_Y + 30} r={20} />
                <text x={x(v)} y={LINE_Y + 37} textAnchor="middle">
                  {revealed ? v : "?"}
                </text>
              </g>
            ) : (
              <text x={x(v)} y={LINE_Y + 36} textAnchor="middle">
                {v}
              </text>
            )}
          </g>
        );
      })}
      {last !== undefined && (
        <g className={`nl-frog${frogHops ? " nl-frog--hop" : ""}`} style={frogStyle}>
          <text x={x(last)} y={LINE_Y - 6} textAnchor="middle">
            🐸
          </text>
        </g>
      )}
    </svg>
  );
}
