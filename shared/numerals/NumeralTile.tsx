import { GLYPH_ADVANCE, GLYPH_HEIGHT, NUMERAL_STROKES, numeralWidth } from "./numeralStrokes.js";

export interface NumeralTileProps {
  /** The numeral text, "0".."20". */
  text: string;
  /** Draw it back to front (a reversed numeral, for "which way round?" questions). No emoji hacks, no text flip. */
  mirrored?: boolean;
  /** Accessible name; absent = decorative (the surrounding control names it). */
  label?: string;
  /** Height in px (default 72). */
  size?: number;
  className?: string;
}

const PAD = 8;

/** The points of each stroke of `text`, offset glyph by glyph, as an SVG `points` string (closed strokes return to the start). */
export function strokePolylines(text: string): string[] {
  return [...text].flatMap((ch, glyph) =>
    (NUMERAL_STROKES[ch] ?? []).map((stroke) =>
      [...stroke.points, ...(stroke.closed === true ? [stroke.points[0]!] : [])]
        .map(([x, y]) => `${(x + glyph * GLYPH_ADVANCE).toString()},${y.toString()}`)
        .join(" "),
    ),
  );
}

/**
 * 079 F3: a numeral drawn from the shared stroke data (the same data the trace scene follows), so a
 * mirrored tile is a true mirror image of the right one. Used by pick-the-right-way and the numeral
 * cards of the compare scene.
 */
export function NumeralTile({ text, mirrored = false, label, size = 72, className }: NumeralTileProps) {
  const viewWidth = numeralWidth(text) + 2 * PAD;
  const viewHeight = GLYPH_HEIGHT + 2 * PAD;
  const transform = mirrored
    ? `translate(${(viewWidth - PAD).toString()} ${PAD.toString()}) scale(-1 1)`
    : `translate(${PAD.toString()} ${PAD.toString()})`;
  return (
    <svg
      className={`numeral-tile${mirrored ? " numeral-tile--mirrored" : ""}${className ? ` ${className}` : ""}`}
      viewBox={`0 0 ${viewWidth.toString()} ${viewHeight.toString()}`}
      width={(size * viewWidth) / viewHeight}
      height={size}
      {...(label !== undefined ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      data-mirrored={mirrored}
    >
      <g transform={transform}>
        {strokePolylines(text).map((points, i) => (
          <polyline key={i} className="numeral-stroke" points={points} />
        ))}
      </g>
    </svg>
  );
}
