import { useState } from "react";

import { useAnnounce, useTranslation, type PlainStringKey, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { numeralCompareAnswer } from "./numeralCompareAnswer.js";
import type { NumeralCompareScene as NumeralCompareSceneData } from "./types.js";

import { NumeralTile } from "../numerals/NumeralTile.js";

type Card = NumeralCompareSceneData["cards"][number];

/** The picture buttons of `judge` / `twin` mode: the answer id, an icon (no words needed) and its label key. */
const JUDGE_BUTTONS = [
  { id: "bigger", icon: "⬆️", label: "scene.numeral-compare.bigger" },
  { id: "smaller", icon: "⬇️", label: "scene.numeral-compare.smaller" },
  { id: "same", icon: "🟰", label: "scene.numeral-compare.same" },
] as const;
const TWIN_BUTTONS = [
  { id: "same", icon: "🟰", label: "scene.numeral-compare.sameNumber" },
  { id: "different", icon: "≠", label: "scene.numeral-compare.different" },
] as const;

/** Which kind of mistake a wrong answer is, as an i18n key: a close pair, a pair with zero, or other. */
export function numeralCompareFlaw(scene: NumeralCompareSceneData): string {
  const [a, b] = scene.cards as [Card, Card];
  if (scene.mode === "twin") return "scene.numeral-compare.twinCue";
  if (a.value === 0 || b.value === 0) return "scene.numeral-compare.zero";
  if (Math.abs(a.value - b.value) === 1) return "scene.numeral-compare.close";
  return "scene.numeral-compare.wrong";
}

function Dots({ value }: { value: number }) {
  return (
    <span className="nc2-dots" aria-hidden="true">
      {Array.from({ length: value }, (_, i) => (
        <span key={i} className="nc2-dot" />
      ))}
    </span>
  );
}

function TenFrames({ value }: { value: number }) {
  const frames = Math.max(1, Math.ceil(value / 10));
  return (
    <span className="nc2-frames" aria-hidden="true">
      {Array.from({ length: frames }, (_, f) => (
        <span key={f} className="nc2-frame">
          {Array.from({ length: 10 }, (_, c) => (
            <span key={c} className={`nc2-cell${f * 10 + c < value ? " nc2-cell--on" : ""}`} />
          ))}
        </span>
      ))}
    </span>
  );
}

function MiniLine({ value, max }: { value: number; max: number }) {
  return (
    <span className="nc2-line" aria-hidden="true">
      <span className="nc2-line-axis" />
      <span className="nc2-line-marker" style={{ left: `${((value / Math.max(1, max)) * 100).toFixed(1)}%` }}>
        {value}
      </span>
    </span>
  );
}

/**
 * Numeral cards (079 F7): two big numeral cards drawn from the shared stroke data, with style
 * variants so the child reads the numeral, not the font. `pick` taps the bigger/smaller card;
 * `judge` presses Bigger / Smaller / Same; `twin` presses Same number / Different (look-alike
 * pairs such as 6 and 9). After any answer the quantities appear as dots, ten-frames or a number line.
 */
export function NumeralCompareScene({ scene, outcome, onAnswer }: SceneRendererProps<NumeralCompareSceneData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const [submitted, setSubmitted] = useState<string | null>(null);
  const locked = submitted !== null || outcome !== "pending" || onAnswer === undefined;
  const revealed = outcome !== "pending";
  const right = numeralCompareAnswer(scene);
  const max = Math.max(...scene.cards.map((c) => c.value), 1);

  function answer(id: string) {
    if (locked || onAnswer === undefined) return;
    setSubmitted(id);
    announce(t("scene.numeral-compare.answered"));
    onAnswer(id);
  }

  const buttons = scene.mode === "judge" ? JUDGE_BUTTONS : TWIN_BUTTONS;
  const flaw = outcome === "wrong" ? numeralCompareFlaw(scene) : null;

  return (
    <div className={`scene-numeral-compare nc2--${scene.mode}${outcome === "correct" ? " scene--celebrate" : ""}`} data-mode={scene.mode}>
      <div className="nc2-cards">
        {scene.cards.map((card) => {
          const face = <NumeralTile text={card.text} size={96} />;
          const name = t("scene.numeral-compare.cardAria", { text: card.text });
          const className = `nc2-card nc2-style-${(card.style ?? 0).toString()}${revealed && scene.mode === "pick" && card.id === right ? " nc2-card--right" : ""}${submitted === card.id ? " nc2-card--chosen" : ""}`;
          return (
            <div key={card.id} className="nc2-slot">
              {scene.mode === "pick" ? (
                <button type="button" className={`sk-target ${className}`} aria-label={name} disabled={locked} onClick={() => answer(card.id)}>
                  {face}
                </button>
              ) : (
                <span className={className} role="img" aria-label={name}>
                  {face}
                </span>
              )}
              {revealed && scene.reveal !== undefined && (
                <span className="nc2-reveal" data-reveal={scene.reveal}>
                  {scene.reveal === "dots" && <Dots value={card.value} />}
                  {scene.reveal === "ten-frame" && <TenFrames value={card.value} />}
                  {scene.reveal === "number-line" && <MiniLine value={card.value} max={max} />}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {scene.mode !== "pick" && (
        <div className="nc2-buttons" role="group" aria-label={t("scene.numeral-compare.label")}>
          {buttons.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`sk-target nc2-answer${submitted === b.id ? " nc2-answer--chosen" : ""}`}
              aria-label={t(b.label as PlainStringKey)}
              disabled={locked}
              onClick={() => answer(b.id)}
            >
              <span aria-hidden="true">{b.icon}</span>
            </button>
          ))}
        </div>
      )}
      {flaw !== null && (
        <p className="nc2-flaw" role="status">
          {t(flaw as PlainStringKey)}
        </p>
      )}
      {region}
    </div>
  );
}
