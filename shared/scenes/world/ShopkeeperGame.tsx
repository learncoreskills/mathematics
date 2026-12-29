import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { ShopThing, ShopToyKind } from "../../world-games/shopkeeper.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShopkeeperGame as ShopData } from "./types.js";

const CSS = `
.fg--w-shop .sk-dots{display:flex;gap:.4rem}
.fg--w-shop .sk-dot{width:14px;height:14px;border-radius:50%;border:3px solid var(--c1);background:#fff}
.fg--w-shop .sk-dot-on{background:var(--c1)}
.fg--w-shop .sk-visit{display:flex;gap:.7rem;align-items:center;justify-content:center;flex-wrap:wrap;animation:fg-pop .3s ease}
.fg--w-shop .sk-face{font-size:3.6rem;line-height:1}
.fg--w-shop .sk-wish{display:flex;gap:.4rem;align-items:center;padding:.4rem .8rem;border-radius:999px;background:#fff;border:3px dashed var(--c1);font-size:2rem}
.fg--w-shop .sk-wig{animation:fg-shake .3s ease 2}
.fg--w-shop .sk-counter{display:flex;gap:.6rem;align-items:center;justify-content:center;width:min(92vw,430px);min-height:76px;padding:.5rem;border-radius:14px;background:#f1d8ad;border-bottom:8px solid #b9854a;font-size:2.4rem}
.fg--w-shop .sk-bag{display:flex;gap:.6rem;align-items:center;justify-content:center;width:min(92vw,430px);min-height:72px;padding:.4rem;border-radius:14px 14px 30px 30px;border:3px solid var(--c1);background:#fff;font-size:1.6rem}
.fg--w-shop .sk-shelf{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;padding:.5rem .6rem;border-bottom:8px solid #8a5a2b}
.fg--w-shop .sk-toy{width:68px;height:68px;border-radius:16px;border:3px solid var(--c1);background:#fff;font-size:2.3rem;cursor:pointer;display:grid;place-items:center}
.fg--w-shop .sk-toy:disabled{opacity:.25;cursor:default}
.fg--w-shop .sk-bagged{width:58px;height:58px;font-size:2rem;animation:fg-pop .3s ease}
.fg--w-shop .sk-actions{display:flex;gap:1rem;align-items:center;justify-content:center;flex-wrap:wrap}
.fg--w-shop .sk-till{display:flex;gap:.2rem;align-items:center;min-height:52px;min-width:90px;padding:.2rem .6rem;border-radius:12px;background:color-mix(in srgb,var(--c1) 18%,white);font-size:1.8rem;flex-wrap:wrap;max-width:240px}
`;

let audio: AudioContext | undefined;

/** A short two-note jingle for the till; silent where the browser has no audio. */
function jingle(): void {
  try {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext;
    if (AC === undefined) return;
    audio ??= new AC();
    for (const [i, hz] of [880, 1320].entries()) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = audio.currentTime + i * 0.12;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.25);
    }
  } catch {
    // No sound: the money in the till is enough.
  }
}

/** A coin or a note is drawn, so it looks the same on every device; the other things are emoji. */
function Thing({ kind, size = 52 }: { kind: ShopThing; size?: number }) {
  if (kind === "coin")
    return (
      <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#f7c531" stroke="#8a6100" strokeWidth="2.5" />
        <circle cx="20" cy="20" r="13" fill="none" stroke="#8a6100" strokeWidth="1.5" />
        <path d="M20 11l2.6 6 6.4.5-4.9 4.200 1.500 6.3-5.600-3.4-5.600 3.400 1.500-6.3-4.900-4.200 6.400-.5z" fill="#8a6100" />
      </svg>
    );
  if (kind === "note")
    return (
      <svg viewBox="0 0 60 36" width={size * 1.4} height={size * 0.84} aria-hidden="true">
        <rect x="2" y="2" width="56" height="32" rx="3" fill="#a9dcae" stroke="#1f6b35" strokeWidth="2.5" />
        <rect x="7" y="7" width="46" height="22" fill="none" stroke="#1f6b35" strokeWidth="1" />
        <circle cx="30" cy="18" r="8" fill="#e9f7ea" stroke="#1f6b35" strokeWidth="1.5" />
        <circle cx="13" cy="18" r="2.5" fill="#1f6b35" />
        <circle cx="47" cy="18" r="2.5" fill="#1f6b35" />
      </svg>
    );
  return <span aria-hidden="true">{kind === "leaf" ? "🍂" : kind === "shell" ? "🐚" : "🌼"}</span>;
}

