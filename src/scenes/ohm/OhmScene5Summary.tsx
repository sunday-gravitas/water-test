import React from "react";
import { PillBadge, StarPath } from "../../components/PillBadge";
import { BODY_FONT, COLORS, TITLE_FONT } from "../../utils/fonts";
import { OHM_CUES, OHM_SCENES } from "../../data/ohm_timing";
import { clamp01, easeInOut, interp, popIn, secToFrame } from "../../utils/anim";
import { hashSeed, mulberry32, range } from "../../utils/prng";
import type { OhmSceneProps } from "./OhmScene1Water";

const CARD = { x: 880, y: 130, w: 980, h: 820 };
const CENTER_X = CARD.x + CARD.w / 2; // 1370

/** V–I graph geometry (screen coordinates). */
const G = { ox: 1010, oy: 585, xEnd: 1780, yTop: 322, lineEndX: 1720, lineEndY: 362 } as const;

const SPARKLES = Array.from({ length: 16 }, (_, i) => {
  const r = mulberry32(hashSeed(81, i));
  const left = i % 2 === 0;
  return {
    x: left ? range(r, 120, 800) : range(r, 850, 1890),
    y: left ? range(r, 380, 860) : range(r, 90, 990),
    size: range(r, 0.8, 1.5),
    color: [COLORS.sunburst, "#F59E0B", "#38BDF8", COLORS.coral][i % 4],
    delay: (i / 16) * 1.3,
  };
});

const RelPill: React.FC<{ left: number; symbol: string; caption: string; border: string; bg: string; scale: number }> = ({ left, symbol, caption, border, bg, scale }) =>
  scale > 0 ? (
    <div
      style={{
        position: "absolute",
        left,
        top: 632,
        width: 430,
        height: 120,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        borderRadius: 999,
        border: `3px solid ${border}`,
        background: bg,
        transformOrigin: "50% 50%",
        transform: `scale(${(0.85 + 0.15 * scale).toFixed(4)})`,
        opacity: clamp01(scale * 1.5),
      }}
    >
      <div style={{ fontFamily: TITLE_FONT, fontWeight: 700, fontSize: 38, lineHeight: 1.2, color: COLORS.slate, whiteSpace: "nowrap" }}>{symbol}</div>
      <div style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: 26, lineHeight: 1.25, color: COLORS.slateSoft, whiteSpace: "nowrap" }}>{caption}</div>
    </div>
  ) : null;

