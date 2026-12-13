import { tuning } from "../config/tuning";

/**
 * Render scale. The game is designed at 720×1280 (portrait). On high-DPI
 * phones the canvas is rendered larger (up to 2×) and every camera is
 * zoomed by the same factor, so gameplay code always works in 720×1280
 * "design" coordinates while pixels stay crisp.
 */
function computeRenderScale(): number {
  const dpr = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / tuning.baseWidth, window.innerHeight / tuning.baseHeight);
  const needed = dpr * fit; // device pixels per design pixel
  return Math.round(Math.min(2, Math.max(1, needed)) * 100) / 100;
}

export const RENDER_SCALE = computeRenderScale();
export const W = tuning.baseWidth;
export const H = tuning.baseHeight;

export const reducedMotion =
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
