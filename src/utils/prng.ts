/**
 * Deterministic pseudo-randomness for render code.
 * NEVER call Math.random() during render — parallel frame rendering must be flicker-free,
 * so every particle trajectory / collision / sparkle derives from a seeded PRNG.
 */
export type Rng = () => number;

/** Stable 32-bit hash from one or more integers. */
export const hashSeed = (...nums: number[]): number => {
  let h = 0x811c9dc5;
  for (const n of nums) {
    h ^= Math.imul((n | 0) + 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  }
  return (h ^ (h >>> 16)) >>> 0;
};

/** mulberry32 — tiny, fast, deterministic 32-bit PRNG returning floats in [0, 1). */
export const mulberry32 = (seed: number): Rng => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const range = (rng: Rng, min: number, max: number): number => min + (max - min) * rng();
