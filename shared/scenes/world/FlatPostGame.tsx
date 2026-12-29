import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgePost, type FlatArt, type PostBox, type PostItem } from "../../world-games/flatpost.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import type { FlatPostGame as FlatPostData } from "./types.js";

const CSS = `
.fg--w-flatpost .fp-beach{width:min(94vw,390px);margin:0 auto;padding:10px 6px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 40%,#f6dfa4 40%,#eecb7c);box-sizing:border-box}
.fg--w-flatpost .fp-stage{display:flex;justify-content:center;align-items:center;height:150px}
.fg--w-flatpost .fp-item{position:relative;z-index:2;width:140px;height:140px;touch-action:none;cursor:grab;user-select:none}
.fg--w-flatpost .fp-item>svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-flatpost .fp-count{display:block;text-align:center;color:#17212b;font-weight:800}
.fg--w-flatpost .fp-boxes{display:flex;justify-content:space-between;gap:10px;margin-top:8px}
.fg--w-flatpost .fp-box{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border:3px solid #17212b;border-radius:16px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
.fg--w-flatpost .fp-box>svg{display:block;width:100%;max-width:120px;height:80px;pointer-events:none}
.fg--w-flatpost .fp-box[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--w-flatpost .fp-box:focus-visible{outline:4px solid var(--ink)}
.fg--w-flatpost .fp-in{display:flex;flex-wrap:wrap;justify-content:center;min-height:34px;pointer-events:none}
.fg--w-flatpost .fp-in>span{width:34px;height:34px}
.fg--w-flatpost .fp-in>span>svg{display:block;width:100%;height:100%}
`;

const PAINT = ["#ef4444", "#f59e0b", "#22c55e", "#8b5cf6", "#ec4899"];
const LINE = { stroke: "#17212b", strokeWidth: 2, strokeLinejoin: "round" as const };

/** A flat thing is one even colour inside one outline: no side faces and no shading. */
function Flat({ art, fill }: { art: FlatArt; fill: string }) {
  switch (art) {
    case "circle":
      return <circle cx={50} cy={50} r={38} fill={fill} {...LINE} />;
    case "square":
      return <rect x={20} y={20} width={60} height={60} fill={fill} {...LINE} />;
    case "triangle":
      return <path d="M50 17L77 83H23Z" fill={fill} {...LINE} />;
    case "rectangle":
      return <rect x={27} y={18} width={46} height={64} fill={fill} {...LINE} />;
    case "coin":
      return (
        <>
          <circle cx={50} cy={50} r={32} fill="#facc15" {...LINE} />
          <circle cx={50} cy={50} r={25} fill="none" {...LINE} />
          <path d="M44 43L52 37V64" fill="none" {...LINE} strokeWidth={5} />
        </>
      );
    case "ticket":
      return (
        <>
          <path d="M12 30H88V43A7 7 0 0 0 88 57V70H12V57A7 7 0 0 0 12 43Z" fill={fill} {...LINE} />
          <path d="M32 33V67" fill="none" {...LINE} strokeDasharray="4 4" />
        </>
      );
    case "leaf":
      return (
        <>
          <path d="M50 10C84 30 84 66 50 82C16 66 16 30 50 10Z" fill="#4ade80" {...LINE} />
          <path d="M50 22V94M50 44L36 34M50 44L64 34M50 62L34 50M50 62L66 50" fill="none" {...LINE} />
        </>
      );
    case "star":
      return <path d="M50 12L60 38L88 40L66 58L74 86L50 70L26 86L34 58L12 40L40 38Z" fill={fill} {...LINE} />;
  }
}

function Thing({ item }: { item: PostItem }) {
  if (item.art === undefined && item.card !== true) return <Solid thing={item.thing!} />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" data-flat="true">
      <g transform={`rotate(${item.angle} 50 50)`}>
        {item.card === true ? (
          <>
            <rect x={14} y={10} width={72} height={80} rx={3} fill="#fff" {...LINE} />
            <rect x={20} y={16} width={60} height={56} fill="#e0f2fe" />
            <svg x={24} y={18} width={52} height={52} viewBox="0 0 100 100">
              <Solid thing={item.thing!} />
            </svg>
            <path d="M26 79H74M34 84H66" stroke="#64748b" strokeWidth={2} strokeLinecap="round" />
          </>
        ) : (
          <Flat art={item.art!} fill={PAINT[item.colour]!} />
        )}
      </g>
    </svg>
  );
}

