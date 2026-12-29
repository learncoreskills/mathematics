import { useEffect, useRef, useState, type DragEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { cardsLeft } from "../../world-games/gateRules.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GateCardData, GateGame as GateData, GateThing } from "./types.js";

const CSS = `
.fg--w-gate .gt-shelf{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:center;min-height:84px;width:min(96vw,640px);padding:.5rem;border-radius:22px;background:#fff;border:4px solid var(--c1)}
.fg--w-gate .gt-thing{width:76px;height:76px;padding:0;display:grid;place-items:center;border:3px solid var(--ink);border-radius:16px;background:color-mix(in srgb,var(--c1) 8%,white);cursor:grab;box-shadow:0 5px 0 rgba(0,0,0,.18);transition:transform .15s ease}
.fg--w-gate .gt-thing:hover:not(:disabled){transform:translateY(-4px)}
.fg--w-gate .gt-thing[aria-pressed="true"]{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 30%,white);transform:translateY(-8px) scale(1.08)}
.fg--w-gate .gt-thing:disabled{cursor:default}
.fg--w-gate .gt-thing:focus-visible,.fg--w-gate .gt-gate:focus-visible,.fg--w-gate .gt-card:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-gate .gt-gate{position:relative;width:min(70vw,260px);min-height:132px;padding:.4rem .8rem 0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.2rem;border:5px solid var(--ink);border-bottom:0;border-radius:130px 130px 0 0;background:radial-gradient(circle at 50% 70%,color-mix(in srgb,var(--c2) 55%,white),color-mix(in srgb,var(--c1) 25%,white));color:var(--ink);font:inherit;font-weight:900;font-size:1.05rem;cursor:pointer}
.fg--w-gate .gt-gate:disabled{cursor:default;opacity:.7}
.fg--w-gate .gt-gate:not(:disabled):hover{filter:brightness(1.06)}
.fg--w-gate .gt-spark{font-size:2.2rem;line-height:1}
.fg--w-gate .gt-res{display:inline-flex;align-items:center;gap:.35rem;min-height:36px;padding:.1rem .7rem;border-radius:999px;background:#fff;border:3px solid var(--ink);font-weight:900;animation:fg-pop .3s ease}
.fg--w-gate .gt-res-yes{border-color:#1d7a3a;color:#14532d}
.fg--w-gate .gt-res-no{border-color:#9a3412;color:#7c2d12}
.fg--w-gate .gt-lanes{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;width:min(96vw,640px)}
.fg--w-gate .gt-lane{min-height:92px;padding:.4rem .5rem;border-radius:16px;border:4px solid var(--c1);background:#fff;color:var(--ink)}
.fg--w-gate .gt-lane h3{margin:0 0 .25rem;font-size:.95rem;font-weight:900}
.fg--w-gate .gt-lane-yes{border-style:solid;background:color-mix(in srgb,#2fb344 12%,white)}
.fg--w-gate .gt-lane-no{border-style:dashed;background:color-mix(in srgb,#9ca3af 14%,white)}
.fg--w-gate .gt-in{display:flex;flex-wrap:wrap;gap:.25rem;margin:0;padding:0;list-style:none}
.fg--w-gate .gt-chip{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#fff;border:2px solid var(--ink);animation:fg-pop .3s ease}
.fg--w-gate .gt-cards{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:min(96vw,640px)}
.fg--w-gate .gt-card{flex:1 1 130px;max-width:190px;min-height:96px;padding:.4rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;border:4px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.18)}
.fg--w-gate .gt-card:disabled{cursor:default;opacity:.5;box-shadow:none}
.fg--w-gate .gt-card:not(:disabled):hover{transform:translateY(-3px);background:color-mix(in srgb,var(--c2) 25%,white)}
.fg--w-gate .gt-name{display:block}
.fg--w-gate .gt-name::first-letter{text-transform:uppercase}
.fg--w-gate svg{display:block}
`;

const FILL: Record<string, string> = { red: "#e5484d", blue: "#3b82f6", yellow: "#f5c518", green: "#2fb344" };
const NEUTRAL = "#c9ced8";

/** A shape in its colour (grey when `colour` is undefined) and a pixel size. */
function Shape({ colour, shape, px }: { colour: string | undefined; shape: string; px: number }) {
  const fill = colour === undefined ? NEUTRAL : (FILL[colour] ?? NEUTRAL);
  const common = { fill, stroke: "#333", strokeWidth: 5, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 100 100" width={px} height={px} aria-hidden="true" focusable="false">
      {shape === "square" ? <rect x="12" y="12" width="76" height="76" rx="9" {...common} /> : shape === "triangle" ? <polygon points="50,9 93,87 7,87" {...common} /> : <circle cx="50" cy="50" r="40" {...common} />}
    </svg>
  );
}

/** One thing: its drawing (big things are drawn bigger than small ones) or its emoji. */
function Piece({ thing, scale }: { thing: GateThing; scale: number }) {
  if (thing.emoji !== undefined) {
    return (
      <span aria-hidden="true" style={{ fontSize: `${2.2 * scale}rem`, lineHeight: 1 }}>
        {thing.emoji}
      </span>
    );
  }
  return <Shape colour={thing.colour} shape={thing.shape ?? "circle"} px={Math.round((thing.size === "small" ? 34 : 62) * scale)} />;
}

/** The picture on a rule card: only the look the card names (a colour blob, a grey shape, a big or small grey ball, an emblem). */
function CardPicture({ card }: { card: GateCardData }) {
  if (card.trait === "colour") return <Shape colour={card.value} shape="circle" px={50} />;
  if (card.trait === "shape") return <Shape colour={undefined} shape={card.value} px={50} />;
  if (card.trait === "size") return <Shape colour={undefined} shape="circle" px={card.value === "small" ? 28 : 56} />;
  return (
    <span aria-hidden="true" style={{ fontSize: "2.2rem", lineHeight: 1 }}>
      {card.icon}
    </span>
  );
}

/**
 * Guess the gate: tap a thing (or drag it) and try it at the magic gate. It goes through or bounces back and lands in a
 * lane. Once the tests leave only one card possible, the rule cards wake up: tap the card that names what the gate lets
 * through.
 */
export function GateGame({ scene, outcome, onAnswer }: SceneRendererProps<GateData>) {
  useGameStyles("w-gate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, cards, given, words, ui, skin } = scene;
  const [tried, setTried] = useState<string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const shelfRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const order = [...given, ...tried];
  const byId = (id: string): GateThing | undefined => things.find((t) => t.id === id);
  const done = order.map(byId).filter((t): t is GateThing => t !== undefined);
  const shelf = things.filter((t) => !order.includes(t.id));
  const through = done.filter((t) => t.passes);
  const bounced = done.filter((t) => !t.passes);
  const unlocked = through.length > 0 && cardsLeft(cards, done).length === 1;
  const last = tried.length > 0 ? byId(tried[tried.length - 1]!) : undefined;

  // After a thing leaves the shelf, keyboard focus would fall to the page: give it to the next thing.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    shelfRef.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  }, [tried.length]);

  const test = (id: string) => {
    if (locked || order.includes(id)) return;
    const thing = byId(id);
    if (thing === undefined) return;
    moved.current = true;
    setTried([...tried, id]);
    setHeld(null);
    setOver(false);
    announce(`${thing.label} ${thing.passes ? words.yes : words.no}`);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    test(e.dataTransfer.getData("text/plain") || held || "");
  };

  const hint = unlocked ? words.ready : held !== null ? words.pickGate : tried.length > 0 ? words.more : words.pickThing;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gate">
      <div className="gt-shelf" role="group" aria-label={words.shelf} ref={shelfRef}>
        {shelf.map((t) => (
          <button
            key={t.id}
            type="button"
            className="gt-thing"
            draggable={!locked}
            aria-label={t.label}
            aria-pressed={held === t.id}
            disabled={locked}
            onClick={() => setHeld(held === t.id ? null : t.id)}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", t.id);
              setHeld(t.id);
            }}
          >
            <Piece thing={t} scale={1} />
          </button>
        ))}
      </div>
      <p className="fg-hint">
        {hint} · {words.tested}: {done.length}
      </p>
      <div
        className="gt-door"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <button type="button" className="gt-gate" disabled={locked || held === null} style={over ? { filter: "brightness(1.12)" } : undefined} onClick={() => held !== null && test(held)}>
          <span className="gt-spark" aria-hidden="true">
            ✨
          </span>
          {last !== undefined && (
            <span key={tried.length} className={`gt-res ${last.passes ? "gt-res-yes" : "gt-res-no"}`} aria-hidden="true">
              {last.passes ? "✓" : "✗"} <Piece thing={last} scale={0.45} /> {last.passes ? words.yes : words.no}
            </span>
          )}
          <span>{words.test}</span>
        </button>
      </div>
      <div className="gt-lanes">
        <section className="gt-lane gt-lane-yes" aria-label={words.through}>
          <h3>✓ {words.through}</h3>
          <ul className="gt-in">
            {through.map((t) => (
              <li key={t.id} className="gt-chip">
                <span role="img" aria-label={t.label}>
                  <Piece thing={t} scale={0.55} />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="gt-lane gt-lane-no" aria-label={words.bounced}>
          <h3>✗ {words.bounced}</h3>
          <ul className="gt-in">
            {bounced.map((t) => (
              <li key={t.id} className="gt-chip">
                <span role="img" aria-label={t.label}>
                  <Piece thing={t} scale={0.55} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="gt-cards" role="group" aria-label={words.cards}>
        {cards.map((c) => (
          <button key={c.id} type="button" className="gt-card" aria-label={c.label} disabled={locked || !unlocked} onClick={() => send(c.id)}>
            <CardPicture card={c} />
            <span className="gt-name">{c.label}</span>
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
