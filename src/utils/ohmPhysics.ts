/**
 * ohmPhysics.ts — TRUE COUPLED PHYSICS ENGINE for OhmLawVideo.
 *
 * Every animated quantity is a pure, deterministic function of time (or of the frame via
 * tables precomputed once below). Nothing here uses Math.random().
 *
 *   voltage(t)      1.5 V → 3.0 V   (second cell snaps in)
 *   resistance(t)   1.5 Ω → 4.5 Ω   (three staged ramps following the narration)
 *   current(t)      = voltage(t) / resistance(t)
 *
 * Electron motion is PHASE-INTEGRATED: phase[f] = Σ current(f)·k/fps. Because the loop
 * position is the integral of the current, electrons accelerate / decelerate smoothly and
 * never jump when V or R change (frame × current(frame) would teleport them).
 */
import { OHM_CUES, OHM_FPS, OHM_TOTAL_FRAMES } from "../data/ohm_timing";
import { clamp01, easeInOut } from "./anim";

export const OHM = {
  V0: 1.5, // Volts per cell
  R0: 1.5, // Ohms
  I_MAX: 2.0, // full-scale current of the ammeter
  ELECTRONS: 24,
  LOOPS_PER_SEC_AT_1A: 0.11,
} as const;

/** Rounded-rectangle circuit loop (screen space of the circuit layer). */
export const CIRCUIT = { cx: 960, cy: 590, hw: 550, hh: 280, r: 60 } as const;

/** Water analogy geometry (screen space of the water layer). */
export const WATER = {
  pipeX1: 500,
  pipeX2: 1840,
  pipeY: 780,
  pipeHalfH: 40,
  valveX: 1200,
  tankX1: 230,
  tankX2: 570,
  tankH: 220,
  tankBottomLow: 720,
  tankBottomHigh: 540,
  floorY: 900,
  particles: 22,
  loopsPerSecAtFlow1: 0.45,
} as const;

const C = OHM_CUES;
const FPS = OHM_FPS;
const N = OHM_TOTAL_FRAMES;
const DT = 1 / FPS;

const smooth = (t: number, start: number, dur: number): number => easeInOut(clamp01((t - start) / dur));

// --- continuous input curves ---------------------------------------------------------------

/** Battery voltage in volts: doubles when the second cell snaps in. */
export const voltageAt = (t: number): number => OHM.V0 * (1 + smooth(t, C.batterySnap, 0.5));

/**
 * Resistance in ohms — three staged ramps so the visuals follow the narration:
 * slider ("রোধ বাড়িয়ে দিই") → "ইলেকট্রনের গতি কমে" → "কাঁটা নিচে নামবে".
 */
export const resistanceAt = (t: number): number =>
  OHM.R0 * (1 + 0.5 * smooth(t, C.slider, 1.0) + 0.5 * smooth(t, C.slowdown - 0.3, 1.0) + smooth(t, C.needleDrop - 0.4, 0.9));

/** Instantaneous current in amps — Ohm's law. */
export const currentAt = (t: number): number => voltageAt(t) / resistanceAt(t);

// --- water analogy curves ------------------------------------------------------------------

export const elevationAt = (t: number): number => smooth(t, C.tankRise, 3.8);
export const pinchAt = (t: number): number => smooth(t, C.valveDescend + 0.5, 1.5);
/** Relative flow rate: faster with a higher tank, throttled by the valve. */
export const flowAt = (t: number): number => (1 + 0.8 * elevationAt(t)) * (1 - 0.8 * pinchAt(t));
export const pressureAt = (t: number): number => 0.3 + 0.7 * elevationAt(t);

// --- precomputed per-frame tables (memoized once for the whole composition) -----------------

const V = new Float64Array(N);
const R = new Float64Array(N);
const I = new Float64Array(N);
const PHASE = new Float64Array(N);
const NEEDLE = new Float64Array(N);
const BRIGHT = new Float64Array(N);
const HEAT = new Float64Array(N);
const WPHASE = new Float64Array(N);

{
  // spring-damped needle (subtle mechanical micro-overshoot on step changes)
  const omega = 14; // rad/s
  const zeta = 0.6;
  let x = currentAt(0);
  let v = 0;
  let phase = 0;
  let wphase = 0;
  let bright = Math.pow(clamp01(x / OHM.I_MAX), 1.3);
  let heat = 0;
  for (let f = 0; f < N; f++) {
    const t = f * DT;
    V[f] = voltageAt(t);
    R[f] = resistanceAt(t);
    I[f] = V[f] / R[f];
    PHASE[f] = phase;
    phase += (I[f] * OHM.LOOPS_PER_SEC_AT_1A) / FPS;
    WPHASE[f] = wphase;
    wphase += (flowAt(t) * WATER.loopsPerSecAtFlow1) / FPS;

    const a = omega * omega * (I[f] - x) - 2 * zeta * omega * v;
    v += a * DT;
    x += v * DT;
    NEEDLE[f] = x;

    const bTarget = Math.pow(clamp01(I[f] / OHM.I_MAX), 1.3);
    bright += (bTarget - bright) * Math.min(1, DT / 0.5); // filament thermal lag
    BRIGHT[f] = bright;

    const hTarget = clamp01((R[f] - OHM.R0) / (2 * OHM.R0)); // red-hot once R has doubled
    heat += (hTarget - heat) * Math.min(1, DT / 0.8); // resistor body thermal lag
    HEAT[f] = heat;
  }
}

