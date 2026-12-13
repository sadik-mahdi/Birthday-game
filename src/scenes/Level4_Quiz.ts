import Phaser from "phaser";
import { LevelBase } from "./LevelBase";
import { SceneKeys } from "./keys";
import { personal, type QuizQuestion } from "../config/personal";
import { tuning } from "../config/tuning";
import { AudioManager } from "../systems/AudioManager";
import { HUD } from "./UIScene";
import { addButton, addNightSky, addText, addTitle, setButtonEnabled } from "../utils/ui";
import { C, CSS } from "../utils/colors";
import { reducedMotion } from "../utils/display";

const T = tuning.level4;
const BTN_W = 620;
const BTN_H = 118;

/** Level 4 — How Well Do You Know Us? */
export class Level4_Quiz extends LevelBase {
  private qi = 0;
  private correct = 0;
  private answered = false;
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super(SceneKeys.Level4);
  }

  create(): void {
    this.setupLevel();
    this.qi = 0;
    this.correct = 0;
    addNightSky(this, this.W, this.H, 60);
    addTitle(this, this.W / 2, 150, "How well do you know us?", 44);
    HUD.show({ score: 1, goal: personal.quiz.length, label: "Question" });
    this.showQuestion();
  }

  private showQuestion(): void {
    this.layer?.destroy();
    this.answered = false;
    const q = personal.quiz[this.qi];
    HUD.setScore(this.qi + 1);
    this.layer = this.add.container(0, 0);

    const card = this.add.graphics();
    card.fillStyle(C.plumMid, 0.9).fillRoundedRect(40, 230, this.W - 80, 230, 32);
    card.lineStyle(4, C.blush, 0.7).strokeRoundedRect(40, 230, this.W - 80, 230, 32);
    const qText = addText(this, this.W / 2, 345, q.q, {
      fontSize: q.q.length > 60 ? "34px" : "40px",
      fontStyle: "600",
      wordWrap: { width: this.W - 140, useAdvancedWrap: true },
      lineSpacing: 6,
    });
    this.layer.add([card, qText]);

    const buttons: Phaser.GameObjects.Container[] = [];
    q.options.forEach((opt, i) => {
      const b = addButton(this, this.W / 2, 560 + i * (BTN_H + 22), opt, () => this.answer(q, i, buttons), {
        width: BTN_W,
        height: BTN_H,
        fill: C.plumLight,
        fontSize: opt.length > 34 ? 28 : 34,
        wrap: true,
      });
      // Pale outline so the dark buttons stand out.
      const ring = this.add.graphics();
      ring.lineStyle(3, C.blush, 0.6).strokeRoundedRect(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H, BTN_H / 2);
      b.addAt(ring, 2);
      buttons.push(b);
      this.layer.add(b);
      if (!reducedMotion) {
        b.x = this.W + 400;
        this.tweens.add({ targets: b, x: this.W / 2, delay: 90 * i, duration: 380, ease: "Back.easeOut" });
      }
    });

    if (!reducedMotion) {
      this.tweens.add({ targets: [card, qText], alpha: { from: 0, to: 1 }, duration: 300 });
    }
  }

  private paint(btn: Phaser.GameObjects.Container, color: number): void {
    const g = this.add.graphics();
    g.fillStyle(color, 1).fillRoundedRect(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H, BTN_H / 2);
    g.fillStyle(0xffffff, 0.18).fillRoundedRect(-BTN_W / 2 + 12, -BTN_H / 2 + 6, BTN_W - 24, BTN_H * 0.38, BTN_H * 0.2);
    btn.addAt(g, 2);
    // Still disabled, but the highlighted answers stay fully bright.
    btn.setAlpha(1);
  }

  private answer(q: QuizQuestion, i: number, buttons: Phaser.GameObjects.Container[]): void {
    if (this.answered || this.finished) return;
    this.answered = true;
    buttons.forEach((b) => setButtonEnabled(b, false));
    const picked = buttons[i];
    const right = q.allCorrect || i === q.answer;

    if (q.allCorrect) {
      buttons.forEach((b, k) => this.time.delayedCall(k * 120, () => {
        this.paint(b, C.rose);
        AudioManager.sfx("ding", 1 + k * 0.12);
        this.fx.hearts(b.x, b.y, 6);
      }));
      this.fx.confetti(80);
      this.say("Trick question… every answer is right 😌💖", CSS.gold);
    } else if (right) {
      this.correct++;
      this.paint(picked, 0x3fbf7f);
      AudioManager.sfx("ding", 1.15);
      this.fx.confettiBurst(picked.x, picked.y, 40);
      this.tweens.add({ targets: picked, scale: 1.06, duration: 140, yoyo: true });
      this.say(Phaser.Utils.Array.GetRandom(["Yes! 💖", "Correct! 🥰", "You know me so well ✨", "Exactly right! 🎉"]), CSS.gold);
    } else {
      this.paint(picked, 0xc2405a);
      AudioManager.sfx("bonk", 1.2, 0.6);
      if (!reducedMotion) {
        this.tweens.add({ targets: picked, x: picked.x + 14, duration: 55, yoyo: true, repeat: 3, ease: "Sine.easeInOut" });
      }
      this.say(q.wrongLine || "Not quite! 😅", CSS.blush);
      this.time.delayedCall(T.revealDelayMs, () => {
        const ok = buttons[q.answer];
        if (!ok) return;
        this.paint(ok, 0x3fbf7f);
        AudioManager.sfx("chime", 1.2, 0.5);
        this.tweens.add({ targets: ok, scale: 1.06, duration: 160, yoyo: true, repeat: 1 });
      });
    }

    const delay = right ? 700 : T.revealDelayMs + 400;
    this.time.delayedCall(delay, () => {
      const last = this.qi >= personal.quiz.length - 1;
      const next = addButton(this, this.W / 2, 1180, last ? "See my score 💖" : "Next ➜", () => {
        if (last) this.finish();
        else {
          this.qi++;
          this.showQuestion();
        }
      }, { width: 380, height: 92, fill: C.rose });
      this.layer.add(next);
      next.setScale(0.6);
      this.tweens.add({ targets: next, scale: 1, duration: 260, ease: "Back.easeOut" });
    });
  }

  private say(text: string, color: string): void {
    const t = addText(this, this.W / 2, 481, text, {
      fontSize: "30px",
      fontStyle: "600",
      color,
      wordWrap: { width: this.W - 80 },
    });
    this.layer.add(t);
    t.setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: "Back.easeOut" });
  }

  private finish(): void {
    const graded = personal.quiz.filter((q) => !q.allCorrect).length;
    const frac = graded > 0 ? this.correct / graded : 1;
    const stars = frac >= T.stars3MinCorrect ? 3 : frac >= T.stars2MinCorrect ? 2 : 1;
    this.layer.destroy();
    HUD.hide();
    const trick = personal.quiz.some((q) => q.allCorrect) ? " (plus the trick one 😉)" : "";
    this.win(stars, "You know us 💞", `${this.correct} of ${graded} right${trick}`);
  }
}
