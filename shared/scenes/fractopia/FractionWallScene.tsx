import { useState } from "react";

import { useAnnounce, useTranslation, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { compareAnswer } from "./fractionAnswers.js";
import { useFractionStyles } from "./fractionStyles.js";
import type { FractionWallScene as FractionWallData } from "./types.js";

/**
 * Fraction wall (Fractopia): bars split into equal bricks, one bar per denominator, lined up so equal
 * fractions sit above each other. `show` is a picture (two tones for "this + that"); `match` fills a
 * row up to a source fraction (answer = bricks filled); `compare` taps the bigger / smaller of two bars.
 */
export function FractionWallScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<FractionWallData>) {
  useFractionStyles();
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [filled, setFilled] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const locked = sent || outcome !== "pending";
  const answering = onAnswer !== undefined && (scene.mode === "match" || scene.mode === "compare");
  const a = new Set(scene.groupA ?? []);
  const b = new Set(scene.groupB ?? []);

  if (scene.mode === "compare") {
    const pair = scene.compare ?? [];
    const right = compareAnswer(scene);
    return (
      <div className={`frac frac-compare${outcome === "correct" && !reducedMotion ? " frac--celebrate" : ""}`} data-mode="compare">
        <div className="frac-cmp" role="group">
          {pair.map((f, idx) => {
            const id = idx === 0 ? "a" : "b";
            const revealed = outcome !== "pending";
            return (
              <button
                key={id}
                type="button"
                className={`frac-cmpbar${revealed && id === right ? " right" : ""}`}
                disabled={locked || !answering}
                aria-label={`${f.n}/${f.d}`}
                onClick={() => {
                  setChosen(id);
                  setSent(true);
                  onAnswer?.(id);
                }}
              >
                <span className="lbl" aria-hidden="true">
                  <sup>{f.n}</sup>⁄<sub>{f.d}</sub>
                </span>
                <span className="bar" aria-hidden="true">
                  {Array.from({ length: f.d }, (_, i) => (
                    <i key={i} className={i < f.n ? "on" : ""} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {chosen !== null && region}
      </div>
    );
  }

  const answerRow = scene.answerRow;
  const source = scene.source;
  return (
    <div className={`frac frac-wall-scene${outcome === "correct" && !reducedMotion ? " frac--celebrate" : ""}`} data-mode={scene.mode}>
      <div className="frac-wall" role="group">
        {scene.rows.map((d, r) => (
          <div key={d} className={`frac-row r${r % 6}`}>
            <span className="rl" aria-hidden="true">
              1/{d}
            </span>
            {Array.from({ length: d }, (_, i) => {
              const id = `${d}:${i}`;
              const tone =
                scene.mode === "match" && source !== undefined
                  ? d === source.d && i < source.n
                    ? " a"
                    : d === answerRow && i < filled
                      ? " b"
                      : ""
                  : a.has(id)
                    ? " a"
                    : b.has(id)
                      ? " b"
                      : "";
              const tappable = answering && scene.mode === "match" && d === answerRow && !locked;
              return tappable ? (
                <button
                  key={i}
                  type="button"
                  className={`frac-brick${tone}`}
                  aria-label={`${i + 1}/${d}`}
                  onClick={() => {
                    setFilled(i + 1);
                    announce(`${i + 1}/${d}`);
                  }}
                >
                  {d <= 12 ? `1/${d}` : null}
                </button>
              ) : (
                <span key={i} className={`frac-brick${tone}`}>
                  {d <= 12 ? `1/${d}` : null}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {answering && scene.mode === "match" && (
        <button
          type="button"
          className="frac-done"
          disabled={locked || filled === 0}
          onClick={() => {
            setSent(true);
            onAnswer?.(String(filled));
          }}
        >
          {t("scene.fraction.done")}
        </button>
      )}
      {region}
    </div>
  );
}