/** Little shopkeeper: hand each friend one toy for each coin or note they hold, then wave bye. */
export function ShopkeeperGame({ scene, outcome, onAnswer }: SceneRendererProps<ShopData>) {
  useGameStyles("w-shop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { customers, toys, words, skin, ui } = scene;
  const [at, setAt] = useState(0);
  const [bag, setBag] = useState<ShopToyKind[]>([]);
  const [given, setGiven] = useState<number[]>([]);
  const [till, setTill] = useState<ShopThing[]>([]);
  const [refused, setRefused] = useState(0);
  const served = given.length >= customers.length;
  const customer = customers[Math.min(at, customers.length - 1)]!;
  const toyOf = (kind: ShopToyKind) => toys.find((t) => t.kind === kind)!;
  const stopped = locked || served;

  const give = (kind: ShopToyKind): void => {
    if (!customer.wants.includes(kind)) {
      setRefused(refused + 1);
      announce(words.no);
      return;
    }
    setRefused(0);
    setBag([...bag, kind]);
    announce(`${words.bag}: ${toyOf(kind).name}`);
  };

  const bye = (): void => {
    const counts = [...given, bag.length];
    setGiven(counts);
    if (bag.length > 0) {
      jingle();
      setTill([...till, ...customer.hand.filter((t) => t === "coin" || t === "note")]);
    }
    setRefused(0);
    if (counts.length >= customers.length) {
      send(counts.join("."));
      return;
    }
    setBag([]);
    setAt(at + 1);
    announce(`${words.friend} ${at + 2}`);
  };

  const handName = `${words.hand}: ${customer.hand.length === 0 ? words.empty : customer.hand.map((t) => words[t]).join(", ")}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shop">
      <div className="sk-dots" role="img" aria-label={`${words.friend} ${at + 1} / ${customers.length}`}>
        {customers.map((c, i) => (
          <span key={`${c.face}-${i}`} className={`sk-dot${i <= at ? " sk-dot-on" : ""}`} />
        ))}
      </div>
      <div className="sk-visit" key={at}>
        <span className="sk-face" aria-hidden="true">
          {customer.face}
        </span>
        <span key={refused} className={`sk-wish${refused > 0 ? " sk-wig" : ""}`} role="img" aria-label={`${words.wants}: ${customer.wants.map((k) => toyOf(k).name).join(", ")}`}>
          <span aria-hidden="true">💭</span>
          {customer.wants.map((k) => (
            <span key={k} aria-hidden="true">
              {toyOf(k).emoji}
            </span>
          ))}
          {refused > 0 ? <span aria-hidden="true">🙅</span> : null}
        </span>
      </div>
      <div className="sk-counter" role="img" aria-label={handName}>
        <span aria-hidden="true">✋</span>
        {customer.hand.map((t, i) => (
          <Thing key={`${t}-${i}`} kind={t} />
        ))}
      </div>
      <div className="sk-bag" role="group" aria-label={words.bag}>
        <span aria-hidden="true">🛍️</span>
        {bag.map((k) => (
          <button key={k} type="button" className="sk-toy sk-bagged" disabled={stopped} aria-label={`${words.back}: ${toyOf(k).name}`} onClick={() => setBag(bag.filter((x) => x !== k))}>
            <span aria-hidden="true">{toyOf(k).emoji}</span>
          </button>
        ))}
      </div>
      <div className="sk-shelf" role="group" aria-label={words.shelf}>
        {toys.map((t) => (
          <button key={t.kind} type="button" className="sk-toy" disabled={stopped || bag.includes(t.kind)} aria-label={t.name} onClick={() => give(t.kind)}>
            <span aria-hidden="true">{t.emoji}</span>
          </button>
        ))}
      </div>
      <div className="sk-actions">
        <div className="sk-till" role="img" aria-label={`${words.till}: ${till.length}`}>
          <span aria-hidden="true">💰</span>
          {till.map((t, i) => (
            <Thing key={`${t}-${i}`} kind={t} size={24} />
          ))}
        </div>
        <button type="button" className="fg-go" disabled={stopped} aria-label={words.bye} onClick={bye}>
          <span aria-hidden="true">👋 </span>
          {words.bye}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