/** Scene 5 — Ohm's law synthesis card with a live animated V–I graph, relationship pills and the formula. */
export const OhmScene5Summary: React.FC<OhmSceneProps> = ({ frame, fps, t }) => {
  const c = OHM_CUES;
  const cardPop = popIn(frame, fps, secToFrame(OHM_SCENES.scene5.start + 0.3, fps));
  if (cardPop <= 0) return null;
  const headPop = popIn(frame, fps, secToFrame(c.header, fps));
  const pillV = popIn(frame, fps, secToFrame(c.pillV, fps));
  const pillR = popIn(frame, fps, secToFrame(c.pillR, fps));
  const formulaPop = popIn(frame, fps, secToFrame(c.formula, fps));
  const draw = interp(t, [c.graphDraw, c.graphDraw + 1.6], [0, 1], easeInOut);
  // glowing data dot: rides the draw-on, then keeps drifting along the line
  const drift = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin((t - c.graphDraw) * 1.4));
  const dotK = draw < 1 ? draw : drift;
  const dotX = G.ox + (G.lineEndX - G.ox) * dotK;
  const dotY = G.oy + (G.lineEndY - G.oy) * dotK;
  const sweep = interp(t, [c.formula + 0.3, c.formula + 1.6], [0, 1]);

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: CARD.x,
          top: CARD.y,
          width: CARD.w,
          height: CARD.h,
          borderRadius: 36,
          background: "#FFFFFF",
          border: `3px solid #CBD5E1`,
          boxShadow: "0 24px 48px rgba(30, 41, 59, 0.14)",
          transformOrigin: "50% 50%",
          transform: `translateX(${((1 - cardPop) * 90).toFixed(2)}px) scale(${(0.94 + 0.06 * cardPop).toFixed(4)})`,
          opacity: clamp01(cardPop * 1.6),
        }}
      >
        {/* children use screen coordinates; this layer undoes the card offset */}
        <div style={{ position: "absolute", left: -CARD.x, top: -CARD.y, width: 1920, height: 1080 }}>
          <div style={{ position: "absolute", left: CARD.x, top: CARD.y + 36, height: CARD.h - 72, width: 10, borderRadius: 10, background: "#F59E0B", opacity: 0.9 }} />

          <PillBadge x={CENTER_X} y={CARD.y + 35} text="ওহমের সূত্র (Ohm's Law)" color={COLORS.ink} weight={800} fontSize={52} scale={headPop} />

          {/* V–I graph */}
          {draw > 0 ? (
            <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, opacity: clamp01(draw * 3) }}>
              <defs>
                <radialGradient id="vi-dot-glow">
                  <stop offset="0" stopColor="#06B6D4" stopOpacity={0.55} />
                  <stop offset="1" stopColor="#06B6D4" stopOpacity={0} />
                </radialGradient>
              </defs>
              {/* axes */}
              <line x1={G.ox} y1={G.oy} x2={G.xEnd} y2={G.oy} stroke={COLORS.slate} strokeWidth={5} strokeLinecap="round" />
              <polygon points={`${G.xEnd},${G.oy - 9} ${G.xEnd + 16},${G.oy} ${G.xEnd},${G.oy + 9}`} fill={COLORS.slate} />
              <line x1={G.ox} y1={G.oy} x2={G.ox} y2={G.yTop} stroke={COLORS.slate} strokeWidth={5} strokeLinecap="round" />
              <polygon points={`${G.ox - 9},${G.yTop} ${G.ox + 9},${G.yTop} ${G.ox},${G.yTop - 16}`} fill={COLORS.slate} />
              {/* grid ticks */}
              {[0.25, 0.5, 0.75].map((k) => (
                <line key={k} x1={G.ox + (G.xEnd - 20 - G.ox) * k} y1={G.oy - 8} x2={G.ox + (G.xEnd - 20 - G.ox) * k} y2={G.oy} stroke={COLORS.slate} strokeOpacity={0.5} strokeWidth={3} />
              ))}
              {/* labels */}
              <text x={1700} y={614} textAnchor="middle" fontFamily={BODY_FONT} fontSize={28} fontWeight={600} fill={COLORS.slate}>
                ভোল্টেজ (V)
              </text>
              <text x={1024} y={340} fontFamily={BODY_FONT} fontSize={28} fontWeight={600} fill={COLORS.slate}>
                কারেন্ট (I)
              </text>
              <text x={1262} y={556} fontFamily={BODY_FONT} fontSize={26} fontWeight={600} fill={COLORS.slateSoft}>
                স্থির রোধ R
              </text>
              {/* proportional line drawn from the origin */}
              <line
                x1={G.ox}
                y1={G.oy}
                x2={G.lineEndX}
                y2={G.lineEndY}
                stroke="#06B6D4"
                strokeWidth={8}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - draw}
              />
              {/* projections of the data dot */}
              <line x1={dotX} y1={dotY} x2={dotX} y2={G.oy} stroke="#06B6D4" strokeWidth={3} strokeDasharray="8 8" strokeOpacity={0.6} />
              <line x1={dotX} y1={dotY} x2={G.ox} y2={dotY} stroke="#06B6D4" strokeWidth={3} strokeDasharray="8 8" strokeOpacity={0.6} />
              <circle cx={dotX} cy={dotY} r={26} fill="url(#vi-dot-glow)" />
              <circle cx={dotX} cy={dotY} r={11} fill="#06B6D4" stroke="#CFFAFE" strokeWidth={4} />
            </svg>
          ) : null}

          <RelPill left={930} symbol="V ↑  ➔  I ↑" caption="ভোল্টেজ বাড়লে কারেন্ট বাড়ে" border="#F59E0B" bg="#FFFBEB" scale={pillV} />
          <RelPill left={1380} symbol="R ↑  ➔  I ↓" caption="রোধ বাড়লে কারেন্ট কমে" border="#F97316" bg="#FFF7ED" scale={pillR} />

          {/* hero formula banner with a golden highlight sweep */}
          {formulaPop > 0 ? (
            <div
              style={{
                position: "absolute",
                left: 930,
                top: 795,
                width: 880,
                height: 110,
                borderRadius: 32,
                border: `3px solid #FACC15`,
                background: "#FFFDF5",
                boxShadow: "0 14px 30px rgba(250, 204, 21, 0.25)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 40,
                transformOrigin: "50% 50%",
                transform: `scale(${(0.85 + 0.15 * formulaPop).toFixed(4)})`,
                opacity: clamp01(formulaPop * 1.5),
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -20,
                  left: -360 + 1320 * sweep,
                  width: 360,
                  height: 150,
                  background: "linear-gradient(100deg, rgba(250,204,21,0) 0%, rgba(250,204,21,0.55) 50%, rgba(250,204,21,0) 100%)",
                  transform: "skewX(-20deg)",
                  pointerEvents: "none",
                }}
              />
              <div style={{ fontFamily: TITLE_FONT, fontWeight: 800, fontSize: 60, lineHeight: 1.1, color: COLORS.slate, whiteSpace: "nowrap" }}>V = I × R</div>
              <div style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: 28, lineHeight: 1.2, color: COLORS.slateSoft, whiteSpace: "nowrap" }}>ভোল্টেজ = কারেন্ট × রোধ</div>
            </div>
          ) : null}
        </div>
      </div>

      {/* gentle sparkles around the mini circuit & card */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
        {SPARKLES.map((s, i) => {
          const p = (t - (c.sparkles + s.delay)) / 0.75;
          if (p <= 0 || p >= 1) return null;
          const sc = Math.sin(p * Math.PI) * s.size;
          return (
            <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${(p * 90).toFixed(1)}) scale(${sc.toFixed(3)})`} opacity={Math.sin(p * Math.PI)}>
              <path d={StarPath} fill={s.color} />
            </g>
          );
        })}
      </svg>
    </>
  );
};
