import { useState } from "react";

import { Art, DoneButton, parseArtKey, useAnnounce, useTranslation, type PlainStringKey, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { OrdinalQueueScene as OrdinalQueueSceneData } from "./types.js";


/** Largest place that has an ordinal badge key (`ordinal.short.1` .. `ordinal.short.10`). */
const MAX_ORDINAL = 10;

/**
 * Which kind of mistake a wrong place is, as an i18n key: next door to the right one (a count that
 * is off by one), the right place counted from the wrong end (the START flag was ignored), or other.
 */
export function ordinalQueueFlaw(scene: OrdinalQueueSceneData, answer: string): string | null {
  const n = Number(answer);
  const total = scene.glyphs.length;
  if (n === scene.target) return null;
  if (Math.abs(n - scene.target) === 1) return "scene.ordinal-queue.neighbour";
  if (n === total - scene.target + 1) return "scene.ordinal-queue.wrongEnd";
  return "scene.ordinal-queue.wrong";
}

function Glyph({ glyph }: { glyph: string }) {
  return parseArtKey(glyph) !== null ? <Art art={glyph} size={40} decorative /> : <span aria-hidden="true">{glyph}</span>;
}

/**
 * "Which one is Nth?" (079 F6): objects in a queue that leaves a START flag, left to right, right to
 * left, top to bottom or bottom to top. `pick` submits the tapped place at once; `colour` colours the
 * tapped object (tap again to change) and Done submits. The answer is the place counted from START.
 */
export function OrdinalQueueScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<OrdinalQueueSceneData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [chosen, setChosen] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;
  const total = scene.glyphs.length;

  function submit(place: number) {
    if (locked || onAnswer === undefined) return;
    setSubmitted(String(place));
    onAnswer(String(place));
  }

  function press(place: number) {
    if (locked) return;
    if (scene.mode === "pick") {
      setChosen(place);
      submit(place);
      return;
    }
    const next = chosen === place ? null : place;
    setChosen(next);
    announce(next === null ? t("scene.ordinal-queue.uncoloured") : t("scene.ordinal-queue.coloured"));
  }

  const flaw = outcome === "wrong" && submitted !== null ? ordinalQueueFlaw(scene, submitted) : null;
  const badge = (place: number) => (place <= MAX_ORDINAL ? t(`ordinal.short.${place.toString()}` as PlainStringKey) : String(place));

  return (
    <div
      className={`scene-ordinal-queue oq--${scene.direction}${reducedMotion ? " oq--still" : ""}${outcome === "correct" ? " scene--celebrate" : ""}`}
      data-direction={scene.direction}
      data-target={scene.target}
    >
      <div className="oq-row">
        <span className="oq-start" role="img" aria-label={t("scene.ordinal-queue.startAria")}>
          <span aria-hidden="true">🚩</span>
          <span className="oq-start-text" aria-hidden="true">
            {t("scene.ordinal-queue.start")}
          </span>
        </span>
        {scene.glyphs.map((glyph, i) => {
          const place = i + 1;
          const isChosen = chosen === place;
          const reveal = outcome !== "pending" && place === scene.target;
          return (
            <span key={i} className="oq-cell">
              <button
                type="button"
                className={`sk-target oq-item${isChosen ? " oq-item--chosen" : ""}${reveal ? " oq-item--target" : ""}`}
                aria-label={t("scene.tap.objectAria", { n: place, total })}
                aria-pressed={isChosen}
                disabled={locked}
                onClick={() => press(place)}
              >
                <Glyph glyph={glyph} />
              </button>
              {scene.badges === true && (
                <span className="oq-badge" aria-hidden="true">
                  {badge(place)}
                </span>
              )}
            </span>
          );
        })}
      </div>
      {scene.mode === "colour" && (
        <div className="oq-actions">
          <DoneButton onClick={() => chosen !== null && submit(chosen)} disabled={locked || chosen === null}>
            {t("scene.button.done")}
          </DoneButton>
        </div>
      )}
      {flaw !== null && (
        <p className="oq-flaw" role="status">
          {t(flaw as PlainStringKey)}
        </p>
      )}
      {region}
    </div>
  );
}
