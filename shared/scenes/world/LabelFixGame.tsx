import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeShelf, type ShopSolid, type ShopThing } from "../../world-games/labelfix.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LabelFixGame as LabelFixData } from "./types.js";

const CSS = `
.fg--w-labelfix .lf-shelf{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,640px);padding:.6rem;border-radius:18px;border:4px solid var(--c1);border-bottom-width:12px;background:#f4ead2;list-style:none;margin:0}
.fg--w-labelfix .lf-item{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-labelfix .lf-thing{width:108px;height:108px}
.fg--w-labelfix .lf-tag,.fg--w-labelfix .lf-name{display:flex;align-items:center;justify-content:center;gap:.3rem;min-width:108px;min-height:56px;padding:.2rem .6rem;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-labelfix .lf-tag[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 3px 6px rgba(0,0,0,.25)}
.fg--w-labelfix .lf-names{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-labelfix .lf-icon{width:34px;height:34px}
.fg--w-labelfix button:disabled{opacity:.55;cursor:default}
`;

const LINE = { stroke: "#23384a", strokeWidth: 2, strokeLinejoin: "round" as const };

/** A box seen from the front, a little from above and from the right. */
function box(x: number, y: number, w: number, h: number, dx: number, dy: number, fill: string): ReactNode {
  const top = `${x},${y} ${x + dx},${y - dy} ${x + w + dx},${y - dy} ${x + w},${y}`;
  const side = `${x + w},${y} ${x + w + dx},${y - dy} ${x + w + dx},${y + h - dy} ${x + w},${y + h}`;
  return (
    <g {...LINE}>
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <polygon points={top} fill={fill} />
      <polygon points={top} fill="#fff" opacity=".4" />
      <polygon points={side} fill={fill} />
      <polygon points={side} fill="#000" opacity=".25" />
    </g>
  );
}

const can = (fill: string): ReactNode => (
  <g {...LINE}>
    <path d="M24,24V78A26,10 0 0 0 76,78V24Z" fill={fill} />
    <ellipse cx="50" cy="24" rx="26" ry="10" fill={fill} />
    <ellipse cx="50" cy="24" rx="26" ry="10" fill="#fff" opacity=".4" />
  </g>
);

const cone = (fill: string): ReactNode => <path d="M20,78L50,10L80,78A30,11 0 0 1 20,78Z" fill={fill} {...LINE} />;

const ball = (fill: string): ReactNode => (
  <g>
    <circle cx="50" cy="50" r="38" fill={fill} {...LINE} />
    <ellipse cx="36" cy="34" rx="11" ry="7" fill="#fff" opacity=".6" transform="rotate(-35 36 34)" />
  </g>
);

const pyramid = (fill: string): ReactNode => (
  <g {...LINE}>
    <polygon points="50,12 10,70 58,90" fill={fill} />
    <polygon points="50,12 58,90 92,66" fill={fill} />
    <polygon points="50,12 58,90 92,66" fill="#000" opacity=".25" />
  </g>
);

const PLAIN = "#9db4c8";
/** The bare solid, drawn on the name buttons. */
const SOLID_ART: Record<ShopSolid, ReactNode> = {
  cube: box(18, 36, 46, 46, 20, 18, PLAIN),
  cuboid: box(8, 46, 66, 30, 18, 16, PLAIN),
  sphere: ball(PLAIN),
  cylinder: can(PLAIN),
  cone: cone(PLAIN),
  pyramid: pyramid(PLAIN),
};

