import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import {
  BOXES,
  CIRCLES,
  judgeHunt,
  OVALS,
  RECTS,
  TRIANGLES,
  type FlatArtName,
  type FlatShape,
  type HuntItem,
  type SolidArtName,
  type SolidShape,
} from "../../world-games/streethunt.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StreetHuntGame as StreetHuntData } from "./types.js";

const CSS = `
.fg--w-streethunt .sh-town{width:min(94vw,390px);margin:0 auto;padding:10px 6px;border-radius:22px;background:linear-gradient(#bfe6fb,#e9f6fd 60%,#f6e2b0);color:#17212b;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:8px}
.fg--w-streethunt .sh-card{display:flex;align-items:center;gap:10px;padding:4px 16px;border:3px dashed #17212b;border-radius:18px;background:#fff;font-weight:800;font-size:22px}
.fg--w-streethunt .sh-card>svg{width:72px;height:72px}
.fg--w-streethunt .sh-street{display:grid;grid-template-columns:repeat(3,1fr);width:100%}
.fg--w-streethunt .sh-thing{position:relative;aspect-ratio:1;min-width:0;min-height:48px;padding:4px;border:0;border-bottom:4px solid #9a8566;background:transparent;cursor:pointer;touch-action:manipulation}
.fg--w-streethunt .sh-thing>svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-streethunt .sh-thing[aria-pressed="true"]{background:radial-gradient(closest-side,#ffe34d 55%,rgba(255,227,77,0))}
.fg--w-streethunt .sh-tick{position:absolute;top:0;right:4px;font-size:28px;font-weight:900;color:#166534;text-shadow:0 0 4px #fff,0 0 4px #fff}
.fg--w-streethunt .sh-done{min-width:160px;min-height:56px;border:3px solid #17212b;border-radius:16px;background:var(--c2);color:#17212b;font:inherit;font-weight:800;font-size:20px;cursor:pointer}
.fg--w-streethunt .sh-done:disabled{opacity:.5;cursor:default}
.fg--w-streethunt button:focus-visible{outline:4px solid #17212b;outline-offset:-4px}
`;

const PAINT = ["#ef4444", "#f59e0b", "#22c55e", "#8b5cf6", "#38bdf8"];
const LINE = { stroke: "#17212b", strokeWidth: 2.5, strokeLinejoin: "round" as const };

const rect = (art: keyof typeof RECTS, fill: string) => {
  const [w, h] = RECTS[art];
  return <rect x={50 - w / 2} y={50 - h / 2} width={w} height={h} fill={fill} {...LINE} />;
};
const tri = (art: keyof typeof TRIANGLES, fill: string) => <polygon points={TRIANGLES[art].map((p) => p.join(",")).join(" ")} fill={fill} {...LINE} />;
const disc = (r: number, fill: string) => <circle cx={50} cy={50} r={r} fill={fill} {...LINE} />;
const line = (d: string, width = 2.5, colour = "#17212b") => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" />;

