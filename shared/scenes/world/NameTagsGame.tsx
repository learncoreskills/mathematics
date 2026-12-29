import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeTags, type Exhibit, type SolidName } from "../../world-games/nametags.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NameTagsGame as NameTagsData } from "./types.js";

const CSS = `
.fg--w-nametags .nt-stage{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:8px;width:min(94vw,390px);margin:0 auto 10px;padding:10px 6px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 55%,#f6dfa4 55%,#eecb7c);box-sizing:border-box}
.fg--w-nametags .nt-stand{display:flex;flex-direction:column;align-items:center;gap:4px;width:112px;padding:4px;border:3px solid transparent;border-radius:16px;background:transparent;color:#17212b;font:inherit;cursor:pointer}
.fg--w-nametags .nt-stand svg{display:block;width:92px;height:92px;pointer-events:none}
.fg--w-nametags .nt-stand[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--w-nametags .nt-slot{display:flex;align-items:center;justify-content:center;width:100%;min-height:34px;border:2px dashed #52606d;border-radius:8px;background:rgba(255,255,255,.75);font-weight:800;font-size:15px;pointer-events:none}
.fg--w-nametags .nt-slot[data-full]{border:2px solid #5b3a12;background:#fff}
.fg--w-nametags .nt-rack{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(94vw,390px);margin:0 auto 8px}
.fg--w-nametags .nt-tag{position:relative;min-width:120px;min-height:56px;padding:8px 14px 8px 26px;border:3px solid var(--c2);border-radius:6px 16px 16px 6px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:18px;cursor:grab;touch-action:none}
.fg--w-nametags .nt-tag::before{content:"";position:absolute;left:8px;top:50%;width:9px;height:9px;margin-top:-5px;border:2px solid #52606d;border-radius:50%}
.fg--w-nametags .nt-tag[aria-pressed="true"]{border-color:var(--ink);background:#ffd166}
.fg--w-nametags .nt-stand:focus-visible,.fg--w-nametags .nt-tag:focus-visible{outline:3px solid var(--ink)}
.fg--w-nametags .nt-row{display:flex;justify-content:center}
.fg--w-nametags .nt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;

const PAINT = ["#ef4444", "#f59e0b", "#22c55e", "#8b5cf6", "#ec4899"];
const FIXED: Partial<Record<Exhibit["look"], string>> = {
  dice: "#f8fafc", block: "#38bdf8", ball: "#f43f5e", orange: "#fb923c", can: "#b6c2cf", drum: "#dc2626", log: "#a16207", hat: "#8b5cf6", wafer: "#e0a458",
};
const LINE = { stroke: "#17212b", strokeWidth: 2, strokeLinejoin: "round" as const };

function Cube({ fill, look }: { fill: string; look: Exhibit["look"] }) {
  const faces = ["M17 37H63V83H17Z", "M17 37L37 17H83L63 37Z", "M63 37L83 17V63L63 83Z"];
  return (
    <>
      {faces.map((d) => <path key={d} d={d} fill={fill} {...LINE} />)}
      <path d={faces[1]} fill="#fff" opacity={0.35} />
      <path d={faces[2]} fill="#000" opacity={0.22} />
      {look === "dice"
        ? [[28, 72, 5, 5], [40, 60, 5, 5], [52, 48, 5, 5], [50, 27, 7, 4], [69, 66, 3.5, 5], [77, 38, 3.5, 5]].map(([x, y, rx, ry]) => (
            <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={rx} ry={ry} fill="#17212b" />
          ))
        : null}
      {look === "block" ? <path d="M40 46L44 56H54L46 62L49 73L40 66L31 73L34 62L26 56H36Z" fill="#fde047" {...LINE} /> : null}
    </>
  );
}

function Sphere({ fill, look, r }: { fill: string; look: Exhibit["look"]; r: number }) {
  return (
    <>
      <circle cx={50} cy={50} r={r} fill={fill} {...LINE} />
      {look === "ball" ? (
        <>
          <path d={`M50 ${50 - r}C${50 - r * 0.9} ${50 - r * 0.4} ${50 - r * 0.9} ${50 + r * 0.4} 50 ${50 + r}C${50 - r * 0.3} ${50 + r * 0.4} ${50 - r * 0.3} ${50 - r * 0.4} 50 ${50 - r}Z`} fill="#fff" />
          <path d={`M50 ${50 - r}C${50 + r * 0.9} ${50 - r * 0.4} ${50 + r * 0.9} ${50 + r * 0.4} 50 ${50 + r}C${50 + r * 0.3} ${50 + r * 0.4} ${50 + r * 0.3} ${50 - r * 0.4} 50 ${50 - r}Z`} fill="#fde047" />
        </>
      ) : null}
      {look === "orange" ? <path d={`M50 ${50 - r}q4 -9 14 -7q-4 9 -14 7`} fill="#16a34a" {...LINE} /> : null}
      <path d={`M${50 + r} 50A${r} ${r} 0 0 1 50 ${50 + r}A${r} ${r} 0 0 0 ${50 + r * 0.8} ${50 - r * 0.6}A${r} ${r} 0 0 1 ${50 + r} 50Z`} fill="#000" opacity={0.2} />
      <ellipse cx={50 - r * 0.38} cy={50 - r * 0.42} rx={r * 0.24} ry={r * 0.16} transform={`rotate(-35 ${50 - r * 0.38} ${50 - r * 0.42})`} fill="#fff" opacity={0.7} />
    </>
  );
}

function Cylinder({ fill, look, w, h }: { fill: string; look: Exhibit["look"]; w: number; h: number }) {
  const rx = w / 2;
  const ry = rx * 0.3;
  const top = 50 - h / 2 + ry / 2;
  const bottom = 50 + h / 2 - ry / 2;
  const curve = (y: number): string => `M${50 - rx} ${y}A${rx} ${ry} 0 0 0 ${50 + rx} ${y}`;
  return (
    <>
      <path d={`${curve(bottom).replace("M", `M${50 - rx} ${top}L`)}L${50 + rx} ${top}Z`} fill={fill} {...LINE} />
      <path d={`M${50 + rx * 0.5} ${top}H${50 + rx}V${bottom}L${50 + rx * 0.5} ${bottom + ry * 0.85}Z`} fill="#000" opacity={0.18} />
      {look === "can" ? <path d={`${curve(top + h * 0.22)}V${bottom - h * 0.18}A${rx} ${ry} 0 0 1 ${50 - rx} ${bottom - h * 0.18}Z`} fill="#22c55e" {...LINE} /> : null}
      {look === "drum" ? <path d={`M${50 - rx} ${top + 4}L${50 - rx / 2} ${bottom}L50 ${top + ry + 2}L${50 + rx / 2} ${bottom}L${50 + rx} ${top + 4}`} fill="none" stroke="#fde047" strokeWidth={3} /> : null}
      {look === "log" ? <path d={`M${50 - rx * 0.5} ${top + h * 0.2}v${h * 0.3}M${50 + rx * 0.1} ${top + h * 0.45}v${h * 0.35}`} stroke="#451a03" strokeWidth={2} strokeLinecap="round" /> : null}
      <ellipse cx={50} cy={top} rx={rx} ry={ry} fill={look === "log" || look === "drum" ? "#fde9c3" : fill} {...LINE} />
      {look === "log" ? <ellipse cx={50} cy={top} rx={rx * 0.55} ry={ry * 0.55} fill="none" stroke="#a16207" strokeWidth={1.5} /> : null}
      {look === "plain" || look === "can" ? <ellipse cx={50} cy={top} rx={rx} ry={ry} fill="#fff" opacity={0.4} /> : null}
    </>
  );
}

function Cone({ fill, look, w, h, open }: { fill: string; look: Exhibit["look"]; w: number; h: number; open: boolean }) {
  const rx = w / 2;
  const ry = rx * 0.3;
  const tip = 50 - h / 2;
  const base = 50 + h / 2 - ry;
  // How far the slanting side is from the middle, a part `t` of the way down.
  const at = (t: number): [number, number, number] => [50 - rx * t, 50 + rx * t, tip + (base - tip) * t];
  const band = (t: number): string => {
    const [a, b, y] = at(t);
    return `M${a} ${y}Q50 ${y + 2 * ry * t} ${b} ${y}`;
  };
  return (
    <>
      <path d={`M50 ${tip}L${50 - rx} ${base}A${rx} ${ry} 0 0 0 ${50 + rx} ${base}Z`} fill={fill} {...LINE} />
      <path d={`M50 ${tip}L${50 + rx} ${base}L${50 + rx * 0.45} ${base + ry * 0.89}Z`} fill="#000" opacity={0.2} />
      {look === "hat" ? [0.4, 0.72].map((t) => <path key={t} d={band(t)} fill="none" stroke="#fde047" strokeWidth={5} />) : null}
      {look === "wafer"
        ? [0.35, 0.55, 0.75].map((t) => <path key={t} d={band(t)} fill="none" stroke="#92591c" strokeWidth={2} />)
        : null}
      {look === "wafer" ? <path d={`M50 ${tip}L${50 - rx * 0.5} ${base + ry * 0.8}M50 ${tip}L${50 + rx * 0.2} ${base + ry}`} stroke="#92591c" strokeWidth={2} /> : null}
      {/* A turned cone shows its flat round end. */}
      {open ? (
        <>
          <ellipse cx={50} cy={base} rx={rx} ry={ry} fill={fill} {...LINE} />
          <ellipse cx={50} cy={base} rx={rx} ry={ry} fill={look === "wafer" ? "#000" : "#fff"} opacity={0.35} />
        </>
      ) : null}
    </>
  );
}

/** The drawing of one solid. It carries no name: telling what it is, is the game. */
export function Solid({ thing }: { thing: Exhibit }) {
  const fill = FIXED[thing.look] ?? PAINT[thing.colour]!;
  const { solid, look, w, h, angle } = thing;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`rotate(${angle} 50 50)`}>
        {solid === "cube" ? <Cube fill={fill} look={look} /> : null}
        {solid === "sphere" ? <Sphere fill={fill} look={look} r={w / 2} /> : null}
        {solid === "cylinder" ? <Cylinder fill={fill} look={look} w={w} h={h} /> : null}
        {solid === "cone" ? <Cone fill={fill} look={look} w={w} h={h} open={angle !== 0} /> : null}
      </g>
    </svg>
  );
}

/** Reads a name aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

export function NameTagsGame({ scene, outcome, onAnswer }: SceneRendererProps<NameTagsData>) {
  useGameStyles("w-nametags", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, tags, names, words, skin, ui } = scene;
  const id = useId();
  const [said, setSaid] = useState<Record<string, SolidName>>({});
  const [held, setHeld] = useState<SolidName | undefined>(undefined);
  const [drag, setDrag] = useState<{ name: SolidName; dx: number; dy: number } | undefined>(undefined);
  const start = useRef<{ name: SolidName; x: number; y: number; moved: boolean } | undefined>(undefined);
  const dragged = useRef(false);

  const give = (thing: string, name: SolidName): void => {
    if (locked) return;
    setSaid((was) => ({ ...was, [thing]: name }));
    setHeld(undefined);
    announce(`${names[name]} ${words.placed}`);
  };

  const down = (name: SolidName, e: ReactPointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    if (locked) return;
    start.current = { name, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const along = (e: ReactPointerEvent): void => {
    const s = start.current;
    if (!s) return;
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    setDrag({ name: s.name, dx, dy });
  };
  const up = (e: ReactPointerEvent): void => {
    const s = start.current;
    start.current = undefined;
    setDrag(undefined);
    if (!s?.moved) return;
    dragged.current = true;
    // The dragged tag is under the finger, so it must not answer the hit test itself.
    const self = e.currentTarget as HTMLElement;
    self.style.pointerEvents = "none";
    const thing = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>("[data-thing]")?.dataset["thing"];
    self.style.pointerEvents = "";
    if (thing !== undefined) give(thing, s.name);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-nametags">
      <div className="nt-stage" role="group" aria-label={words.stage}>
        {things.map((t, i) => {
          const name = said[t.id];
          const miss = outcome === "wrong" && name !== t.solid;
          return (
            <button
              key={t.id}
              type="button"
              className="nt-stand"
              data-thing={t.id}
              data-miss={miss ? true : undefined}
              aria-label={`${words.solid} ${i + 1}`}
              aria-describedby={`${id}-${t.id}`}
              disabled={locked}
              onClick={() => (held === undefined ? announce(words.first) : give(t.id, held))}
            >
              <Solid thing={t} />
              <span className="nt-slot" id={`${id}-${t.id}`} data-full={name ? true : undefined}>
                {name ? (
                  names[name]
                ) : (
                  <>
                    <span aria-hidden="true">?</span>
                    <span className="nt-sr">{words.empty}</span>
                  </>
                )}
                {miss ? (
                  <>
                    <span aria-hidden="true">&nbsp;✗</span>
                    <span className="nt-sr">, {words.miss}</span>
                  </>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <div className="nt-rack" role="group" aria-label={words.tags}>
        {tags.map((name) => (
          <button
            key={name}
            type="button"
            className="nt-tag"
            aria-label={names[name]}
            aria-pressed={held === name}
            disabled={locked}
            style={drag?.name === name ? { transform: `translate(${drag.dx}px,${drag.dy}px)`, zIndex: 5 } : undefined}
            onPointerDown={(e) => down(name, e)}
            onPointerMove={along}
            onPointerUp={up}
            onPointerCancel={() => {
              start.current = undefined;
              setDrag(undefined);
            }}
            onClick={(e) => {
              // A finished drag is followed by a click, which must not pick the tag up (keyboard clicks have detail 0).
              if (dragged.current && e.detail !== 0) {
                dragged.current = false;
                return;
              }
              speak(names[name], words.lang);
              if (held === name) return setHeld(undefined);
              setHeld(name);
              announce(`${names[name]} ${words.picked}`);
            }}
          >
            {names[name]}
          </button>
        ))}
      </div>
      <div className="nt-row">
        <button type="button" className="fg-go" disabled={locked || things.some((t) => said[t.id] === undefined)} onClick={() => send(judgeTags(things, said))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
