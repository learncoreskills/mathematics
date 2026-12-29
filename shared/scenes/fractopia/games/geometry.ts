export const R = 92;

export const pointAt = (frac: number): [number, number] => {
  const a = frac * 2 * Math.PI - Math.PI / 2;
  return [100 + R * Math.cos(a), 100 + R * Math.sin(a)];
};

/** SVG path of the pizza wedge between two turns (0..1) of the circle. */
export function wedge(a: number, b: number): string {
  if (b - a >= 0.9999) return `M100,${100 - R} A${R},${R} 0 1 1 99.99,${100 - R} Z`;
  const [x0, y0] = pointAt(a);
  const [x1, y1] = pointAt(b);
  return `M100,100 L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
}

/** Wedge centre, pulled towards the middle by `k`. */
export function wedgeMid(a: number, b: number, k = 0.62): [number, number] {
  const [x, y] = pointAt((a + b) / 2);
  return [100 + (x - 100) * k, 100 + (y - 100) * k];
}