function flatArt(art: FlatArtName, fill: string): ReactNode {
  switch (art) {
    case "wheel":
      return (<>{disc(CIRCLES.wheel, "#374151")}{disc(27, "#e5e7eb")}{line("M50 23V77M23 50H77M31 31L69 69M69 31L31 69")}{disc(7, fill)}</>);
    case "clock":
      return (<>{disc(CIRCLES.clock, "#fff")}{line("M50 19V24M50 76V81M19 50H24M76 50H81")}{line("M50 50V28M50 50L66 58", 4)}</>);
    case "plate":
      return (<>{disc(CIRCLES.plate, "#fff")}{disc(25, "#f1f5f9")}{line("M25 33Q33 22 45 19", 4, fill)}</>);
    case "lifebuoy":
      return (<>{disc(CIRCLES.lifebuoy, "#fff")}{line("M50 13V30M50 70V87M13 50H30M70 50H87", 12, "#ef4444")}{disc(18, "#e9f6fd")}</>);
    case "button":
      return (<>{disc(CIRCLES.button, fill)}{line("M42 42h.1M58 42h.1M42 58h.1M58 58h.1", 7)}</>);
    case "roundsign":
      return (<>{disc(CIRCLES.roundsign, "#1d4ed8")}{line("M50 72V30M36 44L50 29L64 44", 7, "#fff")}</>);
    case "mirror":
    case "tray": {
      const [rx, ry] = OVALS[art];
      return (<><ellipse cx={50} cy={50} rx={rx} ry={ry} fill={fill} {...LINE} /><ellipse cx={50} cy={50} rx={rx - 7} ry={ry - 7} fill="#e0f2fe" {...LINE} /></>);
    }
    case "window":
      return (<>{rect("window", "#93c5fd")}{line("M50 21V79M21 50H79", 4)}</>);
    case "note":
      return (<>{rect("note", "#fde047")}{line("M32 38H68M32 50H62M32 62H66")}</>);
    case "tile":
      return (<>{rect("tile", fill)}{line("M35 50Q50 28 65 50Q50 72 35 50", 3, "#fff")}</>);
    case "frame":
      return (<>{rect("frame", "#b45309")}<rect x={31} y={31} width={38} height={38} fill="#e0f2fe" {...LINE} />{line("M34 62Q44 46 52 56T66 54", 3, "#15803d")}</>);
    case "cracker":
      return (<>{rect("cracker", "#f2c879")}{line("M36 36h.1M50 36h.1M64 36h.1M36 50h.1M50 50h.1M64 50h.1M36 64h.1M50 64h.1M64 64h.1", 5, "#92400e")}</>);
    case "door":
      return (<>{rect("door", fill)}{line("M58 52H62", 5)}</>);
    case "flag":
      return (<>{rect("flag", fill)}{line("M15 31V92", 5)}{line("M22 50Q36 40 50 50T78 50", 4, "#fff")}</>);
    case "ticket":
      return (<>{rect("ticket", "#fbcfe8")}{line("M34 36V64", 2, "#9d174d")}{line("M44 46H76M44 56H68")}</>);
    case "shopsign":
      return (<>{rect("shopsign", "#fde68a")}{line("M24 50Q32 40 40 50T56 50T76 50", 4, "#b45309")}</>);
    case "rug":
      return (<>{rect("rug", fill)}{line("M31 22V78M69 22V78", 3, "#fff")}{line("M34 88V93M42 88V93M50 88V93M58 88V93M66 88V93")}</>);
    case "roof":
      return (<>{tri("roof", "#b91c1c")}{line("M28 62H72M39 50H61", 2, "#fecaca")}</>);
    case "tent":
      return (<>{tri("tent", fill)}{line("M50 16V82")}</>);
    case "trisign":
      return (<>{tri("trisign", "#fde047")}{line("M50 40V60M50 71h.1", 6)}</>);
    case "sail":
      return (<>{tri("sail", "#fff")}{line("M27 8V88", 4)}{line("M12 86Q50 96 90 86", 5, "#1d4ed8")}</>);
    case "pennant":
      return (<>{tri("pennant", fill)}{line("M24 50H52", 4, "#fff")}</>);
    case "sandwich":
      return (<>{tri("sandwich", "#f2c879")}{line("M27 40Q36 46 34 56T46 68T62 73", 4, "#16a34a")}</>);
  }
}

