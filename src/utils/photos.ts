import Phaser from "phaser";

/**
 * Photo loading with graceful fallbacks: a photo that is missing or fails
 * to load is replaced by a cute generated placeholder card, so the game
 * never breaks while you're still collecting pictures.
 */

const PALETTES: [string, string][] = [
  ["#ff5d8f", "#ffb3c9"],
  ["#7bdff2", "#b48cff"],
  ["#ffd166", "#ff8fb1"],
  ["#b48cff", "#ff5d8f"],
  ["#8ef0a6", "#7bdff2"],
  ["#ff8a3d", "#ffd166"],
];
const EMOJI = ["💖", "🌸", "✨", "🌙", "🎀", "🌷", "💌", "🍰"];

export const photoKey = (path: string) => `photo:${path}`;

/** Queue photos on a scene's loader (call in preload). Already-loaded ones are skipped. */
export function queuePhotos(scene: Phaser.Scene, paths: string[]): void {
  for (const p of paths) {
    if (!p) continue;
    const key = photoKey(p);
    if (!scene.textures.exists(key)) scene.load.image(key, `assets/${p}`);
  }
}

/**
 * Texture key for a photo; if it didn't load, generates (once) and
 * returns a placeholder. `index` picks the placeholder colors/emoji.
 */
export function photoTexture(scene: Phaser.Scene, path: string, index: number): string {
  const key = photoKey(path);
  if (path && scene.textures.exists(key)) {
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    if (src && src.width > 8) return key;
  }
  const phKey = `placeholder:${index}`;
  if (scene.textures.exists(phKey)) return phKey;

  const w = 600;
  const h = 750;
  const tex = scene.textures.createCanvas(phKey, w, h);
  if (!tex) return "heart";
  const ctx = tex.getContext();
  const [a, b] = PALETTES[index % PALETTES.length];
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc((i * 137) % w, (i * 241) % h, 30 + ((i * 17) % 50), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "200px sans-serif";
  ctx.fillText(EMOJI[index % EMOJI.length], w / 2, h / 2 - 40);
  ctx.font = "600 34px Fredoka, sans-serif";
  ctx.fillStyle = "rgba(26,11,36,0.6)";
  ctx.fillText(path ? `add ${path}` : "photo goes here", w / 2, h - 90);
  tex.refresh();
  return phKey;
}

/**
 * Show an image "cover"-cropped into a w×h box centred on the image's
 * position (like CSS object-fit: cover). Returns the scale used.
 */
export function coverFit(img: Phaser.GameObjects.Image, w: number, h: number): number {
  const fw = img.frame.realWidth;
  const fh = img.frame.realHeight;
  const scale = Math.max(w / fw, h / fh);
  const cw = w / scale;
  const ch = h / scale;
  img.setCrop((fw - cw) / 2, (fh - ch) / 2, cw, ch);
  img.setScale(scale);
  return scale;
}
