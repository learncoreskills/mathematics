import { useId, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LaundryGame as LaundryData } from "./types.js";

const CSS = `
.fg--w-laundry .ll-sign{display:flex;align-items:center;gap:.5rem;padding:.35rem .9rem;border-radius:12px;border:4px solid var(--ink);background:var(--c2);color:var(--ink);font-weight:900;font-size:1.05rem;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-laundry .ll-sign-new{animation:fg-pop .4s ease}
.fg--w-laundry .ll-belt{position:relative;display:flex;align-items:flex-end;width:min(96vw,640px);min-height:124px;padding:.6rem .8rem 1rem;border-radius:22px;background:#fff;border:4px solid var(--c1);overflow:hidden}
.fg--w-laundry .ll-belt::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12px;background:repeating-linear-gradient(90deg,var(--ink) 0 14px,transparent 14px 28px);opacity:.35}
.fg--w-laundry .ll-pad{flex:1}
.fg--w-laundry .ll-queue{flex:1;display:flex;gap:.5rem;align-items:flex-end}
.fg--w-laundry .ll-now{display:grid;place-items:center;width:104px;height:104px;border-radius:18px;border:4px solid var(--c2);background:color-mix(in srgb,var(--c2) 22%,white);animation:fg-pop .3s ease}
.fg--w-laundry .ll-next{display:grid;place-items:center;width:52px;height:52px;border-radius:12px;border:2px solid var(--ink);background:#fff;opacity:.8}
.fg--w-laundry .ll-fork{display:block;width:min(96vw,640px);height:auto;max-height:130px}
.fg--w-laundry .ll-arm{transform-box:view-box;transform-origin:100px 30px;transition:transform .25s ease}
.fg--w-laundry .ll-baskets{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;width:min(96vw,640px)}
.fg--w-laundry .ll-basket{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-laundry .ll-sw{width:100%;min-height:96px;padding:.4rem;display:flex;flex-direction:column;align-items:center;gap:.15rem;border:4px solid var(--c1);border-radius:16px 16px 28px 28px;background:color-mix(in srgb,var(--c1) 10%,white);color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.18)}
.fg--w-laundry .ll-sw[aria-pressed="true"]{border-color:var(--ink);background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.18)}
.fg--w-laundry .ll-sw:disabled{cursor:default;opacity:.7}
.fg--w-laundry .ll-sw:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-laundry .ll-name{display:block}
.fg--w-laundry .ll-name::first-letter{text-transform:uppercase}
.fg--w-laundry .ll-in{display:flex;flex-wrap:wrap;gap:.2rem;justify-content:center;min-height:40px}
.fg--w-laundry .ll-chip{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#fff;border:2px solid var(--ink);animation:fg-pop .3s ease}
.fg--w-laundry .ll-row{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center;align-items:center}
.fg--w-laundry .ll-roll{min-width:180px;min-height:56px;padding:.4rem 1.2rem;font:inherit;font-weight:900;font-size:1.1rem;border:4px solid var(--ink);border-radius:16px;background:var(--c2);color:var(--ink);cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.25)}
.fg--w-laundry .ll-roll:disabled{opacity:.45;cursor:default}
.fg--w-laundry .ll-roll:focus-visible,.fg--w-laundry .ll-undo:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-laundry .ll-undo{min-width:56px;min-height:56px;font-size:1.6rem;border:3px solid var(--ink);border-radius:16px;background:#fff;color:var(--ink);cursor:pointer}
.fg--w-laundry .ll-undo:disabled{opacity:.45;cursor:default}
.fg--w-laundry svg{display:block}
`;

const FILL: Record<string, string> = { red: "#e5484d", blue: "#3b82f6", yellow: "#f5c518", green: "#2fb344" };
const NEUTRAL = "#aab2c0";
const CLOTH = "#9aa3b5";

const SHAPE: Record<string, string> = {
  sock: "M34 8 H62 V50 L84 64 Q93 73 86 84 Q77 95 64 88 L38 72 Q34 68 34 62 Z",
  shirt: "M32 10 L11 25 L22 44 L32 38 L32 90 L68 90 L68 38 L78 44 L89 25 L68 10 Q50 24 32 10 Z",
  shorts: "M20 14 H80 L87 82 H54 L50 52 L46 82 H13 Z",
  cloth: "M12 16 Q50 8 88 16 L88 84 Q50 92 12 84 Z",
};

const DOTS: [number, number][] = [[28, 26], [50, 26], [72, 26], [17, 50], [39, 50], [61, 50], [83, 50], [28, 74], [50, 74], [72, 74]];

/** A piece of washing, drawn in its kind, colour and pattern. `colour` undefined gives grey (a basket sample that shows only the kind or the pattern). */
function Piece({ kind, colour, pattern, px }: { kind: string; colour: string | undefined; pattern: string; px: number }) {
  const clip = `ll${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const fill = colour === undefined ? (pattern === "plain" ? NEUTRAL : CLOTH) : (FILL[colour] ?? NEUTRAL);
  const d = SHAPE[kind] ?? SHAPE["cloth"]!;
  return (
    <svg viewBox="0 0 100 100" width={px} height={px} aria-hidden="true" focusable="false">
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${clip})`} fill="#fff" opacity=".85">
        {pattern === "stripes" && [18, 34, 50, 66, 82].map((y) => <rect key={y} x="0" y={y} width="100" height="8" />)}
        {pattern === "dots" && DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />)}
      </g>
      <path d={d} fill="none" stroke="#333" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