function Letterbox() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <path d="M22 78V24Q22 4 60 4Q98 4 98 24V78Z" fill="#dc2626" {...LINE} />
      <rect x={30} y={28} width={60} height={9} rx={3} fill="#fde9c3" {...LINE} />
      <rect x={34} y={31} width={52} height={3} fill="#17212b" />
      <rect x={44} y={50} width={32} height={20} fill="#fff" {...LINE} />
      <path d="M44 50L60 62L76 50" fill="none" {...LINE} />
    </svg>
  );
}

function Chest() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <path d="M14 34L22 6H98L106 34Z" fill="#c08457" {...LINE} />
      <path d="M14 34H106L98 48H22Z" fill="#451a03" {...LINE} />
      <path d="M14 34L22 48H98L106 34V66L98 78H22L14 66Z" fill="#a16207" {...LINE} />
      <rect x={52} y={52} width={16} height={14} rx={2} fill="#fde047" {...LINE} />
    </svg>
  );
}

export function FlatPostGame({ scene, outcome, onAnswer }: SceneRendererProps<FlatPostData>) {
  useGameStyles("w-flatpost", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { items, words, skin, ui } = scene;
  const [done, setDone] = useState(0);
  const [missed, setMissed] = useState<PostBox | undefined>(undefined);
  const [drag, setDrag] = useState<{ x: number; y: number } | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);
  const slot = useRef<HTMLButtonElement>(null);
  const chest = useRef<HTMLButtonElement>(null);

  const item = items[done];

  const put = (box: PostBox): void => {
    if (locked || item === undefined) return;
    const verdict = judgePost(item, box);
    if (verdict !== "right") {
      setMissed(box);
      announce(words.miss);
      return send(verdict);
    }
    setDone(done + 1);
    const next = items[done + 1];
    if (next === undefined) return send("right");
    announce(`${words.item} ${done + 2} ${words.of} ${items.length}: ${next.name}`);
  };

  const down = (e: PointerEvent<HTMLDivElement>): void => {
    if (locked) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent<HTMLDivElement>): void => {
    if (start.current) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const up = (e: PointerEvent<HTMLDivElement>): void => {
    if (!start.current) return;
    start.current = undefined;
    setDrag(undefined);
    const over = (el: HTMLElement | null): boolean => {
      const r = el?.getBoundingClientRect();
      return r !== undefined && r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    if (over(slot.current)) put("slot");
    else if (over(chest.current)) put("chest");
  };
  const cancel = (): void => {
    start.current = undefined;
    setDrag(undefined);
  };

  const box = (side: PostBox) => (
    <button
      ref={side === "slot" ? slot : chest}
      type="button"
      className="fp-box"
      data-miss={outcome === "wrong" && missed === side ? true : undefined}
      aria-label={side === "slot" ? words.letterbox : words.chest}
      disabled={locked}
      onClick={() => put(side)}
    >
      {side === "slot" ? <Letterbox /> : <Chest />}
      <span>{side === "slot" ? words.letterbox : words.chest}</span>
      <span className="fp-in" aria-hidden="true">
        {items.slice(0, done).map((i) =>
          (i.sort === "flat") === (side === "slot") ? (
            <span key={i.id}>
              <Thing item={i} />
            </span>
          ) : null,
        )}
      </span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-flatpost">
      <div className="fp-beach" role="group" aria-label={words.stage}>
        <div className="fp-stage">
          {item === undefined ? null : (
            <div
              key={item.id}
              className="fp-item"
              role="img"
              aria-label={item.name}
              style={drag ? { transform: `translate(${drag.x}px,${drag.y}px)` } : undefined}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={cancel}
            >
              <Thing item={item} />
            </div>
          )}
        </div>
        <span className="fp-count">
          {done} {words.of} {items.length}
        </span>
        <div className="fp-boxes">
          {box("slot")}
          {box("chest")}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