const THING_ART: Record<ShopThing, ReactNode> = {
  ball: (
    <g>
      {ball("#fff")}
      <path d="M50,38L62,47L57,61H43L38,47ZM50,38V14M62,47L85,40M57,61L70,81M43,61L30,81M38,47L15,40" fill="#23384a" {...LINE} />
    </g>
  ),
  orange: (
    <g>
      {ball("#f28c1b")}
      <path d="M50,13Q62,0 74,10Q62,22 50,13Z" fill="#2e7d32" {...LINE} />
    </g>
  ),
  marble: (
    <g>
      {ball("#3f8fd2")}
      <path d="M24,62Q40,30 56,52T80,40" fill="none" stroke="#f6d34a" strokeWidth="8" strokeLinecap="round" />
    </g>
  ),
  die: (
    <g>
      {box(18, 36, 46, 46, 20, 18, "#fdfdfd")}
      <path d="M29,47h.1M41,59h.1M53,71h.1M46,27h.1M75,47h.1M75,61h.1" fill="none" stroke="#23384a" strokeWidth="8" strokeLinecap="round" />
    </g>
  ),
  gift: (
    <g>
      {box(18, 36, 46, 46, 20, 18, "#c0392b")}
      <path d="M41,82V36L61,18M18,59H64L84,41" fill="none" stroke="#f6d34a" strokeWidth="6" />
    </g>
  ),
  block: (
    <g>
      {box(18, 36, 46, 46, 20, 18, "#e2b36b")}
      <text x="41" y="71" textAnchor="middle" fontSize="32" fontWeight="800" fill="#23384a">
        A
      </text>
    </g>
  ),
  cereal: (
    <g>
      {box(24, 22, 38, 72, 16, 14, "#f6c945")}
      <path d="M30,62H56Q54,80 43,80T30,62Z" fill="#c0392b" {...LINE} />
    </g>
  ),
  brick: (
    <g>
      {box(8, 48, 66, 28, 18, 16, "#b5533c")}
      <path d="M28,40h10M54,40h10" fill="none" stroke="#5a2316" strokeWidth="6" strokeLinecap="round" />
    </g>
  ),
  book: (
    <g>
      {box(8, 60, 64, 18, 22, 20, "#2f6db0")}
      <path d="M11,65H72M11,69H72M11,73H72" fill="none" stroke="#fff" strokeWidth="2" />
    </g>
  ),
  can: (
    <g>
      {can("#b8c2cc")}
      <path d="M24,40A26,10 0 0 0 76,40V66A26,10 0 0 1 24,66Z" fill="#c0392b" {...LINE} />
    </g>
  ),
  drum: (
    <g>
      {can("#2e7d32")}
      <path d="M24,34L33,82L42,40L50,87L58,40L67,82L76,34" fill="none" stroke="#f6d34a" strokeWidth="3" />
    </g>
  ),
  candle: (
    <g>
      {can("#f3e3b5")}
      <path d="M50,24V16" fill="none" {...LINE} />
      <path d="M50,1Q60,12 50,17Q40,12 50,1Z" fill="#f28c1b" {...LINE} />
    </g>
  ),
  hat: (
    <g>
      {cone("#7b4bb3")}
      <path d="M40,46h.1M56,58h.1M38,72h.1M62,76h.1" fill="none" stroke="#f6d34a" strokeWidth="9" strokeLinecap="round" />
      <circle cx="50" cy="10" r="7" fill="#f6d34a" {...LINE} />
    </g>
  ),
  roadcone: (
    <g>
      {cone("#f06a1a")}
      <path d="M38,37Q50,42 62,37L69,53Q50,61 31,53Z" fill="#fff" {...LINE} />
    </g>
  ),
  tent: (
    <g>
      {pyramid("#3a9b8f")}
      <polygon points="42,45 24,77 45,85" fill="#23384a" />
    </g>
  ),
  stone: (
    <g>
      {pyramid("#d9b36c")}
      <path d="M37,31L53,39L66,31M23,51L55,64L79,49" fill="none" stroke="#8a6a2f" strokeWidth="2" />
    </g>
  ),
};

/** Shop Tag Fix-Up: tap a wrong tag, then the right solid name, and open the shop. */
export function LabelFixGame({ scene, outcome, onAnswer }: SceneRendererProps<LabelFixData>) {
  useGameStyles("w-labelfix", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, pictures, solids, names, words, skin, ui } = scene;
  const [tags, setTags] = useState<ShopSolid[]>(() => items.map((item) => item.tag));
  const [held, setHeld] = useState<number | null>(null);
  const [past, setPast] = useState<ShopSolid[][]>([]);

  const rename = (solid: ShopSolid): void => {
    if (held === null) return;
    setPast([...past, tags]);
    setTags(tags.map((t, i) => (i === held ? solid : t)));
    setHeld(null);
    announce(`${words.changed} ${items[held]?.name ?? ""}: ${names[solid] ?? ""}`);
  };
  const undo = (): void => {
    const last = past[past.length - 1];
    if (!last) return;
    setTags(last);
    setPast(past.slice(0, -1));
    setHeld(null);
  };
  const icon = (solid: ShopSolid): ReactNode =>
    pictures ? (
      <svg className="lf-icon" viewBox="0 0 100 100" aria-hidden="true">
        {SOLID_ART[solid]}
      </svg>
    ) : null;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-labelfix">
      <ul className="lf-shelf" aria-label={words.shelf}>
        {items.map((item, i) => {
          const tag = tags[i] ?? item.tag;
          return (
            <li key={item.thing} className="lf-item">
              <svg className="lf-thing" viewBox="0 0 100 100" role="img" aria-label={item.name}>
                <g transform={`rotate(${item.turn} 50 50)`}>{THING_ART[item.thing]}</g>
              </svg>
              <button type="button" className="lf-tag" aria-label={`${item.name}: ${names[tag] ?? ""}`} aria-pressed={held === i} disabled={locked} onClick={() => setHeld(held === i ? null : i)}>
                {icon(tag)}
                <span>{names[tag]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="lf-names" role="group" aria-label={words.choose}>
        {solids.map((solid) => (
          <button key={solid} type="button" className="lf-name" aria-label={names[solid]} disabled={locked || held === null} onClick={() => rename(solid)}>
            {icon(solid)}
            <span>{names[solid]}</span>
          </button>
        ))}
        <button type="button" className="lf-name" disabled={locked || past.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
      </div>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeShelf(items, tags))}>
        {words.open}
      </button>
      {region}
    </GameShell>
  );
}
