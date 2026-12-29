/** Shared world-space layout constants (pixels in the 1920×1080 design space). */
export const LAYOUT = {
  glass: { cx: 2720, bottomY: 760, width: 300, height: 380, waterFraction: 0.75, wallInset: 14 },
  table: { x1: 2020, x2: 4620, topY: 760, bottomY: 815, legWidth: 60, legInset: 80, legBottom: 990 },
  shelf: { x1: 230, x2: 650, y: 560, thickness: 28 },
  bottle: { cx: 440, bottomY: 560 },
  plant: { cx: 1380, bottomY: 820 },
  frame: { cx: 895, y: 300, w: 150, h: 190 },
  floorY: 820,
  scene2CameraX: 2720,
  scene4CameraX: 3360,
  /** Microscopic view anchors (screen space when the lens is fully open). */
  micro: {
    cluster: { x: 560, y: 540, radius: 200 },
    sparse: { x1: 860, x2: 1760, y1: 280, y2: 800 },
    even: { x1: 220, x2: 1700, y1: 260, y2: 820 },
    cols: 9,
    rows: 5,
    count: 45,
    particleRadius: 19,
  },
} as const;

export const glassWaterTop = (bottomY: number = LAYOUT.glass.bottomY): number => {
  const { height, wallInset, waterFraction } = LAYOUT.glass;
  return bottomY - wallInset - waterFraction * (height - wallInset);
};
