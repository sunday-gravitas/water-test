import React from "react";
import { BODY_FONT, TITLE_FONT } from "../../utils/fonts";
import { CIRCUIT, COMPONENTS, OHM, inBatteryGap, needleAngle, pointOnLoop } from "../../utils/ohmPhysics";
import type { OhmFrameState } from "../../utils/ohmPhysics";
import { clamp01, lerp } from "../../utils/anim";

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const lerpColor = (a: string, b: string, t: number): string => {
  const k = clamp01(t);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return `rgb(${Math.round(lerp(ar, br, k))}, ${Math.round(lerp(ag, bg, k))}, ${Math.round(lerp(ab, bb, k))})`;
};

const { cx, cy, hw, hh, r } = CIRCUIT;
/** Wire loop with the battery gap on the left edge (true circular corners — electrons follow the same arcs). */
const WIRE_PATH = [
  `M ${cx - hw} ${COMPONENTS.battery.y + 50}`,
  `L ${cx - hw} ${cy + hh - r}`,
  `A ${r} ${r} 0 0 0 ${cx - hw + r} ${cy + hh}`,
  `L ${cx + hw - r} ${cy + hh}`,
  `A ${r} ${r} 0 0 0 ${cx + hw} ${cy + hh - r}`,
  `L ${cx + hw} ${cy - hh + r}`,
  `A ${r} ${r} 0 0 0 ${cx + hw - r} ${cy - hh}`,
  `L ${cx - hw + r} ${cy - hh}`,
  `A ${r} ${r} 0 0 0 ${cx - hw} ${cy - hh + r}`,
  `L ${cx - hw} ${COMPONENTS.battery.y2 - 50}`,
].join(" ");

export interface CircuitSVGProps {
  frame: number;
  state: OhmFrameState;
  /** 0..1 spring progress of the second cell snapping in. */
  cell2: number;
  /** 0..1 entrance of the resistance slider. */
  slider: number;
  /** 0..1 opacity of the "narrowed path" pinch guides on the resistor. */
  pinchGuides: number;
  batteryGlow: number;
  ammeterRing: number;
  bulbRing: number;
  resistorRing: number;
  /** 0..1 pulsing emphasis of the electron stream. */
  electronPulse: number;
  /** Mini circuit (scene 5): hides readouts and the slider. */
  compact?: boolean;
}

const CalloutRing: React.FC<{ r: number; color: string; opacity: number; frame: number; cy?: number; ry?: number }> = ({ r: r0, color, opacity, frame, cy: cy0 = 0, ry }) =>
  opacity > 0 ? (
    <ellipse
      cx={0}
      cy={cy0}
      rx={r0 + 3 * Math.sin(frame * 0.35)}
      ry={(ry ?? r0) + 3 * Math.sin(frame * 0.35)}
      fill="none"
      stroke={color}
      strokeWidth={6}
      strokeDasharray="18 12"
      strokeDashoffset={-frame * 0.8}
      strokeLinecap="round"
      opacity={opacity}
    />
  ) : null;

const BatteryCell: React.FC<{ x: number; y: number; opacity: number; glow: number }> = ({ x, y, opacity, glow }) =>
  opacity <= 0 ? null : (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      {glow > 0 ? <circle r={84} fill="#F59E0B" fillOpacity={0.3 * glow} /> : null}
      <rect x={-14} y={-40} width={28} height={10} rx={3} fill="#B45309" />
      <rect x={-48} y={-32} width={96} height={64} rx={10} fill="#F59E0B" stroke="#B45309" strokeWidth={4} />
      <rect x={-40} y={-25} width={13} height={50} rx={6} fill="#FFFFFF" fillOpacity={0.32} />
      <text x={0} y={9} textAnchor="middle" fontFamily={BODY_FONT} fontSize={26} fontWeight={700} fill="#0F172A">
        1.5 V
      </text>
      <rect x={-14} y={32} width={28} height={7} rx={3} fill="#B45309" />
      <text x={62} y={-26} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={30} fontWeight={800} fill="#B45309">
        +
      </text>
      <text x={62} y={50} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={30} fontWeight={800} fill="#B45309">
        –
      </text>
    </g>
  );

/**
 * The electric circuit: rounded wire loop, 24 phase-integrated electrons, battery pack,
 * analog ammeter (spring-damped needle), incandescent bulb (power-driven glow) and the
 * zigzag resistor with thermal state + slider. All state comes from ohmPhysics tables.
 */
