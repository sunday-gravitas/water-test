import React from "react";
import { COLORS } from "../../utils/fonts";
import { WATER, elevationAt, pinchAt, pressureAt, waterPhaseAt } from "../../utils/ohmPhysics";
import { hashSeed, mulberry32, range } from "../../utils/prng";
import { lerp } from "../../utils/anim";

/** Seeded bubbles rising inside the tank (pure function of time). */
const BUBBLES = Array.from({ length: 10 }, (_, i) => {
  const r = mulberry32(hashSeed(71, i));
  return { x: range(r, 0.12, 0.88), speed: range(r, 28, 60), offset: r() * 200, size: range(r, 3, 7) };
});

/** Half-height of the pipe channel at x (morphs with the valve pinch). */
export const channelHalfHeight = (x: number, pinch: number): number => {
  const W = WATER;
  const d = (x - W.valveX) / 100;
  const bump = Math.abs(d) < 1 ? Math.cos((d * Math.PI) / 2) ** 2 : 0;
  return W.pipeHalfH - pinch * 28 * bump;
};

const edgePoints = (pinch: number, sign: 1 | -1): string[] => {
  const W = WATER;
  const pts: string[] = [];
  for (let x = W.pipeX1; x <= W.pipeX2; x += 20) pts.push(`${x} ${W.pipeY + sign * channelHalfHeight(x, pinch)}`);
  pts.push(`${W.pipeX2} ${W.pipeY + sign * channelHalfHeight(W.pipeX2, pinch)}`);
  return pts;
};

/** Top wall (left → right). */
const edgePath = (pinch: number, sign: 1 | -1): string => edgePoints(pinch, sign).join(" L ");

/** Closed channel: top wall left→right, bottom wall right→left. */
const channelPath = (pinch: number): string => `M ${edgePath(pinch, -1)} L ${edgePoints(pinch, 1).reverse().join(" L ")} Z`;

export interface WaterSystemSVGProps {
  frame: number;
  t: number;
}

