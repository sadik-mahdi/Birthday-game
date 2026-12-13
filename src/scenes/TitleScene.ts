import Phaser from "phaser";
import { BaseScene } from "./BaseScene";
import { SceneKeys } from "./keys";
import { personal } from "../config/personal";
import { addButton, addNightSky, addText, addTitle } from "../utils/ui";
import { C, CSS } from "../utils/colors";
import { AudioManager } from "../systems/AudioManager";
import { hasProgress, resetProgress } from "../systems/GameState";
import { reducedMotion } from "../utils/display";

export class TitleScene extends BaseScene {
  constructor() {
    super(SceneKeys.Title);
  }

  create(): void {
    this.started = false;
    this.initCamera();
    AudioManager.playMusic("title");
    addNightSky(this, this.W, this.H);
    this.floatingHearts();

    addText(this, this.W / 2, 330, "Level Up:", { fontSize: "40px", color: CSS.gold, fontStyle: "600" });
    const name = addTitle(this, this.W / 2, 450, personal.herName, personal.herName.length > 8 ? 84 : 110);
    addTitle(this, this.W / 2, 590, "Birthday Quest", 56).setColor(CSS.cream);
    if (personal.birthdayAge > 0) {
      addText(this, this.W / 2, 680, `✨ ${personal.birthdayAge} ✨`, { fontSize: "40px", color: CSS.gold });
    }
    if (!reducedMotion) {
      this.tweens.add({ targets: name, y: 462, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    if (hasProgress()) {
      // Saved game: Continue goes straight back to the map.
      const ui: Phaser.GameObjects.GameObject[] = [];
      ui.push(addButton(this, this.W / 2, 930, "Continue 💖", () => this.goTo(SceneKeys.Map), { width: 460 }));
      ui.push(
        addButton(
          this,
          this.W / 2,
          1060,
          "Start over",
          () => {
            resetProgress();
            ui.forEach((o) => o.destroy());
            this.playIntro(null);
          },
          { width: 340, height: 80, fill: C.plumLight, textColor: CSS.blush, fontSize: 28 },
        ),
      );
      this.input.keyboard?.once("keydown-ENTER", () => this.goTo(SceneKeys.Map));
      return;
    }

    const prompt = addText(this, this.W / 2, 1020, "Tap anywhere to start 💖", { fontSize: "36px" });
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    this.input.once("pointerup", () => this.playIntro(prompt));
    this.input.keyboard?.once("keydown", () => this.playIntro(prompt));
  }

  private started = false;

  private playIntro(prompt: Phaser.GameObjects.Text | null): void {
    if (this.started) return;
    this.started = true;
    prompt?.destroy();
    AudioManager.unlock();
    AudioManager.sfx("sparkle");

    const shade = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x1a0b24, 0).setDepth(10);
    this.tweens.add({ targets: shade, fillAlpha: 0.85, duration: 500 });

    const lines = personal.introLines;
    let i = 0;
    const showNext = () => {
      if (i >= lines.length) {
        this.goTo(SceneKeys.Map);
        return;
      }
      const t = addText(this, this.W / 2, this.H / 2, lines[i++], {
        fontSize: "44px",
        wordWrap: { width: this.W - 120 },
      })
        .setDepth(11)
        .setAlpha(0);
      this.tweens.chain({
        targets: t,
        tweens: [
          { alpha: 1, y: this.H / 2 - 10, duration: 600, ease: "Sine.easeOut" },
          { alpha: 1, duration: 1300 },
          { alpha: 0, y: this.H / 2 - 30, duration: 450, ease: "Sine.easeIn" },
        ],
        onComplete: () => {
          t.destroy();
          showNext();
        },
      });
    };
    this.time.delayedCall(450, showNext);
  }

  private floatingHearts(): void {
    const n = reducedMotion ? 6 : 16;
    for (let i = 0; i < n; i++) {
      const h = this.add.image(Phaser.Math.Between(40, this.W - 40), Phaser.Math.Between(0, this.H), "heart");
      h.setScale(Phaser.Math.FloatBetween(0.25, 0.6)).setAlpha(Phaser.Math.FloatBetween(0.25, 0.6));
      if (reducedMotion) continue;
      const rise = () => {
        h.y = this.H + 60;
        h.x = Phaser.Math.Between(40, this.W - 40);
        this.tweens.add({
          targets: h,
          y: -60,
          x: h.x + Phaser.Math.Between(-80, 80),
          duration: Phaser.Math.Between(7000, 13000),
          ease: "Sine.easeInOut",
          onComplete: rise,
        });
      };
      this.tweens.add({
        targets: h,
        y: -60,
        duration: Phaser.Math.Between(4000, 12000),
        ease: "Sine.easeInOut",
        onComplete: rise,
      });
    }
  }
}
