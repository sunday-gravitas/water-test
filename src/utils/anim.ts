import { Easing, interpolate, spring } from "remotion";

export const easeInOut = Easing.inOut(Easing.cubic);
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Clamped interpolate() working in seconds (pass `frame / fps`). */
export const interp = (t: number, input: number[], output: number[], easing?: (t: number) => number): number =>
  interpolate(t, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

export const secToFrame = (sec: number, fps: number): number => Math.round(sec * fps);

/** Crisp pop-in 0 → 1 with a slight overshoot. Returns 0 before `startFrame`. */
export const popIn = (
  frame: number,
  fps: number,
  startFrame: number,
  config: { damping: number; stiffness: number; mass?: number } = { damping: 14, stiffness: 150 },
): number => {
  if (frame < startFrame) return 0;
  return spring({ frame: frame - startFrame, fps, config });
};
