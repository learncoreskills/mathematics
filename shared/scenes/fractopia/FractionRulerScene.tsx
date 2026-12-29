import { useState, type CSSProperties } from "react";

import { useAnnounce, useTranslation, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { useFractionStyles } from "./fractionStyles.js";
import type { FractionRulerScene as FractionRulerData } from "./types.js";

/** Fraction label of tick `i` on a ruler with `den` ticks per whole: "0", "1", "3/4", or a mixed "1 1/2". */
export function tickLabel(i: number, den: number): string {
  const whole = Math.floor(i / den);
  const rest = i % den;
  if (rest === 0) return String(whole);
  return whole === 0 ? `${rest}/${den}` : `${whole} ${rest}/${den}`;
}

/**
 * Fraction ruler (Fractopia): a line from 0 to `max` with a tick every 1/`den` and a character that
 * hops along it. `show` parks the character on `marker`; `place` taps a tick to hop there, then Done
 * submits the tick index (0..max*den).
 */
export function FractionRulerScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<FractionRulerData>) {
  useFractionStyles();
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const answering = scene.mode === "place" && onAnswer !== undefined;
  const [pos, setPos] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const locked = sent || outcome !== "pending";
  const total = scene.max * scene.den;
  const at = scene.mode === "place" ? (pos ?? 0) : (scene.marker ?? 0);
  const labels = scene.labels ?? "wholes";
  const style = { "--minw": `${Math.max(320, (total + 1) * 38)}px` } as CSSProperties;

  return (
    <div className={`frac frac-ruler-scene${outcome === "correct" && !reducedMotion ? " frac--celebrate" : ""}`} data-mode={scene.mode}>
      <div className="frac-ruler">
        <div className="frac-line" style={style}>
          <span className="frac-axis" />
          <span className="frac-pal" style={{ left: `${(at / total) * 100}%` }} aria-hidden="true">
            {scene.emoji ?? "🐰"}
          </span>
          {Array.from({ length: total + 1 }, (_, i) => {
            const isWhole = i % scene.den === 0;
            const showLabel = labels === "all" || (labels === "wholes" && isWhole);
            const pos100 = { left: `${(i / total) * 100}%`, "--th": isWhole ? "26px" : "16px" } as CSSProperties;
            const label = showLabel ? <span>{tickLabel(i, scene.den)}</span> : null;
            return answering ? (
              <button
                key={i}
                type="button"
                className={`frac-tick${pos === i ? " sel" : ""}`}
                style={pos100}
                disabled={locked}
                aria-pressed={pos === i}
                aria-label={tickLabel(i, scene.den)}
                onClick={() => {
                  setPos(i);
                  announce(tickLabel(i, scene.den));
                }}
              >
                {label}
              </button>
            ) : (
              <span key={i} className="frac-tick" style={pos100}>
                {label}
              </span>
            );
          })}
        </div>
      </div>
      {answering && (
        <button
          type="button"
          className="frac-done"
          disabled={locked || pos === null}
          onClick={() => {
            if (pos === null) return;
            setSent(true);
            onAnswer?.(String(pos));
          }}
        >
          {t("scene.fraction.done")}
        </button>
      )}
      {region}
    </div>
  );
}
