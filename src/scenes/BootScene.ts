import Phaser from "phaser";
import { BaseScene } from "./BaseScene";
import { SceneKeys } from "./keys";
import { ART } from "../utils/art";
import { C, CSS } from "../utils/colors";
import { addText } from "../utils/ui";
import { getSkipTarget } from "../utils/params";
import { AudioManager } from "../systems/AudioManager";
import { heartPoints as heartAt } from "../systems/Transitions";

const heartPoints = (cx: number, cy: number, size: number) => heartAt(size, cx, cy);

export class BootScene extends BaseScene {
  private fill!: Phaser.GameObjects.Rectangle;
  private pct!: Phaser.GameObjects.Text;
  private readonly heartSize = 220;

  constructor() {
    super(SceneKeys.Boot);
  }

  preload(): void {
    AudioManager.init(this.game);
    this.initCamera(false);
    this.cameras.main.setBackgroundColor(CSS.plum);

    const cx = this.W / 2;
    const cy = this.H / 2 - 40;
    const pts = heartPoints(cx, cy, this.heartSize);

    // Pink fill that rises from the bottom, clipped to the heart shape.
    const top = cy - this.heartSize * 0.42;
    const bottom = cy + this.heartSize * 0.55;
    this.fill = this.add.rectangle(cx, bottom, this.heartSize * 1.2, bottom - top, C.rose).setOrigin(0.5, 1);
    this.fill.scaleY = 0;
    const maskShape = this.make.graphics({}, false);
    maskShape.fillStyle(0xffffff).fillPoints(pts, true);
    this.fill.setMask(maskShape.createGeometryMask());

    const outline = this.add.graphics();
    outline.lineStyle(6, C.blush, 1).strokePoints(pts, true, true);

    this.pct = addText(this, cx, cy + this.heartSize * 0.75, "0%", { fontSize: "34px", color: CSS.blush });
    addText(this, cx, cy + this.heartSize * 0.75 + 52, "filling up with love…", { fontSize: "26px", color: CSS.blush }).setAlpha(0.7);

    // The displayed fill eases toward real progress, so it looks smooth
    // even when loading is instant.
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => {
      this.loadProgress = p;
    });
    this.events.on(Phaser.Scenes.Events.UPDATE, this.tickFill, this);

    // Generated SVG art.
    for (const [key, a] of Object.entries(ART)) {
      this.load.svg(key, a.url, { width: a.w * 2, height: a.h * 2 });
    }

    // Real assets (photos, music, sfx) get added to the loader in later milestones.
  }

  private loadProgress = 0;
  private shown = 0;
  private done = false;

  private tickFill(_t: number, dt: number): void {
    // At most ~1.1 s from empty to full, never ahead of the real progress.
    this.shown = Math.min(this.loadProgress, this.shown + dt / 1100);
    this.fill.scaleY = this.shown;
    this.pct.setText(`${Math.round(this.shown * 100)}%`);
    if (this.done && this.shown >= 1) {
      this.events.off(Phaser.Scenes.Events.UPDATE, this.tickFill, this);
      this.leave();
    }
  }

  create(): void {
    this.loadProgress = 1;
    this.done = true;
    // Skipping straight to a scene (dev) shouldn't wait for the animation.
    if (getSkipTarget()) this.shown = 1;
  }

  private leave(): void {
    const next = getSkipTarget() ?? SceneKeys.Title;
    this.scene.launch(SceneKeys.UI);
    this.time.delayedCall(next === SceneKeys.Title ? 400 : 0, () => this.goTo(next));
  }
}
