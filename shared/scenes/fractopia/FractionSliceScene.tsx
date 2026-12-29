import { useState, type CSSProperties } from "react";

import { useAnnounce, useTranslation, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { sliceBoundaries } from "./fractionAnswers.js";
import { useFractionStyles } from "./fractionStyles.js";
import type { FractionSliceScene as FractionSliceData } from "./types.js";

const R = 92;
const point = (frac: number): [number, number] => {
  const a = frac * 2 * Math.PI - Math.PI / 2;
  return [100 + R * Math.cos(a), 100 + R * Math.sin(a)];
};
const slicePath = (a: number, b: number): string => {
  if (b - a >= 0.9999) return `M100,${100 - R} A${R},${R} 0 1 1 99.99,${100 - R} Z`;
  const [x0, y0] = point(a);
  const [x1, y1] = point(b);
  return `M100,100 L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
};

/**
 * Pizza slicer (Fractopia). `show` is a picture; `shade` taps slices to colour them and presses Done
 * (answer = how many are coloured); `cut` steps the number of equal cuts with − / + and presses Done
 * (answer = the number of parts). A pizza is a circle, a bar is chocolate: same maths, different land.
 */
export function FractionSliceScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<FractionSliceData>) {
  useFractionStyles();
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const answering = scene.mode !== "show" && onAnswer !== undefined;
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [cutParts, setCutParts] = useState(Math.max(1, scene.parts));
  const [sent, setSent] = useState(false);
  const locked = sent || outcome !== "pending";
  const wholes = Math.max(1, scene.wholes ?? 1);
  const parts = scene.mode === "cut" ? cutParts : scene.parts;
  const bounds = sliceBoundaries(parts, scene.mode === "cut" ? undefined : scene.cuts);
  const count = bounds.length - 1;
  const shaded = new Set(scene.mode === "shade" ? picked : (scene.shaded ?? []));
  const tappable = answering && scene.mode === "shade";

  function toggle(i: number) {
    if (locked) return;
    const next = new Set(picked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setPicked(next);
    announce(`${next.size}/${count}`);
  }
  function done() {
    if (locked || onAnswer === undefined) return;
    setSent(true);
    onAnswer(String(scene.mode === "cut" ? cutParts : picked.size));
  }

  const sliceLabel = (i: number) => `${t("scene.fraction.slice")} ${i + 1}`;
  const wholesView = Array.from({ length: wholes }, (_, w) => {
    const offset = w * count;
    if (scene.shape === "pizza") {
      return (
        <svg key={w} className="frac-pizza" viewBox="0 0 200 200" role="img" aria-label={`${shaded.size}/${count}`}>
          {Array.from({ length: count }, (_, i) => {
            const on = shaded.has(offset + i);
            const body = <path className={`sl${on ? " sl--on" : ""}`} d={slicePath(bounds[i]!, bounds[i + 1]!)} />;
            const mid = point((bounds[i]! + bounds[i + 1]!) / 2);
            const deco = on && scene.emoji !== undefined && (
              <text x={(100 + (mid[0] - 100) * 0.62).toFixed(1)} y={(100 + (mid[1] - 100) * 0.62 + 8).toFixed(1)} fontSize="22" textAnchor="middle">
                {scene.emoji}
              </text>
            );
            return tappable ? (
              <g
                key={i}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={sliceLabel(offset + i)}
                onClick={() => toggle(offset + i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(offset + i);
                  }
                }}
              >
                {body}
                {deco}
              </g>
            ) : (
              <g key={i}>
                {body}
                {deco}
              </g>
            );
          })}
          <circle className="crust" cx="100" cy="100" r={R} />
        </svg>
      );
    }
    return (
      <div key={w} className="frac-bar" role="img" aria-label={`${shaded.size}/${count}`}>
        {Array.from({ length: count }, (_, i) => {
          const on = shaded.has(offset + i);
          const style = { "--w": bounds[i + 1]! - bounds[i]! } as CSSProperties;
          const mark = on && scene.emoji !== undefined ? <span className="frac-emoji">{scene.emoji}</span> : null;
          return tappable ? (
            <button key={i} type="button" style={style} className={on ? "sl--on" : ""} aria-pressed={on} aria-label={sliceLabel(offset + i)} onClick={() => toggle(offset + i)}>
              {mark}
            </button>
          ) : (
            <span key={i} style={style} className={on ? "sl--on" : ""}>
              {mark}
            </span>
          );
        })}
      </div>
    );
  });

  return (
    <div className={`frac frac-slice${outcome === "correct" && !reducedMotion ? " frac--celebrate" : ""}`} data-mode={scene.mode}>
      <div className="frac-wholes">{wholesView}</div>
      {answering && scene.mode === "cut" && (
        <div className="frac-stepper" role="group">
          <button type="button" className="frac-step" disabled={locked || cutParts <= 1} aria-label={t("scene.fraction.fewer")} onClick={() => setCutParts((n) => n - 1)}>
            −
          </button>
          <output aria-live="polite">{cutParts}</output>
          <button type="button" className="frac-step" disabled={locked || cutParts >= 12} aria-label={t("scene.fraction.more")} onClick={() => setCutParts((n) => n + 1)}>
            +
          </button>
        </div>
      )}
      {answering && (
        <button type="button" className="frac-done" disabled={locked || (scene.mode === "shade" && picked.size === 0)} onClick={done}>
          {t("scene.fraction.done")}
        </button>
      )}
      {region}
    </div>
  );
}
