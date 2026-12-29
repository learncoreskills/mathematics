import { useMemo, useState } from "react";

import { useAnnounce, useTranslation, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GLYPH_HEIGHT, numeralCheckpoints, numeralTraceMatches, numeralWidth } from "../numerals/numeralStrokes.js";
import { strokePolylines } from "../numerals/NumeralTile.js";
import type { NumeralTraceScene as NumeralTraceSceneData } from "./types.js";

const PAD = 14;

/** The hint a wrong tap earns: the next dot starts a new stroke ("lift your pencil") or just came next. */
export function traceFlaw(startsStroke: boolean): string {
  return startsStroke ? "scene.numeral-trace.newStroke" : "scene.numeral-trace.order";
}

/**
 * Numeral tracing (079 F3): the numeral is drawn as a dotted guide; its numbered start dots and the
 * points along each stroke are >=44px buttons the child taps in stroke order (tap, Enter or Space).
 * The right trace submits `c1,c2,...`. A tap out of order submits at once, and a ghost then shows the
 * right path with its numbers (drawn at once under reduced motion).
 */
export function NumeralTraceScene({ scene, outcome, reducedMotion, onAnswer }: SceneRendererProps<NumeralTraceSceneData>) {
  const { t } = useTranslation();
  const { announce, region } = useAnnounce();
  const points = useMemo(() => numeralCheckpoints(scene.text), [scene.text]);
  const lines = useMemo(() => strokePolylines(scene.text), [scene.text]);
  const [tapped, setTapped] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<string | null>(null);
  /** The tap that broke the order, and whether the point it should have been starts a stroke. */
  const [miss, setMiss] = useState<{ id: string; startsStroke: boolean } | null>(null);
  const locked = submitted !== null || outcome === "correct" || onAnswer === undefined;
  const width = numeralWidth(scene.text) + 2 * PAD;
  const height = GLYPH_HEIGHT + 2 * PAD;
  const next = points[tapped.length];

  function press(id: string) {
    if (locked || tapped.includes(id) || onAnswer === undefined) return;
    const order = [...tapped, id];
    if (id !== next?.id) {
      setMiss({ id, startsStroke: next?.start === true });
      setSubmitted(order.join(","));
      onAnswer(order.join(","));
      return;
    }
    setTapped(order);
    announce(t("scene.numeral-trace.progress", { n: order.length, total: points.length }));
    if (order.length === points.length) {
      setSubmitted(order.join(","));
      onAnswer(order.join(","));
    }
  }

  const wrong = submitted !== null && !numeralTraceMatches(submitted, scene.text);
  const ghost = wrong || outcome === "wrong";
  const flaw = wrong && miss !== null ? traceFlaw(miss.startsStroke) : null;

  return (
    <div
      className={`scene-numeral-trace${outcome === "correct" ? " scene--celebrate" : ""}${reducedMotion ? " nt--still" : ""}`}
      data-text={scene.text}
    >
      <div className="nt-board" style={{ aspectRatio: `${width.toString()} / ${height.toString()}` }}>
        <svg className="nt-guide" viewBox={`0 0 ${width.toString()} ${height.toString()}`} aria-hidden="true">
          <g transform={`translate(${PAD.toString()} ${PAD.toString()})`}>
            {lines.map((pts, i) => (
              <polyline key={i} className={`nt-path${ghost ? " nt-path--ghost" : ""}`} points={pts} />
            ))}
          </g>
        </svg>
        {points.map((p, i) => {
          const missed = miss?.id === p.id;
          const done = tapped.includes(p.id);
          const isNext = !locked && p.id === next?.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`sk-target nt-dot${p.start ? " nt-dot--start" : ""}${done ? " nt-dot--done" : ""}${missed ? " nt-dot--miss" : ""}${isNext ? " nt-dot--next" : ""}`}
              style={{
                left: `${(((p.x + PAD) / width) * 100).toFixed(2)}%`,
                top: `${(((p.y + PAD) / height) * 100).toFixed(2)}%`,
              }}
              aria-label={p.start ? t("scene.numeral-trace.startAria", { n: p.stroke }) : t("scene.numeral-trace.pointAria", { n: i + 1 })}
              aria-pressed={done}
              disabled={locked}
              onClick={() => press(p.id)}
            >
              <span aria-hidden="true">{p.start ? p.stroke : ghost ? i + 1 : ""}</span>
            </button>
          );
        })}
      </div>
      {flaw !== null && (
        <p className="nt-flaw" role="status">
          {t(flaw)}
        </p>
      )}
      {region}
    </div>
  );
}
