import Phaser from "phaser";
import { C } from "../utils/colors";
import { H, W, reducedMotion } from "../utils/display";
import { tuning } from "../config/tuning";

/** Parametric heart outline, centred on (0,0), roughly `size` wide. */
export function heartPoints(size: number, cx = 0, cy = 0, steps = 64): Phaser.Math.Vector2[] {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push(new Phaser.Math.Vector2(cx + (x * size) / 32, cy + (y * size) / 32));
  }
  return pts;
}

/**
 * Heart-shaped iris wipe between scenes.
 *
 * Lives in the UI scene (always on top, never restarted), so the cover
 * stays put while the scene underneath is swapped:
 *   close(x, y) → heart-shaped hole shrinks to nothing → scene.start(...)
 *   open()      → the new scene calls this; the hole grows back out.
 *
 * Reduced motion: a plain cross-fade instead of the wipe.
 * Canvas renderer (no inverted masks): also a fade.
 */
class TransitionsImpl {
  private scene: Phaser.Scene | null = null;
  private cover!: Phaser.GameObjects.Rectangle;
  private hole!: Phaser.GameObjects.Graphics;
  private useWipe = true;
  private covered = false;
  private focus = { x: W / 2, y: H / 2 };
  private tween: Phaser.Tweens.Tween | null = null;

  /** Called once by the UI scene. */
  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.useWipe = !reducedMotion && scene.game.renderer.type === Phaser.WEBGL;

    this.cover = scene.add.rectangle(W / 2, H / 2, W + 40, H + 40, C.plum).setDepth(10000).setVisible(false);
    // Swallow taps while the screen is covered.
    this.cover.setInteractive();

    this.hole = scene.make.graphics({}, false);
    this.hole.fillStyle(0xffffff).fillPoints(heartPoints(100), true);
    if (this.useWipe) {
      const mask = this.hole.createGeometryMask();
      mask.setInvertAlpha(true);
      this.cover.setMask(mask);
    }
  }

  get ready(): boolean {
    return this.scene !== null && this.scene.sys.isActive();
  }

  get isCovered(): boolean {
    return this.covered;
  }

  /** Scale of the 100-px heart that fully uncovers the screen from the focus point. */
  private fullScale(): number {
    const dx = Math.max(this.focus.x, W - this.focus.x);
    const dy = Math.max(this.focus.y, H - this.focus.y);
    return (Math.hypot(dx, dy) * 2.6) / 100;
  }

  /** Cover the screen, then call `done`. `x,y` = where the heart closes to. */
  close(done: () => void, x = W / 2, y = H / 2, ms = tuning.transitions.wipeMs): void {
    const scene = this.scene;
    if (!scene) return done();
    this.tween?.stop();
    this.focus = { x, y };
    this.cover.setVisible(true);
    this.covered = false;

    if (this.useWipe) {
      this.cover.setAlpha(1);
      this.hole.setPosition(x, y).setScale(this.fullScale());
      this.tween = scene.tweens.add({
        targets: this.hole,
        scale: 0.0001,
        duration: ms,
        ease: "Cubic.easeIn",
        onComplete: () => this.finishClose(done),
      });
    } else {
      this.cover.setAlpha(0);
      this.tween = scene.tweens.add({
        targets: this.cover,
        alpha: 1,
        duration: tuning.transitions.fadeMs,
        ease: "Sine.easeInOut",
        onComplete: () => this.finishClose(done),
      });
    }
  }

  private finishClose(done: () => void): void {
    this.covered = true;
    this.tween = null;
    done();
  }

  /** Reveal the (new) scene. Safe to call when not covered (no-op). */
  open(x = W / 2, y = H / 2, ms = tuning.transitions.wipeMs): void {
    const scene = this.scene;
    if (!scene || !this.covered) return;
    this.tween?.stop();
    this.covered = false;
    this.focus = { x, y };

    const finish = () => {
      this.cover.setVisible(false);
      this.tween = null;
    };
    if (this.useWipe) {
      this.hole.setPosition(x, y).setScale(0.0001);
      this.tween = scene.tweens.add({
        targets: this.hole,
        scale: this.fullScale(),
        duration: ms,
        delay: 80,
        ease: "Cubic.easeOut",
        onComplete: finish,
      });
    } else {
      this.tween = scene.tweens.add({
        targets: this.cover,
        alpha: 0,
        duration: tuning.transitions.fadeMs,
        ease: "Sine.easeInOut",
        onComplete: finish,
      });
    }
  }
}

export const Transitions = new TransitionsImpl();