/** The sample hung on a basket: only the look the basket sorts by. */
function Sample({ trait, value }: { trait: string; value: string }) {
  if (trait === "kind") return <Piece kind={value} colour={undefined} pattern="plain" px={52} />;
  if (trait === "colour") return <Piece kind="cloth" colour={value} pattern="plain" px={52} />;
  if (trait === "pattern") return <Piece kind="cloth" colour={undefined} pattern={value} px={52} />;
  return <span aria-hidden="true" style={{ fontSize: "2.2rem", lineHeight: "52px" }}>🧺</span>;
}

/**
 * Laundry line switch. The lever (the two basket buttons) stays where it is left. Press "Roll the belt": the front piece
 * goes the way the lever points. So the child looks ahead, points the lever first, then rolls.
 */
export function LaundryGame({ scene, outcome, onAnswer }: SceneRendererProps<LaundryData>) {
  useGameStyles("w-laundry", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [sent, setSent] = useState<string[]>([]);
  const [lever, setLever] = useState<string | null>(null);
  const { items, phases, words, ui, skin } = scene;
  const current = items[sent.length];
  const queue = items.slice(sent.length + 1, sent.length + 5);
  const phaseNo = (current ?? items[items.length - 1]!).phase;
  const phase = phases[phaseNo]!;
  const bins = phase.bins;
  // The lever points at the basket the child chose; when the sign changes the baskets change and it falls back to the first.
  const aim = lever !== null && bins.some((b) => b.id === lever) ? lever : bins[0]!.id;
  const left = bins[0]!.id === aim;

  const point = (binId: string) => {
    if (locked || current === undefined || binId === aim) return;
    setLever(binId);
    announce(`${words.point} ${bins.find((b) => b.id === binId)?.label}`);
  };

  const roll = () => {
    if (locked || current === undefined) return;
    const next = items[sent.length + 1];
    const newSign = next !== undefined && next.phase !== current.phase ? ` ${words.sign} ${phases[next.phase]!.sign}` : "";
    setSent([...sent, aim]);
    announce(`${current.label} → ${bins.find((b) => b.id === aim)?.label}.${newSign}`);
  };

  const takeBack = () => {
    if (locked || sent.length === 0) return;
    const last = items[sent.length - 1];
    setSent(sent.slice(0, -1));
    announce(`${ui["undo"] ?? ""} ${last?.label ?? ""}`.trim());
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-laundry">
      <div key={phaseNo} className={`ll-sign${phaseNo > 0 ? " ll-sign-new" : ""}`} role="status">
        <span aria-hidden="true">🪧</span> {phase.sign}
      </div>
      <div className="ll-belt" role="group" aria-label={words.belt}>
        <span className="ll-pad" />
        {current !== undefined && (
          <span key={current.id} className="ll-now" role="img" aria-label={`${words.now}: ${current.label}`}>
            <Piece kind={current.kind} colour={current.colour} pattern={current.pattern} px={84} />
          </span>
        )}
        <span className="ll-queue">
          {queue.map((it) => (
            <span key={it.id} className="ll-next" role="img" aria-label={it.label}>
              <Piece kind={it.kind} colour={it.colour} pattern={it.pattern} px={40} />
            </span>
          ))}
        </span>
      </div>
      <svg className="ll-fork" viewBox="0 0 200 90" role="img" aria-label={`${words.fork}: ${bins.find((b) => b.id === aim)?.label}`}>
        <g fill="none" stroke="#333" strokeWidth="9" strokeLinecap="round" opacity=".55">
          <path d="M100 0 V30" />
          <path d="M100 30 L50 86" />
          <path d="M100 30 L150 86" />
        </g>
        <g className="ll-arm" style={{ transform: `rotate(${left ? 40 : -40}deg)` }}>
          <line x1="100" y1="30" x2="100" y2="72" stroke="var(--c2)" strokeWidth="13" strokeLinecap="round" />
          <circle cx="100" cy="72" r="9" fill="var(--c2)" stroke="#333" strokeWidth="3" />
        </g>
        <circle cx="100" cy="30" r="9" fill="#333" />
      </svg>
      <div className="ll-baskets" role="group" aria-label={words.fork}>
        {bins.map((b) => (
          <div key={b.id} className="ll-basket">
            <button type="button" className="ll-sw" aria-pressed={aim === b.id} disabled={locked || current === undefined} aria-label={`${words.point} ${b.label}`} onClick={() => point(b.id)}>
              <Sample trait={b.trait} value={b.value} />
              <span className="ll-name">{b.label}</span>
            </button>
            <span className="ll-in" aria-hidden="true">
              {items.map((it, i) =>
                sent[i] === b.id && it.phase === phaseNo ? (
                  <span key={it.id} className="ll-chip">
                    <Piece kind={it.kind} colour={it.colour} pattern={it.pattern} px={30} />
                  </span>
                ) : null,
              )}
            </span>
          </div>
        ))}
      </div>
      <p className="fg-hint">{current === undefined ? words.done : words.tap}</p>
      <div className="ll-row">
        <button type="button" className="ll-undo" disabled={locked || sent.length === 0} aria-label={ui["undo"]} onClick={takeBack}>
          ↶
        </button>
        <button type="button" className="ll-roll" disabled={locked || current === undefined} aria-label={words.roll} onClick={roll}>
          <span aria-hidden="true">▶ {words.roll}</span>
        </button>
        <button type="button" className="fg-go" disabled={locked || current !== undefined} onClick={() => send(items.map((it, i) => `${it.id}=${sent[i]}`).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
