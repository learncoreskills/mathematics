import { useEffect, useRef, useState, type DragEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ToyBinsGame as ToyBinsData } from "./types.js";

const CSS = `
.fg--w-toybins .tb-pile{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:center;min-height:92px;width:min(96vw,640px);padding:.6rem;border-radius:22px;background:#fff;border:4px solid var(--c1)}
.fg--w-toybins .tb-toy{width:84px;height:84px;padding:0;display:grid;place-items:center;border:3px solid var(--ink);border-radius:16px;background:color-mix(in srgb,var(--c1) 8%,white);cursor:grab;box-shadow:0 5px 0 rgba(0,0,0,.18);transition:transform .15s ease}
.fg--w-toybins .tb-toy:hover:not(:disabled){transform:translateY(-4px)}
.fg--w-toybins .tb-toy[aria-pressed="true"]{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 30%,white);transform:translateY(-8px) scale(1.08)}
.fg--w-toybins .tb-toy:disabled{cursor:default}
.fg--w-toybins .tb-bins{display:flex;gap:.7rem;width:100%;justify-content:center;flex-wrap:wrap}
.fg--w-toybins .tb-bin{position:relative;flex:1 1 150px;max-width:220px;min-height:150px;padding:.5rem;border:4px dashed var(--c1);border-radius:16px;background:color-mix(in srgb,var(--c1) 8%,white);color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:.25rem}
.fg--w-toybins .tb-bin:has(.tb-drop:not(:disabled)):hover{background:color-mix(in srgb,var(--c1) 20%,white)}
.fg--w-toybins .tb-over{background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-toybins .tb-drop{display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:800;cursor:pointer;min-height:48px}
.fg--w-toybins .tb-drop:disabled{cursor:default}
.fg--w-toybins .tb-drop::after{content:"";position:absolute;inset:0;border-radius:12px}
.fg--w-toybins .tb-drop:focus-visible{outline:none}
.fg--w-toybins .tb-drop:focus-visible::after{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-toybins .tb-in{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:.25rem;justify-content:center}
.fg--w-toybins .tb-chip{width:52px;height:52px;padding:0;display:grid;place-items:center;border:2px solid var(--ink);border-radius:12px;background:#fff;cursor:pointer;animation:fg-pop .3s ease}
.fg--w-toybins .tb-chip:disabled{cursor:default}
.fg--w-toybins svg{display:block}
`;

const FILL: Record<string, string> = { red: "#e5484d", blue: "#3b82f6", yellow: "#f5c518", green: "#2fb344" };
const NEUTRAL = "#c9ced8";
const PX = { small: 36, big: 66 } as const;

/** One toy, drawn in its colour, shape and size. A bin's picture passes `colour` undefined to show a shape or size alone. */
function Toy({ colour, shape, size, px }: { colour: string | undefined; shape: string; size: "small" | "big"; px?: number }) {
  const side = px ?? PX[size];
  const fill = colour === undefined ? NEUTRAL : (FILL[colour] ?? NEUTRAL);
  const common = { fill, stroke: "#333", strokeWidth: 5, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 100 100" width={side} height={side} aria-hidden="true" focusable="false">
      {shape === "square" ? <rect x="12" y="12" width="76" height="76" rx="9" {...common} /> : shape === "triangle" ? <polygon points="50,9 93,87 7,87" {...common} /> : <circle cx="50" cy="50" r="40" {...common} />}
    </svg>
  );
}

/** The picture at the top of a bin: only the look the bin sorts by (a colour blob, a grey shape, or a big/small grey ball). */
function BinPicture({ trait, value }: { trait: string; value: string }) {
  if (trait === "colour") return <Toy colour={value} shape="circle" size="big" px={56} />;
  if (trait === "shape") return <Toy colour={undefined} shape={value} size="big" px={56} />;
  return <Toy colour={undefined} shape="circle" size={value === "small" ? "small" : "big"} px={value === "small" ? 34 : 62} />;
}

/** Toy bins: tap a toy (or drag it) onto the bin that shows its look, then press Go. */
export function ToyBinsGame({ scene, outcome, onAnswer }: SceneRendererProps<ToyBinsData>) {
  useGameStyles("w-toybins", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const { items, bins, words, ui, skin } = scene;
  const pile = items.filter((i) => placed[i.id] === undefined);
  const pileRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const count = Object.keys(placed).length;

  // After a toy leaves the pile, keyboard focus would fall to the page: give it to the next toy.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    pileRef.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  }, [count]);

  const place = (id: string, bin: string) => {
    if (locked) return;
    const toy = items.find((i) => i.id === id);
    if (toy === undefined) return;
    moved.current = true;
    setPlaced({ ...placed, [id]: bin });
    setHeld(null);
    setOver(null);
    announce(`${toy.label} → ${bins.find((b) => b.id === bin)?.label}`);
  };

  const takeBack = (id: string) => {
    if (locked) return;
    const rest = { ...placed };
    delete rest[id];
    moved.current = true;
    setPlaced(rest);
    announce(`${ui["undo"] ?? ""} ${items.find((i) => i.id === id)?.label}`.trim());
  };

  const onDrop = (e: DragEvent, bin: string) => {
    e.preventDefault();
    place(e.dataTransfer.getData("text/plain") || held || "", bin);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-toybins">
      <div className="tb-pile" role="group" aria-label={words.pile} ref={pileRef}>
        {pile.map((it) => (
          <button
            key={it.id}
            type="button"
            className="tb-toy"
            data-id={it.id}
            draggable={!locked}
            aria-label={it.label}
            aria-pressed={held === it.id}
            disabled={locked}
            onClick={() => setHeld(held === it.id ? null : it.id)}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", it.id);
              setHeld(it.id);
            }}
          >
            <Toy colour={it.colour} shape={it.shape} size={it.size === "small" ? "small" : "big"} />
          </button>
        ))}
      </div>
      <p className="fg-hint">{held === null ? words.pickToy : words.pickBin}</p>
      <div className="tb-bins">
        {bins.map((b) => (
          <div
            key={b.id}
            className={`tb-bin${over === b.id ? " tb-over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(b.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => onDrop(e, b.id)}
          >
            <button type="button" className="tb-drop" disabled={locked || held === null} aria-label={`${words.bin} ${b.label}`} onClick={() => held !== null && place(held, b.id)}>
              <BinPicture trait={b.trait} value={b.value} />
              <span>{b.label}</span>
            </button>
            <span className="tb-in">
              {items
                .filter((i) => placed[i.id] === b.id)
                .map((i) => (
                  <button key={i.id} type="button" className="tb-chip" disabled={locked} aria-label={`${ui["undo"] ?? ""} ${i.label}`.trim()} onClick={() => takeBack(i.id)}>
                    <Toy colour={i.colour} shape={i.shape} size={i.size === "small" ? "small" : "big"} px={i.size === "small" ? 24 : 38} />
                  </button>
                ))}
            </span>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || pile.length > 0} onClick={() => send(items.map((i) => `${i.id}=${placed[i.id]}`).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
