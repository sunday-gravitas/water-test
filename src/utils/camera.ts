/**
 * One cohesive world: the room corner (scene 1), the wooden table with the glass (scene 2)
 * and the summary layout (scene 4) all live in a single wide world coordinate space.
 * The camera pans / zooms across it instead of cutting between PowerPoint-style slides.
 */
export type Camera = { x: number; y: number; scale: number };

export const VIEW_W = 1920;
export const VIEW_H = 1080;

/** CSS transform for a world-space container whose (0,0) is world origin. */
export const cameraTransform = (cam: Camera): string =>
  `translate(${VIEW_W / 2 - cam.x * cam.scale}px, ${VIEW_H / 2 - cam.y * cam.scale}px) scale(${cam.scale})`;

/** Map a world point to screen (viewport) coordinates under `cam`. */
export const worldToScreen = (cam: Camera, x: number, y: number): { x: number; y: number } => ({
  x: (x - cam.x) * cam.scale + VIEW_W / 2,
  y: (y - cam.y) * cam.scale + VIEW_H / 2,
});