/** Water-pipe analogy: elevated tank on a telescoping stand, pressure gauge, morphing pipe + valve. */
export const WaterSystemSVG: React.FC<WaterSystemSVGProps> = ({ frame, t }) => {
  const W = WATER;
  const elevation = elevationAt(t);
  const pinch = pinchAt(t);
  const pressure = pressureAt(t);
  const tankBottom = lerp(W.tankBottomLow, W.tankBottomHigh, elevation);
  const tankTop = tankBottom - W.tankH;
  const hubY = 470 + lerp(-90, 0, pinch); // handwheel descends as the valve closes
  const wheelTop = W.pipeY - channelHalfHeight(W.valveX, pinch);
  const gaugeCx = W.tankX2 + 56;
  const gaugeCy = tankBottom - 100;
  const needleA = (-60 + 120 * pressure) * (Math.PI / 180);

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <defs>
        <linearGradient id="water-tank-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id="water-stream-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0EA5E9" stopOpacity={0.35} />
          <stop offset="1" stopColor="#38BDF8" stopOpacity={0.35} />
        </linearGradient>
        <clipPath id="pipe-channel-clip">
          <path d={channelPath(pinch)} />
        </clipPath>
        <clipPath id="tank-clip">
          <rect x={W.tankX1 + 6} y={tankTop + 6} width={W.tankX2 - W.tankX1 - 12} height={W.tankH - 12} rx={18} />
        </clipPath>
      </defs>

      {/* ground + shadow */}
      <line x1={60} y1={W.floorY} x2={1860} y2={W.floorY} stroke={COLORS.slate} strokeOpacity={0.18} strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={430} cy={W.floorY + 6} rx={120} ry={9} fill={COLORS.shadow} />

      {/* stand: fixed outer post + telescoping inner post */}
      <rect x={336} y={W.floorY - 14} width={128} height={16} rx={6} fill="#475569" />
      <rect x={387} y={760} width={46} height={W.floorY - 14 - 760} rx={6} fill="#475569" />
      <rect x={396} y={tankBottom - 4} width={28} height={770 - tankBottom} rx={6} fill="#94A3B8" />

      {/* outlet pipe from tank bottom to the horizontal pipe (stretches with the tank) */}
      <rect x={522} y={tankBottom - 6} width={44} height={746 - tankBottom} rx={4} fill="#CBD5E1" stroke="#475569" strokeWidth={6} />

      {/* horizontal pipe channel: walls morph with the pinch */}
      <path d={channelPath(pinch)} fill="url(#water-stream-grad)" />
      <g clipPath="url(#pipe-channel-clip)">
        {/* water dashes: speed comes from the integrated flow phase */}
        {Array.from({ length: W.particles }, (_, i) => {
          const u = (waterPhaseAt(frame) + i / W.particles) % 1;
          const x = W.pipeX1 + u * (W.pipeX2 - W.pipeX1);
          const hh = channelHalfHeight(x, pinch);
          const row = i % 2 === 0 ? -1 : 1;
          const y = W.pipeY + row * 15 * (hh / W.pipeHalfH);
          const h = 20 * Math.sqrt(hh / W.pipeHalfH);
          return <rect key={i} x={x - 28} y={y - h / 2} width={56} height={h} rx={h / 2} fill={i % 2 ? "#38BDF8" : "#0EA5E9"} fillOpacity={0.9} />;
        })}
      </g>
      <path d={`M ${edgePath(pinch, -1)}`} fill="none" stroke="#475569" strokeWidth={10} strokeLinecap="round" />
      <path d={`M ${edgePath(pinch, 1)}`} fill="none" stroke="#475569" strokeWidth={10} strokeLinecap="round" />
      {/* pipe end flange */}
      <rect x={1834} y={W.pipeY - W.pipeHalfH - 8} width={14} height={2 * W.pipeHalfH + 16} rx={4} fill="#94A3B8" />

      {/* tank */}
      <g>
        <rect x={W.tankX1 + 14} y={tankTop + 18} width={W.tankX2 - W.tankX1} height={W.tankH} rx={22} fill={COLORS.shadow} />
        <rect x={W.tankX1} y={tankTop} width={W.tankX2 - W.tankX1} height={W.tankH} rx={22} fill="#FFFFFF" fillOpacity={0.4} stroke="#475569" strokeWidth={6} />
        <g clipPath="url(#tank-clip)">
          <rect x={W.tankX1} y={tankTop + 24} width={W.tankX2 - W.tankX1} height={W.tankH} fill="url(#water-tank-grad)" fillOpacity={0.8} />
          <rect x={W.tankX1} y={tankTop + 24} width={W.tankX2 - W.tankX1} height={14} fill="#FFFFFF" fillOpacity={0.35} />
          {BUBBLES.map((b, i) => {
            const rise = (t * b.speed + b.offset) % (W.tankH - 50);
            const cy = tankBottom - 14 - rise;
            return <circle key={i} cx={W.tankX1 + b.x * (W.tankX2 - W.tankX1)} cy={cy} r={b.size} fill="#FFFFFF" fillOpacity={0.45 * (1 - rise / W.tankH)} />;
          })}
        </g>
        <rect x={W.tankX1 + 22} y={tankTop + 30} width={14} height={W.tankH - 70} rx={7} fill="#FFFFFF" fillOpacity={0.5} />
      </g>

      {/* pressure gauge on the tank wall (rises with elevation) */}
      <g transform={`translate(${gaugeCx} ${gaugeCy})`}>
        <line x1={-56} y1={0} x2={-20} y2={0} stroke="#475569" strokeWidth={10} />
        <circle r={46} fill="#FFFFFF" stroke="#475569" strokeWidth={6} />
        {Array.from({ length: 7 }, (_, k) => {
          const a = (-60 + k * 20) * (Math.PI / 180);
          return <line key={k} x1={38 * Math.sin(a)} y1={-38 * Math.cos(a)} x2={30 * Math.sin(a)} y2={-30 * Math.cos(a)} stroke="#475569" strokeWidth={k % 3 === 0 ? 4 : 2} strokeLinecap="round" />;
        })}
        <line x1={0} y1={0} x2={30 * Math.sin(needleA)} y2={-30 * Math.cos(needleA)} stroke="#EF4444" strokeWidth={5} strokeLinecap="round" />
        <circle r={6} fill="#0F172A" />
        <text x={0} y={30} textAnchor="middle" fontFamily='"Hind Siliguri", "Noto Sans Bengali", sans-serif' fontSize={20} fontWeight={700} fill={COLORS.slateSoft}>
          চাপ
        </text>
      </g>

      {/* red screw valve: threaded stem from the handwheel down to the (pinched) pipe wall */}
      <g>
        <rect x={W.valveX - 9} y={hubY + 6} width={18} height={wheelTop - hubY - 6 + 6} rx={4} fill="#B91C1C" />
        {Array.from({ length: 14 }, (_, k) => {
          const y = hubY + 44 + k * 22;
          return y < wheelTop - 4 ? <line key={k} x1={W.valveX - 9} y1={y} x2={W.valveX + 9} y2={y} stroke="#7F1D1D" strokeWidth={3} /> : null;
        })}
        <ellipse cx={W.valveX} cy={hubY + 78} rx={78} ry={20} fill="#EF4444" stroke="#B91C1C" strokeWidth={5} />
        <ellipse cx={W.valveX} cy={hubY + 72} rx={78} ry={20} fill="#F87171" />
        <ellipse cx={W.valveX} cy={hubY + 72} rx={24} ry={8} fill="#B91C1C" />
        <rect x={W.valveX - 6} y={hubY} width={12} height={74} rx={5} fill="#B91C1C" />
        <ellipse cx={W.valveX} cy={hubY} rx={30} ry={10} fill="#F87171" stroke="#B91C1C" strokeWidth={4} />
      </g>
    </svg>
  );
};