export interface OhmFrameState {
  V: number;
  R: number;
  I: number;
  phase: number;
  needle: number; // amps indicated by the spring-damped needle
  brightness: number; // 0..1 bulb glow
  heat: number; // 0..1 resistor thermal state
}

export const ohmStateAt = (frame: number): OhmFrameState => {
  const f = Math.min(N - 1, Math.max(0, Math.round(frame)));
  return { V: V[f], R: R[f], I: I[f], phase: PHASE[f], needle: NEEDLE[f], brightness: BRIGHT[f], heat: HEAT[f] };
};

export const waterPhaseAt = (frame: number): number => WPHASE[Math.min(N - 1, Math.max(0, Math.round(frame)))];

// --- closed-loop path mapping --------------------------------------------------------------

const { cx, cy, hw, hh, r } = CIRCUIT;
const L_H = 2 * (hw - r); // horizontal straight edge
const L_V = 2 * (hh - r); // vertical straight edge
const ARC = (Math.PI / 2) * r; // quarter-circle corner
export const LOOP_LENGTH = 2 * L_H + 2 * L_V + 4 * ARC;

const SEGS = [L_H, ARC, L_V, ARC, L_H, ARC, L_V, ARC] as const;
const SEG_START = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, b) => a + b, 0));

/**
 * Exact (x, y) on the rounded-rectangle loop for u ∈ [0, 1), walking counter-clockwise
 * (electrons leave the battery's − plate, run along the bottom, up the right, back along the top).
 */
export const pointOnLoop = (u: number): { x: number; y: number } => {
  let s = ((u % 1) + 1) % 1;
  s *= LOOP_LENGTH;
  const [s0, s1, s2, s3, s4, s5, s6] = SEG_START;
  if (s < s1) return { x: cx - hw + r + s, y: cy + hh }; // bottom →
  if (s < s2) {
    const th = Math.PI / 2 - (s - s1) / r;
    return { x: cx + hw - r + r * Math.cos(th), y: cy + hh - r + r * Math.sin(th) };
  }
  if (s < s3) return { x: cx + hw, y: cy + hh - r - (s - s2) }; // right ↑
  if (s < s4) {
    const th = -(s - s3) / r;
    return { x: cx + hw - r + r * Math.cos(th), y: cy - hh + r + r * Math.sin(th) };
  }
  if (s < s5) return { x: cx + hw - r - (s - s4), y: cy - hh }; // top ←
  if (s < s6) {
    const th = -Math.PI / 2 - (s - s5) / r;
    return { x: cx - hw + r + r * Math.cos(th), y: cy - hh + r + r * Math.sin(th) };
  }
  if (s < s6 + L_V) return { x: cx - hw, y: cy - hh + r + (s - s6) }; // left ↓
  const th = Math.PI - ((s - s6 - L_V) / r) * (Math.PI / 2);
  return { x: cx - hw + r + r * Math.cos(th), y: cy + hh - r + r * Math.sin(th) };
};

/** Arc-length position of a point on the left vertical edge at height y (used for the battery gap). */
const sLeftEdge = (y: number) => SEG_START[6] + (y - (cy - hh + r));

/** Loop positions inside the battery gap are hidden (electrons do not travel through the cell). */
const gapA = sLeftEdge(455) / LOOP_LENGTH;
const gapB = sLeftEdge(650) / LOOP_LENGTH;
export const BATTERY_GAP = { y1: 455, y2: 650, u1: Math.min(gapA, gapB), u2: Math.max(gapA, gapB) } as const;
export const inBatteryGap = (u: number): boolean => u > BATTERY_GAP.u1 && u < BATTERY_GAP.u2;

// --- component centres (circuit layer coordinates) -------------------------------------------

export const COMPONENTS = {
  battery: { x: cx - hw, y: cy + 10, y2: cy - 85 }, // cell 1 / cell 2 centres
  ammeter: { x: 680, y: cy - hh, r: 95 },
  bulb: { x: 1240, y: cy - hh },
  resistor: { x: cx, y: cy + hh, x1: cx - 140, x2: cx + 140 },
} as const;

/** Needle angle in degrees: −65° at 0 A … +65° at full scale. */
export const needleAngle = (amps: number): number => -65 + (130 * Math.min(OHM.I_MAX, Math.max(0, amps))) / OHM.I_MAX;
