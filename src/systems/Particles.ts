import Phaser from "phaser";
import { C } from "../utils/colors";
import { reducedMotion, W } from "../utils/display";
import { addText } from "../utils/ui";

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;

/** Fewer particles when the player prefers reduced motion. */
const n = (count: number) => Math.max(1, Math.round(reducedMotion ? count * 0.3 : count));

/**
 * Particle presets for one scene. Emitters are created lazily, once, and
 * reused (`explode`), so bursts never allocate new emitters mid-game.
 *
 *   const fx = new Particles(this);
 *   fx.hearts(x, y);  fx.sparkles(x, y);  fx.confetti();  fx.firework(x, y);
 */
export class Particles {
  private cache = new Map<string, Emitter>();

  constructor(private scene: Phaser.Scene, private depth = 50) {}

  private get(key: string, texture: string, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig): Emitter {
    let e = this.cache.get(key);
    if (!e) {
      e = this.scene.add.particles(0, 0, texture, { emitting: false, ...config });
      e.setDepth(this.depth);
      this.cache.set(key, e);
    }
    return e;
  }

  /** Little pink hearts popping outward (catches, matches). */
  hearts(x: number, y: number, count = 10): void {
    this.get("hearts", "heart", {
      speed: { min: 140, max: 360 },
      angle: { min: 200, max: 340 },
      gravityY: 500,
      lifespan: 900,
      scale: { start: 0.45, end: 0.1 },
      alpha: { start: 1, end: 0 },
      rotate: { min: -30, max: 30 },
    }).explode(n(count), x, y);
  }

  /** White/gold twinkles (power-ups, unlocks, hover). */
  sparkles(x: number, y: number, count = 14): void {
    this.get("sparkles", "sparkle", {
      speed: { min: 60, max: 260 },
      lifespan: { min: 400, max: 900 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      rotate: { min: 0, max: 180 },
      tint: [C.white, C.gold, C.blush, C.sky],
      blendMode: Phaser.BlendModes.ADD,
    }).explode(n(count), x, y);
  }

  /** Confetti raining from the top edge (wins, right answers). */
  confetti(count = 70, fromY = -20): void {
    const e = this.get("confetti", "confetti", {
      x: { min: 0, max: W },
      speedY: { min: 250, max: 520 },
      speedX: { min: -120, max: 120 },
      gravityY: 180,
      lifespan: 3200,
      scaleX: { min: 0.6, max: 1.1 },
      scaleY: { min: 0.4, max: 0.9 },
      rotate: { start: 0, end: 540, random: true },
      tint: [C.rose, C.gold, C.sky, C.blush, C.white],
    });
    e.explode(n(count), 0, fromY);
  }

  /** Confetti burst from a point (e.g. a correct answer button). */
  confettiBurst(x: number, y: number, count = 40): void {
    this.get("confettiBurst", "confetti", {
      speed: { min: 250, max: 650 },
      angle: { min: 220, max: 320 },
      gravityY: 900,
      lifespan: 1600,
      scale: { min: 0.5, max: 1 },
      rotate: { start: 0, end: 720, random: true },
      alpha: { start: 1, end: 0.2 },
      tint: [C.rose, C.gold, C.sky, C.blush, C.white],
    }).explode(n(count), x, y);
  }

  /** Round firework explosion with a soft glow flash. */
  firework(x: number, y: number, tint?: number): void {
    const colors = [C.rose, C.gold, C.sky, C.blush];
    const color = tint ?? Phaser.Utils.Array.GetRandom(colors);
    const e = this.get("firework", "dot", {
      speed: { min: 180, max: 420 },
      gravityY: 160,
      lifespan: { min: 900, max: 1500 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
    });
    e.setParticleTint(color);
    e.explode(n(60), x, y);
    const flash = this.get("flash", "glow", {
      lifespan: 450,
      scale: { start: 1.5, end: 4 },
      alpha: { start: 0.8, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
    });
    flash.setParticleTint(color);
    flash.explode(1, x, y);
  }

  /** "+3" style number that floats up and fades. */
  popText(x: number, y: number, text: string, color = "#ffd166", size = 40): void {
    const t = addText(this.scene, x, y, text, { fontSize: `${size}px`, fontStyle: "700", color, stroke: "#1a0b24", strokeThickness: 6 });
    t.setDepth(this.depth + 1).setScale(0.4);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 220, ease: "Back.easeOut" });
    this.scene.tweens.add({
      targets: t,
      y: y - 90,
      alpha: 0,
      delay: 250,
      duration: 700,
      ease: "Sine.easeIn",
      onComplete: () => t.destroy(),
    });
  }

  /** Subtle camera shake; disabled under reduced motion. */
  shake(intensity = 0.006, ms = 180): void {
    if (!reducedMotion) this.scene.cameras.main.shake(ms, intensity);
  }
}
