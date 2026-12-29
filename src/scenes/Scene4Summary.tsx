import React from "react";
import { DenseDotsIcon, PillBadge, SparseDotsIcon, StarPath } from "../components/PillBadge";
import { BODY_FONT, COLORS, TITLE_FONT } from "../utils/fonts";
import { clamp01, popIn, secToFrame } from "../utils/anim";
import { hashSeed, mulberry32, range } from "../utils/prng";
import { SceneProps } from "./Scene1Perfume";

const CARD = { x: 720, y: 150, w: 1090, h: 595 };
const CENTER_X = CARD.x + CARD.w / 2; // 1265

const FlowPill: React.FC<{ left: number; top: number; width: number; icon: React.ReactNode; text: string; border: string; bg: string }> = ({ left, top, width, icon, text, border, bg }) => (
  <div style={{ position: "absolute", left, top, width, height: 96, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, borderRadius: 999, border: `3px solid ${border}`, background: bg, fontFamily: TITLE_FONT, fontWeight: 700, fontSize: 38, color: COLORS.slate, whiteSpace: "nowrap", boxSizing: "border-box" }}>
    {icon}
    {text}
  </div>
);

const SPARKLES = Array.from({ length: 16 }, (_, i) => {
  const r = mulberry32(hashSeed(55, i));
  const aroundGlass = i % 2 === 0;
  return {
    x: aroundGlass ? range(r, 110, 560) : range(r, 680, 1850),
    y: aroundGlass ? range(r, 300, 820) : range(r, 110, 790),
    size: range(r, 0.8, 1.5),
    color: [COLORS.sunburst, COLORS.coral, COLORS.sky, COLORS.lavender][i % 4],
    delay: (i / 16) * 1.3,
  };
});

/** Summary card: definition header, high→low flow diagram, takeaway banner + sparkles. */
export const Scene4Summary: React.FC<SceneProps> = ({ frame, fps, T }) => {
  const t = frame / fps;
  const c = T.cues;
  const cardPop = popIn(frame, fps, secToFrame(c.summaryCard, fps));
  if (cardPop <= 0) return null;
  const headPop = popIn(frame, fps, secToFrame(c.definitionHeader, fps));
  const flowPop = popIn(frame, fps, secToFrame(c.flowDiagram, fps));
  const takePop = popIn(frame, fps, secToFrame(c.takeawayBanner, fps));
  const flowSlide = (1 - flowPop) * 40;

  return (
    <>
      {/* card */}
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
          transform: `translateX(${((1 - cardPop) * 90).toFixed(2)}px) scale(${(0.92 + 0.08 * cardPop).toFixed(4)})`,
          opacity: clamp01(cardPop * 1.6),
        }}
      >
        {/* children live in screen (1920×1080) coordinates; this layer undoes the card offset */}
        <div style={{ position: "absolute", left: -CARD.x, top: -CARD.y, width: 1920, height: 1080 }}>
        {/* accent strip */}
        <div style={{ position: "absolute", left: CARD.x, top: CARD.y + 36, height: CARD.h - 72, width: 10, borderRadius: 10, background: COLORS.ink, opacity: 0.9 }} />

        {/* header pill: pops when "ব্যাপন" is spoken */}
        <PillBadge x={CENTER_X} y={CARD.y + 40} text="ব্যাপন (Diffusion)" color={COLORS.ink} weight={800} fontSize={48} scale={headPop} />

        {/* flow diagram: [উচ্চ ঘনত্ব] ━━━▶ [নিম্ন ঘনত্ব] */}
        {flowPop > 0 ? (
          <div style={{ position: "absolute", inset: 0, opacity: clamp01(flowPop * 1.5), transform: `translateX(${flowSlide.toFixed(2)}px)` }}>
            <FlowPill left={785} top={395} width={380} icon={<DenseDotsIcon />} text="উচ্চ ঘনত্ব" border={COLORS.ink} bg="#DBEAFE" />
            <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
              <line x1={1185} y1={443} x2={1325} y2={443} stroke={COLORS.slate} strokeWidth={10} strokeLinecap="round" strokeDasharray="26 18" strokeDashoffset={-frame * 1.5} />
              <polygon points={`1325,${443 - 17} ${1352},443 1325,${443 + 17}`} fill={COLORS.slate} />
            </svg>
            <FlowPill left={1365} top={395} width={380} icon={<SparseDotsIcon />} text="নিম্ন ঘনত্ব" border={COLORS.mid} bg="#F0F7FF" />
          </div>
        ) : null}

        {/* takeaway banner */}
        {takePop > 0 ? (
          <div
            style={{
              position: "absolute",
              left: 785,
              width: 1745 - 785,
              top: 610,
              height: 80,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              border: `3px solid ${COLORS.mid}`,
              background: "#EFF6FF",
              fontFamily: BODY_FONT,
              fontWeight: 600,
              fontSize: 36,
              color: COLORS.slate,
              whiteSpace: "nowrap",
              transformOrigin: "50% 50%",
              transform: `scale(${(0.85 + 0.15 * takePop).toFixed(4)})`,
              opacity: clamp01(takePop * 1.5),
            }}
          >
            সমান ঘনত্ব না হওয়া পর্যন্ত চলতেই থাকে
          </div>
        ) : null}
        </div>
      </div>

      {/* celebratory sparkles around the glass & card */}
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
