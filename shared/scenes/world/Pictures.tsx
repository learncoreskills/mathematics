import type { CSSProperties } from "react";

import type { Picture } from "./types.js";

export const PICTURE_CSS = `
.wp{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center;max-width:min(88vw,420px)}
.wp-dot{font-size:1.9rem;line-height:1;filter:drop-shadow(0 3px 0 rgba(0,0,0,.14));animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*40ms)}
.wp-dots--frame{display:grid;grid-template-columns:repeat(5,2.3rem);gap:.25rem;padding:.4rem;border-radius:12px;background:color-mix(in srgb,var(--c1) 12%,white);border:3px solid var(--c1)}
.wp-dots--frame .wp-dot{display:grid;place-items:center;width:2.3rem;height:2.3rem;border-radius:8px;background:#fff;font-size:1.5rem}
.wp-coin{display:grid;place-items:center;min-width:3rem;height:3rem;padding:0 .3rem;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff4b8,#e0a31a);border:3px solid #a8730a;color:#5a3d00;font-weight:900;font-size:1.05rem;box-shadow:0 4px 0 rgba(0,0,0,.18);animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*60ms)}
.wp-clock{width:min(46vw,170px);height:auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.14))}
.wp-clock .face{fill:#fff;stroke:var(--c1);stroke-width:7}
.wp-clock .tick{stroke:var(--ink);stroke-width:3;stroke-linecap:round}
.wp-clock .num{font-weight:800;font-size:15px;fill:var(--ink);text-anchor:middle;dominant-baseline:central}
.wp-clock .hh{stroke:var(--ink);stroke-width:7;stroke-linecap:round}
.wp-clock .mh{stroke:var(--c1);stroke-width:5;stroke-linecap:round}
.wp-line{display:flex;align-items:flex-end;width:min(90vw,440px);padding:0 .2rem;overflow-x:auto}
.wp-line>span{flex:1;min-width:2.1rem;display:flex;flex-direction:column;align-items:center;position:relative;border-bottom:5px solid var(--c1);padding-bottom:.2rem}
.wp-line>span:after{content:"";position:absolute;bottom:-5px;width:3px;height:14px;background:var(--ink)}
.wp-line b{font-size:.8rem;font-weight:800;min-height:1.1rem;margin-bottom:14px}
.wp-line i{font-style:normal;font-size:1.7rem;min-height:2rem;line-height:2rem}
.wp-text{white-space:pre-line;font-family:var(--font-display,inherit);font-size:clamp(1.5rem,6vw,2.4rem);font-weight:900;text-align:center;padding:.2rem .8rem;border-radius:14px;background:color-mix(in srgb,var(--c1) 12%,white)}
.wp-row{display:flex;gap:.4rem;align-items:flex-end;justify-content:center;flex-wrap:wrap}
.wp-row span{font-size:2.2rem;line-height:1}
.wp-row .flag{font-size:1.6rem;margin-right:.3rem}
.wp-temp{display:flex;align-items:flex-end;gap:.6rem}
.wp-temp .tube{position:relative;width:34px;height:150px;border-radius:17px 17px 0 0;background:#fff;border:4px solid var(--ink)}
.wp-temp .fill{position:absolute;left:5px;right:5px;bottom:0;background:var(--c1);border-radius:10px 10px 0 0}
.wp-temp .zero{position:absolute;left:-14px;right:-14px;height:2px;background:var(--ink)}
.wb{display:flex;flex-wrap:wrap;gap:.9rem 1.1rem;justify-content:center;align-items:flex-end;max-width:min(92vw,460px)}
.wb-group{display:flex;flex-wrap:wrap;gap:.25rem;align-items:flex-end;justify-content:center;max-width:9rem}
.wb-th{width:3.2rem;height:3.2rem;border-radius:6px;background:linear-gradient(135deg,#b39bff,#7a4fd1);border:2px solid #4b2a99;box-shadow:3px 3px 0 #4b2a99;animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*60ms)}
.wb-h{width:2.4rem;height:2.4rem;border-radius:4px;border:2px solid #a32424;background:repeating-linear-gradient(0deg,transparent 0 .2rem,rgba(120,10,10,.28) .2rem calc(.2rem + 1px)),repeating-linear-gradient(90deg,#ff8a7a 0 .2rem,#ef5a4a .2rem .4rem);animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*60ms)}
.wb-t{width:.62rem;height:2.4rem;border-radius:3px;border:2px solid #b8641a;background:repeating-linear-gradient(0deg,#ffb04d 0 .2rem,#f08a1c .2rem .4rem);animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*60ms)}
.wb-o{width:.62rem;height:.62rem;border-radius:2px;border:2px solid #1f5fb0;background:#5aa2ff;animation:fg-pop .4s ease backwards;animation-delay:calc(var(--i)*60ms)}
.wp-stairs{display:flex;flex-direction:column;gap:.3rem;align-items:flex-start;padding:.4rem .7rem;border-radius:14px;background:color-mix(in srgb,var(--c1) 12%,white);max-width:min(88vw,420px)}
.ws-row{display:flex;flex-wrap:wrap;align-items:center;gap:.15rem}
.ws-row b{display:grid;place-items:center;width:1.5rem;height:1.5rem;margin-right:.35rem;border-radius:50%;background:var(--c1);color:#fff;font-size:.9rem;font-weight:900}
.ws-tile{font-size:1.15rem;line-height:1}
.wp-temp small{font-weight:800;font-size:.85rem;display:flex;flex-direction:column;justify-content:space-between;height:150px}
`;

