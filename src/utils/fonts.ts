/**
 * Bengali typography. @remotion/google-fonts registers the @font-face rules and keeps the
 * renderer waiting (delayRender) until the woff2 files are fully loaded, so conjuncts
 * (যুক্তবর্ণ) never render as fallback boxes or broken glyphs in any frame.
 */
import { loadFont as loadHindSiliguri } from "@remotion/google-fonts/HindSiliguri";
import { loadFont as loadBalooDa2 } from "@remotion/google-fonts/BalooDa2";

export const HIND_SILIGURI = loadHindSiliguri("normal", {
  weights: ["500", "600", "700"],
  subsets: ["bengali", "latin"],
}).fontFamily;

export const BALOO_DA_2 = loadBalooDa2("normal", {
  weights: ["600", "700", "800"],
  subsets: ["bengali", "latin"],
}).fontFamily;

/** Titles & badges. System Noto/Lohit Bengali are the devcontainer fallbacks. */
export const TITLE_FONT = `"${BALOO_DA_2}", "Baloo Da 2", "Noto Sans Bengali", "Lohit Bengali", sans-serif`;
/** Subtitles & explanations. */
export const BODY_FONT = `"${HIND_SILIGURI}", "Hind Siliguri", "Noto Sans Bengali", "Lohit Bengali", sans-serif`;

export const COLORS = {
  canvas: "#FFF8EC",
  sunburst: "#FDE68A",
  slate: "#0F172A",
  slateSoft: "#475569",
  shadow: "rgba(30, 41, 59, 0.12)",
  oak: "#D97706",
  oakDark: "#B45309",
  ink: "#1D4ED8",
  mid: "#3B82F6",
  sky: "#93C5FD",
  lavender: "#A855F7",
  coral: "#F472B6",
  emerald: "#10B981",
  aqua: "#E0F2FE",
} as const;
