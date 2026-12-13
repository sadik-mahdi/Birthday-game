import Phaser from "phaser";
import { SceneKeys } from "./keys";
import { RENDER_SCALE, W, H, reducedMotion } from "../utils/display";
import { C, CSS } from "../utils/colors";
import { addText } from "../utils/ui";
import { AudioManager } from "../systems/AudioManager";
import { Transitions } from "../systems/Transitions";

/**
 * HUD overlay that runs on top of every scene and is never restarted:
 *  - mute toggle (top-right, every screen)
 *  - optional score / goal and lives (levels call `HUD.show(...)`)
 *  - toast messages
 *  - hosts the heart-wipe transition cover
 *
 * Scenes talk to it through the `HUD` object below, so they never need
 * a reference to this scene.
 */

interface HudOptions {
  score?: number;
  goal?: number;
  lives?: number;
  maxLives?: number;
  label?: string; // e.g. "Moves", default "Score"
}

class UIScene extends Phaser.Scene {
  private muteBtn!: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Text;
  private bar!: Phaser.GameObjects.Container;
  private scoreText!: Phaser.GameObjects.Text;
  private livesRow!: Phaser.GameObjects.Container;
  private hearts: Phaser.GameObjects.Image[] = [];
  private opts: HudOptions = {};

  constructor() {
    super(SceneKeys.UI);
  }

  create(): void {
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(W / 2, H / 2);
    this.scene.bringToTop();

    this.buildBar();
    this.buildMute();
    Transitions.attach(this);
    HUD.attach(this);

    // Keep the overlay on top when other scenes are started/launched.
    this.game.events.on(Phaser.Core.Events.STEP, () => {
      const mgr = this.scene.manager;
      if (mgr.getIndex(SceneKeys.UI) !== mgr.scenes.length - 1) this.scene.bringToTop();
    });
  }

  // ───────────── mute ─────────────

  private buildMute(): void {
    const size = 68;
    const x = W - 20 - size / 2;
    const y = 20 + size / 2;
    const bg = this.add.circle(0, 0, size / 2, C.plumMid, 0.75).setStrokeStyle(3, C.blush, 0.6);
    this.muteIcon = addText(this, 0, 2, "", { fontSize: "32px" });
    this.muteBtn = this.add.container(x, y, [bg, this.muteIcon]).setDepth(9000);
    this.muteBtn.setSize(size + 12, size + 12).setInteractive({ useHandCursor: true });
    this.muteBtn.on("pointerup", () => {
      AudioManager.unlock();
      const muted = AudioManager.toggleMute();
      if (!muted) AudioManager.sfx("click");
      this.tweens.add({ targets: this.muteBtn, scale: { from: 0.85, to: 1 }, duration: 220, ease: "Back.easeOut" });
    });
    this.refreshMute(AudioManager.muted);
    AudioManager.onMuteChange((m) => this.refreshMute(m));
  }

  private refreshMute(muted: boolean): void {
    this.muteIcon.setText(muted ? "🔇" : "🔊");
    this.muteBtn.setAlpha(muted ? 0.75 : 1);
  }

  // ───────────── score / lives bar ─────────────

  private buildBar(): void {
    const pill = this.add.graphics();
    pill.fillStyle(C.plum, 0.6).fillRoundedRect(20, 20, 420, 68, 34);
    pill.lineStyle(3, C.blush, 0.35).strokeRoundedRect(20, 20, 420, 68, 34);
    this.scoreText = addText(this, 48, 54, "", { fontSize: "30px", fontStyle: "600", color: CSS.gold }).setOrigin(0, 0.5);
    this.livesRow = this.add.container(420, 54);
    this.bar = this.add.container(0, 0, [pill, this.scoreText, this.livesRow]).setDepth(8000).setVisible(false);
  }

  show(opts: HudOptions): void {
    this.opts = { label: "Score", ...opts };
    this.livesRow.removeAll(true);
    this.hearts = [];
    const max = this.opts.maxLives ?? this.opts.lives ?? 0;
    for (let i = 0; i < max; i++) {
      const h = this.add.image(-i * 46, 0, "heart").setScale(0.36);
      this.hearts.unshift(h);
      this.livesRow.add(h);
    }
    this.renderScore();
    this.renderLives();
    this.bar.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.bar, alpha: 1, duration: 300 });
  }

  hide(): void {
    this.bar.setVisible(false);
  }

  setScore(score: number): void {
    const before = this.opts.score;
    this.opts.score = score;
    this.renderScore();
    if (before !== undefined && score > before && !reducedMotion) {
      this.tweens.add({ targets: this.scoreText, scale: { from: 1.25, to: 1 }, duration: 200, ease: "Back.easeOut" });
    }
  }

  setLives(lives: number): void {
    const before = this.opts.lives ?? lives;
    this.opts.lives = lives;
    this.renderLives();
    if (lives < before) {
      const lost = this.hearts[lives];
      if (lost && !reducedMotion) {
        this.tweens.add({ targets: lost, scale: { from: 0.6, to: 0.36 }, duration: 300, ease: "Back.easeOut" });
      }
    }
  }

  private renderScore(): void {
    const { score, goal, label } = this.opts;
    if (score === undefined) return this.scoreText.setText("") as unknown as void;
    this.scoreText.setText(goal ? `${label} ${score} / ${goal}` : `${label} ${score}`);
  }

  private renderLives(): void {
    const lives = this.opts.lives ?? 0;
    this.hearts.forEach((h, i) => {
      const alive = i < lives;
      h.setAlpha(alive ? 1 : 0.25).setTint(alive ? 0xffffff : 0x888888);
    });
  }

  // ───────────── toast ─────────────

  toast(text: string, ms = 1600): void {
    const t = addText(this, W / 2, 170, text, {
      fontSize: "34px",
      fontStyle: "600",
      color: CSS.cream,
      backgroundColor: "#3d1a4fdd",
      padding: { x: 26, y: 14 },
      align: "center",
      wordWrap: { width: W - 120 },
    })
      .setDepth(9500)
      .setAlpha(0);
    this.tweens.chain({
      targets: t,
      tweens: [
        { alpha: 1, y: 150, duration: 250, ease: "Sine.easeOut" },
        { alpha: 1, duration: ms },
        { alpha: 0, y: 130, duration: 300, ease: "Sine.easeIn" },
      ],
      onComplete: () => t.destroy(),
    });
  }
}

/**
 * Global handle to the HUD. Calls made before the UI scene exists are
 * ignored, so scenes can call these freely.
 */
export const HUD = {
  scene: null as UIScene | null,
  attach(scene: UIScene) {
    this.scene = scene;
  },
  show(opts: HudOptions) {
    this.scene?.show(opts);
  },
  hide() {
    this.scene?.hide();
  },
  setScore(n: number) {
    this.scene?.setScore(n);
  },
  setLives(n: number) {
    this.scene?.setLives(n);
  },
  toast(text: string, ms?: number) {
    this.scene?.toast(text, ms);
  },
};

export { UIScene };