const CLOCK_NUMS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const at = (deg: number, r: number): [number, number] => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];

/** An analogue clock face; `h` is 1-12, `m` is 0-59. */
export function ClockFace({ h, m }: { h: number; m: number }) {
  const hAngle = (((h % 12) + m / 60) / 12) * 360;
  const [hx, hy] = at(hAngle, 46);
  const [mx, my] = at((m / 60) * 360, 68);
  return (
    <svg className="wp-clock" viewBox="0 0 200 200" role="img" aria-label={`${h}:${String(m).padStart(2, "0")}`}>
      <circle className="face" cx="100" cy="100" r="92" />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = at(i * 6, i % 5 === 0 ? 85 : 88);
        const [x2, y2] = at(i * 6, 92);
        return <line key={i} className="tick" x1={x1} y1={y1} x2={x2} y2={y2} style={{ opacity: i % 5 === 0 ? 1 : 0.35 }} />;
      })}
      {CLOCK_NUMS.map((n, i) => {
        const [x, y] = at(i * 30, 68);
        return (
          <text key={n} className="num" x={x} y={y}>
            {n}
          </text>
        );
      })}
      <line className="hh" x1="100" y1="100" x2={hx} y2={hy} />
      <line className="mh" x1="100" y1="100" x2={mx} y2={my} />
      <circle cx="100" cy="100" r="6" fill="var(--ink)" />
    </svg>
  );
}

/** A picture for a question: counters, coins, a clock, a number line, big text, a row of friends or a thermometer. */
export function PictureView({ picture }: { picture: Picture }) {
  switch (picture.kind) {
    case "dots": {
      const emoji = picture.emoji ?? "🍎";
      const frame = picture.per === 5;
      const slots = frame ? Math.max(10, Math.ceil(picture.count / 5) * 5) : picture.count;
      return (
        <div className={`wp${frame ? " wp-dots--frame" : ""}`} role="img" aria-label={`${picture.count} ${emoji}`}>
          {Array.from({ length: slots }, (_, i) => (
            <span key={i} className="wp-dot" style={{ "--i": i } as CSSProperties}>
              {i < picture.count ? emoji : ""}
            </span>
          ))}
        </div>
      );
    }
    case "coins":
      return (
        <div className="wp" role="img" aria-label={picture.values.join(" ")}>
          {picture.values.map((v, i) => (
            <span key={i} className="wp-coin" style={{ "--i": i } as CSSProperties}>
              {v}
            </span>
          ))}
        </div>
      );
    case "clock":
      return <ClockFace h={picture.h} m={picture.m} />;
    case "line":
      return (
        <div className="wp-line" role="img" aria-label="number line">
          {picture.ticks.map((t, i) => (
            <span key={i}>
              <b>{t.label}</b>
              <i>{i === picture.marker ? "🐸" : ""}</i>
            </span>
          ))}
        </div>
      );
    case "text":
      return <div className="wp-text">{picture.text}</div>;
    case "row":
      return (
        <div className="wp-row" role="img" aria-label={picture.items.join(" ")}>
          {picture.flagAt !== undefined && <span className="flag">🚩</span>}
          {picture.items.map((e, i) => (
            <span key={i}>{e}</span>
          ))}
        </div>
      );
    case "blocks": {
      const groups: { cls: string; count: number }[] = [
        { cls: "wb-th", count: picture.th },
        { cls: "wb-h", count: picture.h },
        { cls: "wb-t", count: picture.t },
        { cls: "wb-o", count: picture.o },
      ];
      return (
        <div className="wb" role="img" aria-label={`${picture.th * 1000 + picture.h * 100 + picture.t * 10 + picture.o}`}>
          {groups.map((g) =>
            g.count > 0 ? (
              <div key={g.cls} className="wb-group">
                {Array.from({ length: g.count }, (_, i) => (
                  <span key={i} className={g.cls} style={{ "--i": i } as CSSProperties} />
                ))}
              </div>
            ) : null,
          )}
        </div>
      );
    }
    case "stairs": {
      const emoji = picture.emoji ?? "🟦";
      return (
        <div className="wp-stairs" role="img" aria-label={picture.steps.map((n, i) => `${i + 1}: ${n}`).join(", ")}>
          {picture.steps.map((n, i) => (
            <div key={i} className="ws-row">
              <b>{i + 1}</b>
              {Array.from({ length: n }, (_, j) => (
                <span key={j} className="ws-tile">
                  {emoji}
                </span>
              ))}
            </div>
          ))}
        </div>
      );
    }
    case "temp": {
      const span = picture.max - picture.min;
      const pct = ((picture.value - picture.min) / span) * 100;
      const zero = ((0 - picture.min) / span) * 100;
      return (
        <div className="wp-temp" role="img" aria-label={`${picture.value}°`}>
          <div className="tube">
            <div className="fill" style={{ height: `${Math.max(4, pct)}%` }} />
            {zero > 0 && zero < 100 && <div className="zero" style={{ bottom: `${zero}%` }} />}
          </div>
          <small>
            <span>{picture.max}°</span>
            <span>{picture.min}°</span>
          </small>
        </div>
      );
    }
  }
}
