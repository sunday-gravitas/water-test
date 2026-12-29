import React from "react";
import { AbsoluteFill } from "remotion";
import { PillBadge } from "../../components/PillBadge";
import { CircuitSVG } from "../../components/ohm/CircuitSVG";
import { OHM_CUES, OHM_SCENES } from "../../data/ohm_timing";
import { clamp01, interp, popIn, secToFrame } from "../../utils/anim";
import { ohmStateAt } from "../../utils/ohmPhysics";
import type { OhmSceneProps } from "./OhmScene1Water";

/** 0→1→0 emphasis envelope that starts at `start` and lasts `dur` seconds. */
const window01 = (t: number, start: number, dur: number): number => interp(t, [start, start + 0.35, start + dur - 0.5, start + dur], [0, 1, 1, 0]);

const DownArrowIcon: React.FC = () => (
  <svg width={34} height={34} viewBox="0 0 34 34" style={{ display: "block", flexShrink: 0 }}>
    <line x1={17} y1={5} x2={17} y2={24} stroke="#EF4444" strokeWidth={4.5} strokeLinecap="round" />
    <polygon points="7,21 27,21 17,31" fill="#EF4444" />
  </svg>
);

/**
 * Scenes 2–4 — the electric circuit. Badges are anchored to fixed spots around the loop and
 * "swap" in place as the narration progresses (voltage → current → resistance → 2× → hot → dim).
 */
export const OhmCircuitStage: React.FC<OhmSceneProps & { badges: number }> = ({ frame, fps, t, badges }) => {
  const c = OHM_CUES;
  const S = OHM_SCENES;
  const state = ohmStateAt(frame);
  const pop = (cue: number) => popIn(frame, fps, secToFrame(cue, fps));
  const swap = (cue: number) => 1 - clamp01((t - cue) / 0.4); // old badge fades as the new one pops

  const cell2 = clamp01(pop(c.batterySnap));
  const slider = clamp01(pop(c.slider));
  const pinchGuides = window01(t, c.pinchGuides, 2.4);
  const batteryGlow = Math.max(window01(t, c.voltageBadge, 3.0), window01(t, c.batterySnap, 3.0));
  const ammeterRing = Math.max(window01(t, c.ammeterCallout, 3.2), window01(t, c.needleDrop, 3.0));
  const bulbRing = Math.max(window01(t, c.bulbCallout, 3.2), window01(t, c.dimBulb, 2.6));
  const resistorRing = Math.max(window01(t, c.resistanceBadge, 3.0), window01(t, c.slider, 3.0));
  const electronPulse = window01(t, c.currentBadge, 3.0);

  const ammeterBadge = { x: 680, y: 90 };
  const bulbBadge = { x: 1530, y: 160 };
  const batteryBadge = { x: 205, y: 560 };
  const resistorBadge = { x: 960, y: 616 };

  return (
    <AbsoluteFill>
      <CircuitSVG
        frame={frame}
        state={state}
        cell2={cell2}
        slider={slider}
        pinchGuides={pinchGuides}
        batteryGlow={batteryGlow}
        ammeterRing={ammeterRing}
        bulbRing={bulbRing}
        resistorRing={resistorRing}
        electronPulse={electronPulse}
        compact={t >= S.scene5.start}
      />
      {/* badges (hidden once the circuit shrinks for the summary split) */}
      <AbsoluteFill style={{ opacity: badges, pointerEvents: "none" }}>
        <PillBadge x={batteryBadge.x} y={batteryBadge.y} text="ভোল্টেজ (V)" subLabel="ব্যাটারির চাপ" color="#F59E0B" scale={pop(c.voltageBadge)} opacity={swap(c.batterySnap)} />
        <PillBadge x={batteryBadge.x} y={batteryBadge.y} text="ভোল্টেজ ২×" subLabel="1.5 V ➔ 3.0 V" color="#F59E0B" scale={pop(c.batterySnap)} />

        <PillBadge x={1715} y={560} text="কারেন্ট (I)" subLabel="ইলেকট্রনের স্রোত" color="#06B6D4" scale={pop(c.currentBadge)} opacity={1 - clamp01((t - c.ammeterCallout) / 0.4)} />

        <PillBadge x={resistorBadge.x} y={resistorBadge.y} text="রোধ / রেজিস্ট্যান্স (R)" subLabel="চলার পথের বাধা" color="#64748B" scale={pop(c.resistanceBadge)} opacity={swap(c.slider)} fontSize={38} />
        <PillBadge x={resistorBadge.x} y={resistorBadge.y} text="রোধ ৩× বাড়লো" subLabel="1.5 Ω ➔ 4.5 Ω" color="#F97316" scale={pop(c.slider)} />
        <PillBadge x={1450} y={925} text="গরম হয়ে লাল" color="#EF4444" scale={pop(c.hotBadge)} />

        <PillBadge x={ammeterBadge.x} y={ammeterBadge.y} text="কারেন্ট ২×" subLabel="1.0 A ➔ 2.0 A" color="#06B6D4" scale={pop(c.ammeterCallout)} opacity={swap(c.needleDrop)} />
        <PillBadge x={ammeterBadge.x} y={ammeterBadge.y} text="কারেন্ট কমলো" subLabel="2.0 A ➔ 0.67 A" color="#EF4444" icon={<DownArrowIcon />} scale={pop(c.needleDrop)} />

        <PillBadge x={bulbBadge.x} y={bulbBadge.y} text="বেশি উজ্জ্বল!" color="#FACC15" scale={pop(c.bulbCallout)} opacity={swap(c.dimBulb)} />
        <PillBadge x={bulbBadge.x} y={bulbBadge.y} text="আলো কমলো" color="#F59E0B" scale={pop(c.dimBulb)} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