export const CircuitSVG: React.FC<CircuitSVGProps> = ({ frame, state, cell2, slider, pinchGuides, batteryGlow, ammeterRing, bulbRing, resistorRing, electronPulse, compact = false }) => {
  const am = COMPONENTS.ammeter;
  const bl = COMPONENTS.bulb;
  const rs = COMPONENTS.resistor;
  const b = clamp01(state.brightness);
  const heat = clamp01(state.heat);
  const angle = needleAngle(state.needle);
  const knobX = 760 + 300 * clamp01((state.R - OHM.R0) / (3 * OHM.R0));
  const pulse = 1 + 0.45 * electronPulse * Math.abs(Math.sin(frame * 0.5));

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <radialGradient id="bulb-glow">
          <stop offset="0" stopColor="#FEF08A" stopOpacity={0.95} />
          <stop offset="0.45" stopColor="#FACC15" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FACC15" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* wire loop */}
      <path d={WIRE_PATH} fill="none" stroke="#1E293B" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />

      {/* electrons: evenly spaced on the loop, position = integrated phase (no teleporting) */}
      {Array.from({ length: OHM.ELECTRONS }, (_, i) => {
        const u = (state.phase + i / OHM.ELECTRONS) % 1;
        if (inBatteryGap(u)) return null;
        const p = pointOnLoop(u);
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={16 * pulse} fill="#06B6D4" fillOpacity={0.22} />
            <circle cx={p.x} cy={p.y} r={9 * pulse} fill="#06B6D4" />
            <circle cx={p.x - 2.5} cy={p.y - 2.5} r={4 * pulse} fill="#CFFAFE" />
          </g>
        );
      })}

      {/* battery pack (left edge) */}
      <BatteryCell x={COMPONENTS.battery.x} y={COMPONENTS.battery.y} opacity={1} glow={batteryGlow} />
      <BatteryCell x={lerp(-220, COMPONENTS.battery.x, cell2)} y={COMPONENTS.battery.y2} opacity={clamp01(cell2 * 2)} glow={batteryGlow} />

      {/* analog ammeter */}
      <g transform={`translate(${am.x} ${am.y})`}>
        <CalloutRing r={am.r + 14} color="#F59E0B" opacity={ammeterRing} frame={frame} />
        <circle r={am.r} fill="#FFFFFF" stroke="#1E293B" strokeWidth={6} />
        {Array.from({ length: 13 }, (_, k) => {
          const a = ((-65 + (k * 130) / 12) * Math.PI) / 180;
          const major = k % 3 === 0;
          const r0 = am.r - 6;
          const r1 = am.r - (major ? 22 : 14);
          return <line key={k} x1={r0 * Math.sin(a)} y1={-r0 * Math.cos(a)} x2={r1 * Math.sin(a)} y2={-r1 * Math.cos(a)} stroke="#0F172A" strokeWidth={major ? 4 : 2} strokeLinecap="round" />;
        })}
        {["0", "0.5", "1", "1.5", "2"].map((lab, k) => {
          const a = ((-65 + k * 32.5) * Math.PI) / 180;
          return (
            <text key={lab} x={60 * Math.sin(a)} y={-60 * Math.cos(a) + 8} textAnchor="middle" fontFamily={BODY_FONT} fontSize={24} fontWeight={600} fill="#0F172A">
              {lab}
            </text>
          );
        })}
        <line x1={0} y1={42} x2={0} y2={30 - 66} stroke="#EF4444" strokeWidth={5} strokeLinecap="round" transform={`rotate(${angle.toFixed(2)} 0 30)`} />
        <circle cx={0} cy={30} r={9} fill="#0F172A" />
        <text x={0} y={am.r - 2} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={26} fontWeight={700} fill="#0F172A">
          A
        </text>
      </g>
      {!compact ? (
        <g>
          <rect x={am.x - 74} y={am.y + 122} width={148} height={48} rx={24} fill="#FFFFFF" stroke="#1E293B" strokeWidth={3} />
          <text x={am.x} y={am.y + 155} textAnchor="middle" fontFamily={BODY_FONT} fontSize={26} fontWeight={700} fill="#0F172A">
            {`${state.needle.toFixed(2)} A`}
          </text>
        </g>
      ) : null}

      {/* incandescent bulb */}
      <g transform={`translate(${bl.x} ${bl.y})`}>
        <circle cx={0} cy={-78} r={58 + 100 * b} fill="url(#bulb-glow)" opacity={b} />
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4 + Math.PI / 8;
          const r0 = 68;
          const r1 = 68 + 80 * b;
          return b > 0.02 ? <line key={k} x1={r0 * Math.cos(a)} y1={-78 + r0 * Math.sin(a)} x2={r1 * Math.cos(a)} y2={-78 + r1 * Math.sin(a)} stroke="#FACC15" strokeWidth={6} strokeLinecap="round" strokeOpacity={0.85 * b} /> : null;
        })}
        <CalloutRing r={58 + 14} color="#F59E0B" opacity={bulbRing} frame={frame} cy={-78} />
        <rect x={-26} y={-38} width={52} height={40} rx={6} fill="#94A3B8" stroke="#475569" strokeWidth={3} />
        <g stroke="#475569" strokeWidth={2} strokeOpacity={0.7}>
          <line x1={-22} y1={-28} x2={22} y2={-28} />
          <line x1={-22} y1={-18} x2={22} y2={-18} />
          <line x1={-22} y1={-8} x2={22} y2={-8} />
        </g>
        <circle cx={0} cy={-78} r={58} fill={lerpColor("#FFFFFF", "#FEF08A", b)} fillOpacity={0.6 + 0.3 * b} stroke="#94A3B8" strokeWidth={4} />
        <path d="M -16 -40 L -16 -68 L -8 -94 L 0 -68 L 8 -94 L 16 -68 L 16 -40" fill="none" stroke={lerpColor("#64748B", "#FFFFFF", b)} strokeWidth={4 + 2 * b} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={-26} cy={-104} r={10} fill="#FFFFFF" fillOpacity={0.8} />
      </g>

      {/* zigzag resistor with thermal state */}
      <g transform={`translate(${rs.x} ${rs.y})`}>
        <CalloutRing r={188} ry={56} color="#F59E0B" opacity={resistorRing} frame={frame} />
        {heat > 0.02 ? <rect x={-162} y={-46} width={324} height={92} rx={30} fill="#F97316" fillOpacity={0.28 * heat} /> : null}
        <rect x={-148} y={-34} width={296} height={68} rx={22} fill={lerpColor("#E2E8F0", "#FDBA74", heat)} stroke="#475569" strokeWidth={4} />
        <polyline points="-128,0 -107,-28 -64,28 -21,-28 22,28 65,-28 108,28 129,0" fill="none" stroke={lerpColor("#475569", "#DC2626", heat)} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        {heat > 0.02
          ? [0, 1, 2].map((k) => {
              const rise = (frame * 1.3 + k * 15) % 46;
              const x = -80 + k * 80 + Math.sin(frame * 0.2 + k) * 6;
              return <path key={k} d={`M ${x} ${-42 - rise} q 8 -14 0 -28 q -8 -14 0 -28`} fill="none" stroke="#EF4444" strokeWidth={5} strokeLinecap="round" strokeOpacity={heat * (1 - rise / 46)} />;
            })
          : null}
        {pinchGuides > 0.01 ? (
          <g stroke="#EF4444" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={pinchGuides} strokeDasharray="14 10">
            <path d="M -196 -44 L -168 0 L -196 44" />
            <path d="M 196 -44 L 168 0 L 196 44" />
          </g>
        ) : null}
      </g>

      {/* resistance slider beneath the resistor */}
      {!compact && slider > 0.01 ? (
        <g opacity={clamp01(slider * 1.5)} transform={`translate(0 ${lerp(70, 0, slider)})`}>
          <text x={738} y={966} textAnchor="end" fontFamily={TITLE_FONT} fontSize={30} fontWeight={700} fill="#0F172A">
            R
          </text>
          <rect x={760} y={948} width={300} height={14} rx={7} fill="#CBD5E1" />
          <rect x={760} y={948} width={Math.max(14, knobX - 760)} height={14} rx={7} fill="#F59E0B" />
          <circle cx={knobX} cy={955} r={18} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={4} />
          <rect x={1092} y={930} width={156} height={50} rx={25} fill="#FFFFFF" stroke="#475569" strokeWidth={3} />
          <text x={1170} y={964} textAnchor="middle" fontFamily={BODY_FONT} fontSize={26} fontWeight={700} fill="#0F172A">
            {`R = ${state.R.toFixed(1)} Ω`}
          </text>
        </g>
      ) : null}
    </svg>
  );
};