/** A box seen from the front, a little from above and from the right. */
function Box({ art, fill }: { art: keyof typeof BOXES; fill: string }) {
  const [w, h, d] = BOXES[art];
  const dx = d * 0.4;
  const dy = d * 0.35;
  const x = 50 - (w + dx) / 2;
  const y = 50 - (h - dy) / 2;
  return (
    <>
      <path d={`M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z`} fill={fill} {...LINE} />
      <path d={`M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z`} fill={fill} {...LINE} />
      <path d={`M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z`} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} fill={fill} {...LINE} />
      <path d={`M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z`} fill="#fff" opacity={0.4} />
      {art === "dice" ? line(`M${x + 12} ${y + 12}h.1M${x + w / 2} ${y + h / 2}h.1M${x + w - 12} ${y + h - 12}h.1`, 8, "#fff") : null}
      {art === "block" ? line(`M${x + 13} ${y + h - 11}L${x + w / 2} ${y + 11}L${x + w - 13} ${y + h - 11}M${x + 18} ${y + h - 20}H${x + w - 18}`, 4, "#fff") : null}
      {art === "icecube" ? line(`M${x + 9} ${y + 24}V${y + 9}H${x + 24}`, 4, "#fff") : null}
      {art === "present" ? line(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}M${x + w / 2 + 5} ${y - 7}q18-16 2-2q-4-18-2 2`, 5, "#fff") : null}
      {art === "brick" ? line(`M${x + 14} ${y + h / 2}h8M${x + 30} ${y + h / 2}h8M${x + 46} ${y + h / 2}h8`, 6) : null}
      {art === "cereal" ? line(`M${x + 8} ${y + h - 20}q10 12 20 0ZM${x + 8} ${y + 14}h20`, 4, "#fff") : null}
      {art === "book" ? line(`M${x + 8} ${y}V${y + h}M${x + 18} ${y + 18}H${x + w - 8}`, 4, "#fff") : null}
      {art === "shoebox" ? line(`M${x} ${y + 9}H${x + w}`, 3) : null}
    </>
  );
}

const tube = (rx: number, top: number, bottom: number, fill: string) => (
  <>
    <path d={`M${50 - rx} ${top}V${bottom}A${rx} 9 0 0 0 ${50 + rx} ${bottom}V${top}Z`} fill={fill} {...LINE} />
    <ellipse cx={50} cy={top} rx={rx} ry={9} fill={fill} {...LINE} />
    <ellipse cx={50} cy={top} rx={rx} ry={9} fill="#fff" opacity={0.45} />
  </>
);

const cone = (rx: number, top: number, base: number, fill: string) => (
  <path d={`M50 ${top}L${50 + rx} ${base}A${rx} 9 0 0 1 ${50 - rx} ${base}Z`} fill={fill} {...LINE} />
);

const ball = (r: number, fill: string) => (
  <>
    {disc(r, fill)}
    <ellipse cx={50 - r / 3} cy={50 - r / 2.6} rx={r / 3.5} ry={r / 5} fill="#fff" opacity={0.8} transform={`rotate(-35 ${50 - r / 3} ${50 - r / 2.6})`} />
    <path d={`M${50 + r * 0.9} ${50 - r * 0.2}A${r * 0.92} ${r * 0.92} 0 0 1 ${50 - r * 0.2} ${50 + r * 0.9}`} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={6} strokeLinecap="round" />
  </>
);

function solidArt(art: SolidArtName, fill: string): ReactNode {
  switch (art) {
    case "ball":
      return (<>{ball(36, fill)}{line("M15 56Q50 76 85 54", 5, "#fff")}</>);
    case "orange":
      return (<>{ball(32, "#fb923c")}{line("M52 19q4-10 14-8", 5, "#15803d")}</>);
    case "marble":
      return (<>{ball(22, fill)}{line("M40 58q10-18 22-8", 4, "#fff")}</>);
    case "snowball":
      return (<>{ball(30, "#f1f5f9")}{line("M42 60h.1M58 56h.1M54 68h.1", 4, "#94a3b8")}</>);
    case "dice":
    case "block":
    case "icecube":
    case "present":
    case "brick":
    case "cereal":
    case "book":
    case "shoebox":
      return <Box art={art} fill={art === "icecube" ? "#bae6fd" : art === "brick" ? "#c2410c" : art === "shoebox" ? "#c08457" : fill} />;
    case "can":
      return (<>{tube(24, 24, 74, "#cbd5e1")}<rect x={26} y={40} width={48} height={24} fill={fill} />{line("M26 40V64M74 40V64")}</>);
    case "drum":
      return (<>{tube(34, 36, 68, fill)}{line("M18 42L32 74L48 46L64 74L82 42", 3, "#fff")}</>);
    case "log":
      return (
        <>
          <path d="M26 30H74A10 20 0 0 1 74 70H26Z" fill="#92400e" {...LINE} />
          <ellipse cx={26} cy={50} rx={10} ry={20} fill="#fcd34d" {...LINE} />
          <ellipse cx={26} cy={50} rx={4} ry={9} fill="none" {...LINE} />
          {line("M42 40H66M46 60H70")}
        </>
      );
    case "candle":
      return (<>{tube(15, 36, 82, fill)}{line("M50 36V28")}<path d="M50 8q11 14 0 20q-11-6 0-20Z" fill="#fbbf24" {...LINE} /></>);
    case "partyhat":
      return (<>{cone(27, 14, 76, fill)}{line("M38 55Q50 62 62 55M44 36Q50 39 56 36", 4, "#fff")}</>);
    case "trafficcone":
      return (<>{cone(27, 12, 78, "#f97316")}{line("M37 54Q50 62 63 54", 9, "#fff")}</>);
    case "icecream":
      // An empty, open cone standing on its tip: no scoop, which would add a ball to the picture.
      return (
        <>
          <path d="M26 22L50 94L74 22Z" fill="#e8a94f" {...LINE} />
          {line("M31 37L60 64M37 55L54 82M69 37L40 64M63 55L46 82", 2, "#92400e")}
          <ellipse cx={50} cy={22} rx={24} ry={9} fill="#f6d08f" {...LINE} />
          <ellipse cx={50} cy={23} rx={17} ry={5} fill="#92400e" />
        </>
      );
    case "turret":
      return (<>{cone(34, 16, 72, "#7c3aed")}{line("M50 16V5h13l-5 4l5 4H50")}</>);
  }
}

const SOLID_ART = new Set<string>(["ball", "orange", "marble", "snowball", "dice", "block", "icecube", "present", "can", "drum", "log", "candle", "partyhat", "trafficcone", "icecream", "turret", "brick", "cereal", "book", "shoebox"]);

export function Thing({ item }: { item: Pick<HuntItem, "art" | "angle" | "colour"> }) {
  const fill = PAINT[item.colour]!;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`rotate(${item.angle} 50 50)`}>{SOLID_ART.has(item.art) ? solidArt(item.art as SolidArtName, fill) : flatArt(item.art as FlatArtName, fill)}</g>
    </svg>
  );
}

/** The card shows the bare shape, plain grey, so no street thing matches it by colour or decoration. */
export function Card({ shape }: { shape: FlatShape | SolidShape }) {
  const grey = "#94a3b8";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {shape === "circle" ? disc(36, grey) : null}
      {shape === "square" ? <rect x={19} y={19} width={62} height={62} fill={grey} {...LINE} /> : null}
      {shape === "rectangle" ? <rect x={11} y={29} width={78} height={42} fill={grey} {...LINE} /> : null}
      {shape === "triangle" ? <polygon points="50,15 87,79 13,79" fill={grey} {...LINE} /> : null}
      {shape === "sphere" ? ball(36, grey) : null}
      {shape === "cube" ? <Box art="dice" fill={grey} /> : null}
      {shape === "cuboid" ? <Box art="shoebox" fill={grey} /> : null}
      {shape === "cylinder" ? tube(25, 24, 76, grey) : null}
      {shape === "cone" ? cone(30, 12, 78, grey) : null}
    </svg>
  );
}

export function StreetHuntGame({ scene, outcome, onAnswer }: SceneRendererProps<StreetHuntData>) {
  useGameStyles("w-streethunt", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, target, words, skin, ui } = scene;
  const [tapped, setTapped] = useState<string[]>([]);

  const toggle = (id: string): void => {
    if (locked) return;
    setTapped(tapped.includes(id) ? tapped.filter((t) => t !== id) : [...tapped, id]);
  };
  const done = (): void => {
    if (locked || tapped.length === 0) return;
    const verdict = judgeHunt(items, target, tapped);
    if (verdict !== "right") announce(words.miss);
    send(verdict);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-streethunt">
      <div className="sh-town" role="group" aria-label={words.stage}>
        <div className="sh-card" data-shape={target}>
          <Card shape={target} />
          <span>{words.card}</span>
        </div>
        <div className="sh-street">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sh-thing"
              aria-label={item.name}
              aria-pressed={tapped.includes(item.id)}
              disabled={locked}
              onClick={() => toggle(item.id)}
            >
              <Thing item={item} />
              {tapped.includes(item.id) ? (
                <span className="sh-tick" aria-hidden="true">
                  ✓
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <button type="button" className="sh-done fg-go" disabled={locked || tapped.length === 0} onClick={done}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
