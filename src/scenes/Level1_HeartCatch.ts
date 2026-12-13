import Phaser from "phaser";
import { LevelBase } from "./LevelBase";
import { SceneKeys } from "./keys";
import { tuning } from "../config/tuning";
import { AudioManager } from "../systems/AudioManager";
import { heartPoints } from "../systems/Transitions";
import { HUD } from "./UIScene";
import { addNightSky, addText } from "../utils/ui";
import { C, CSS } from "../utils/colors";
import { reducedMotion } from "../utils/display";

type Kind = "heart" | "star" | "rainbow" | "cloud";

interface Item {
  img: Phaser.GameObjects.Image;
  kind: Kind;
  vy: number;
  sway: number;
  active: boolean;
}

const T = tuning.level1;
const BASKET_Y = 1110;
const POINTS: Record<Kind, number> = { heart: 1, star: 3, rainbow: 0, cloud: 0 };

/**
 * Level 1 — Catch the Hearts.
 * Drag / touch anywhere (or ← → / A D) to slide the basket.
 */
export class Level1_HeartCatch extends LevelBase {
  private basket!: Phaser.GameObjects.Container;
  private basketImg!: Phaser.GameObjects.Image;
  private face!: Phaser.GameObjects.Graphics;
  private targetX = 360;
  private lastX = 360;
  private items: Item[] = [];
  private score = 0;
  private lives = 0;
  private combo = 0;
  private spawnTimer = 0;
  private playing = false;
  private magnetMs = 0;
  private slowMs = 0;
  private pouting = 0;
  private comboText!: Phaser.GameObjects.Text;
  private powerText!: Phaser.GameObjects.Text;
  private jarFill!: Phaser.GameObjects.Rectangle;
  private jarLevel = { v: 0 };
  private parallax: { obj: Phaser.GameObjects.Components.Transform; k: number; x0: number }[] = [];
  private keys?: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super(SceneKeys.Level1);
  }

  create(): void {
    this.setupLevel();
    this.items = [];
    this.parallax = [];
    this.score = 0;
    this.lives = T.lives;
    this.combo = 0;
    this.spawnTimer = 0;
    this.playing = false;
    this.magnetMs = 0;
    this.slowMs = 0;
    this.pouting = 0;
    this.targetX = this.lastX = this.W / 2;
    this.jarLevel = { v: 0 };

    this.buildBackground();
    this.buildJar();
    this.buildBasket();

    this.comboText = addText(this, this.W / 2, BASKET_Y - 120, "", {
      fontSize: "34px",
      fontStyle: "700",
      color: CSS.gold,
      stroke: CSS.plum,
      strokeThickness: 6,
    }).setDepth(30);
    this.powerText = addText(this, this.W / 2, 150, "", {
      fontSize: "30px",
      fontStyle: "600",
      color: CSS.sky,
      stroke: CSS.plum,
      strokeThickness: 5,
    }).setDepth(30);

    HUD.show({ score: 0, goal: T.goalPoints, lives: this.lives, maxLives: T.lives, label: "Love" });

    // Controls: drag/touch anywhere, mouse hover, or arrow keys / A-D.
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => (this.targetX = p.worldX));
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (p.isDown || !p.wasTouch) this.targetX = p.worldX;
    });
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = {
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // Short hint, then go.
    const hint = addText(this, this.W / 2, 620, "Drag or use ← → to move the basket\nCatch 💖 and ⭐  ·  avoid grumpy clouds", {
      fontSize: "32px",
      lineSpacing: 12,
      wordWrap: { width: this.W - 100 },
    }).setDepth(40);
    this.tweens.add({
      targets: hint,
      alpha: 0,
      delay: 2400,
      duration: 500,
      onComplete: () => hint.destroy(),
    });
    this.time.delayedCall(1300, () => (this.playing = true));
  }

  // ───────────── scene building ─────────────

  private buildBackground(): void {
    addNightSky(this, this.W, this.H, 70);
    const moon = this.add.image(560, 300, "moon").setScale(0.75);
    const glow = this.add.image(560, 300, "glow").setScale(5).setAlpha(0.25).setTint(C.gold);
    if (!reducedMotion) this.tweens.add({ targets: glow, alpha: 0.4, duration: 2200, yoyo: true, repeat: -1 });
    this.parallax.push({ obj: glow, k: -0.05, x0: 560 }, { obj: moon, k: -0.05, x0: 560 });

    const hills = this.add.graphics();
    hills.fillStyle(C.plumMid, 1);
    hills.fillEllipse(140, 1300, 700, 260).fillEllipse(620, 1310, 800, 280);
    hills.fillStyle(C.plumLight, 1);
    hills.fillEllipse(360, 1340, 1100, 200);
    this.parallax.push({ obj: hills, k: -0.1, x0: 0 });
  }

  private buildJar(): void {
    const cx = 640;
    const cy = 200;
    const size = 120;
    const pts = heartPoints(size, cx, cy);
    const back = this.add.graphics().setDepth(5);
    back.fillStyle(C.plum, 0.6).fillPoints(pts, true);

    const top = cy - size * 0.42;
    const bottom = cy + size * 0.55;
    this.jarFill = this.add.rectangle(cx, bottom, size * 1.2, bottom - top, C.rose).setOrigin(0.5, 1).setDepth(6);
    this.jarFill.scaleY = 0;
    const m = this.make.graphics({}, false);
    m.fillStyle(0xffffff).fillPoints(pts, true);
    this.jarFill.setMask(m.createGeometryMask());

    const outline = this.add.graphics().setDepth(7);
    outline.lineStyle(5, C.blush, 1).strokePoints(pts, true, true);
    outline.fillStyle(C.white, 0.35).fillEllipse(cx - 26, cy - 22, 18, 10);
  }

  private buildBasket(): void {
    this.basketImg = this.add.image(0, 0, "basket").setScale(0.5);
    this.face = this.add.graphics();
    this.drawFace(false);
    const shadow = this.add.ellipse(0, 62, 130, 18, 0x000000, 0.3);
    this.basket = this.add.container(this.W / 2, BASKET_Y, [shadow, this.basketImg, this.face]).setDepth(20);
  }

  private drawFace(pout: boolean): void {
    const f = this.face;
    f.clear();
    f.fillStyle(C.plum, 1).fillCircle(-18, 2, 5).fillCircle(18, 2, 5);
    f.fillStyle(C.white, 1).fillCircle(-16, 0, 1.8).fillCircle(20, 0, 1.8);
    f.fillStyle(C.blush, 0.9).fillCircle(-32, 12, 6).fillCircle(32, 12, 6);
    f.lineStyle(3.5, C.plum, 1).beginPath();
    if (pout) {
      f.arc(0, 26, 9, Math.PI + 0.35, -0.35).strokePath();
      f.fillStyle(C.sky, 1).fillEllipse(24, 16, 6, 10);
    } else {
      f.arc(0, 10, 9, 0.25, Math.PI - 0.25).strokePath();
    }
  }

  // ───────────── game loop ─────────────

  update(_t: number, dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;
    this.moveBasket(dt);
    if (!this.playing || this.finished) return;

    // Power-up timers.
    if (this.magnetMs > 0) this.magnetMs -= dtMs;
    if (this.slowMs > 0) this.slowMs -= dtMs;
    const power = this.magnetMs > 0 ? `🧲 Magnet  ${Math.ceil(this.magnetMs / 1000)}` : this.slowMs > 0 ? `🐢 Slow-mo  ${Math.ceil(this.slowMs / 1000)}` : "";
    if (this.powerText.text !== power) this.powerText.setText(power);
    if (this.pouting > 0) {
      this.pouting -= dtMs;
      if (this.pouting <= 0) this.drawFace(false);
    }

    const progress = this.score / T.goalPoints;
    const slow = this.slowMs > 0 ? 0.5 : 1;

    // Spawning gets a little faster as the jar fills.
    this.spawnTimer -= dtMs * slow;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Phaser.Math.Linear(T.spawnIntervalMs, T.spawnIntervalMinMs, progress);
      this.spawn(progress);
    }

    const bx = this.basket.x;
    for (const it of this.items) {
      if (!it.active) continue;
      it.img.y += it.vy * slow * dt;
      it.sway += dt * 2.4;
      if (it.kind !== "cloud") it.img.rotation = Math.sin(it.sway) * 0.2;
      else it.img.x += Math.sin(it.sway) * 30 * dt;

      if (this.magnetMs > 0 && (it.kind === "heart" || it.kind === "star") && it.img.y > 500) {
        it.img.x += (bx - it.img.x) * Math.min(1, dt * 4);
      }

      const dy = it.img.y - BASKET_Y;
      if (dy > -70 && dy < -5 && Math.abs(it.img.x - bx) < (it.kind === "cloud" ? 90 : 82)) {
        this.catchItem(it);
      } else if (it.img.y > this.H + 60) {
        this.recycle(it);
        if (it.kind === "heart" || it.kind === "star") this.breakCombo();
      }
    }
  }

  private moveBasket(dt: number): void {
    if (this.keys && !this.finished) {
      const dir =
        (this.keys.right.isDown || this.keys.d.isDown ? 1 : 0) - (this.keys.left.isDown || this.keys.a.isDown ? 1 : 0);
      if (dir !== 0) this.targetX = this.basket.x + dir * 160;
    }
    this.targetX = Phaser.Math.Clamp(this.targetX, 80, this.W - 80);
    // Frame-rate independent lerp.
    const k = 1 - Math.pow(1 - T.basketLerp, dt * 60);
    const x = this.basket.x + (this.targetX - this.basket.x) * k;
    const vx = (x - this.lastX) / Math.max(dt, 0.001);
    this.lastX = x;
    this.basket.x = x;
    const tilt = Phaser.Math.Clamp(vx / 60, -T.basketMaxTiltDeg, T.basketMaxTiltDeg);
    this.basket.angle += (tilt - this.basket.angle) * Math.min(1, dt * 12);
    this.comboText.x = x;

    for (const p of this.parallax) p.obj.x = p.x0 + (x - this.W / 2) * p.k;
  }

  private pickKind(): Kind {
    const c = T.chances;
    let r = Math.random();
    const powerActive = this.magnetMs > 0 || this.slowMs > 0;
    if ((r -= c.heart) < 0) return "heart";
    if ((r -= c.star) < 0) return "star";
    if ((r -= c.rainbow) < 0) return powerActive ? "heart" : "rainbow";
    return "cloud";
  }

  private spawn(progress: number): void {
    const kind = this.pickKind();
    let it = this.items.find((i) => !i.active);
    if (!it) {
      it = { img: this.add.image(0, 0, "heart").setDepth(10), kind, vy: 0, sway: 0, active: false };
      this.items.push(it);
    }
    it.kind = kind;
    it.active = true;
    it.sway = Math.random() * Math.PI * 2;
    it.vy =
      Phaser.Math.Linear(T.fallSpeedMin, T.fallSpeedMax, progress) +
      Phaser.Math.Between(-30, 40) +
      (kind === "cloud" ? -40 : 0);
    const tex = kind === "rainbow" ? "rainbow" : kind;
    const scale = kind === "cloud" ? 0.6 : kind === "rainbow" ? 0.62 : 0.52;
    it.img
      .setTexture(tex)
      .setScale(scale)
      .setAngle(0)
      .setAlpha(1)
      .setVisible(true)
      .setPosition(Phaser.Math.Between(70, this.W - 70), -50);
  }

  private recycle(it: Item): void {
    it.active = false;
    it.img.setVisible(false);
  }

  private catchItem(it: Item): void {
    const { x, y } = it.img;
    this.recycle(it);

    if (it.kind === "cloud") {
      this.lives--;
      HUD.setLives(this.lives);
      this.breakCombo();
      AudioManager.sfx("bonk");
      this.fx.shake(0.008, 220);
      this.drawFace(true);
      this.pouting = 900;
      this.tweens.add({ targets: this.basketImg, x: { from: -10, to: 0 }, duration: 300, ease: "Bounce.easeOut" });
      this.fx.popText(x, y - 20, "🌧", CSS.sky, 44);
      if (this.lives <= 0) this.endFail();
      return;
    }

    this.squash();
    if (it.kind === "rainbow") {
      const magnet = Math.random() < 0.5;
      if (magnet) this.magnetMs = T.powerUpMs;
      else this.slowMs = T.powerUpMs;
      AudioManager.sfx("sparkle");
      this.fx.sparkles(x, y, 24);
      HUD.toast(magnet ? "🧲 Magnet! Hearts come to you" : "🐢 Slow-mo! Everything floats", 1300);
      return;
    }

    this.combo++;
    const mult = this.combo >= T.comboThreshold ? T.comboMultiplier : 1;
    const pts = POINTS[it.kind] * mult;
    this.score = Math.min(T.goalPoints, this.score + pts);
    HUD.setScore(this.score);
    AudioManager.sfx(it.kind === "star" ? "ding" : "pop", 1 + Math.min(this.combo, 12) * 0.05);
    if (it.kind === "star") this.fx.sparkles(x, y, 14);
    else this.fx.hearts(x, y, 7);
    this.fx.popText(x, y - 30, `+${pts}`, mult > 1 ? CSS.gold : CSS.blush, mult > 1 ? 46 : 38);
    this.updateCombo();
    this.tweens.add({ targets: this.jarLevel, v: this.score / T.goalPoints, duration: 450, ease: "Sine.easeOut", onUpdate: () => (this.jarFill.scaleY = this.jarLevel.v) });

    if (this.score >= T.goalPoints) this.endWin();
  }

  private squash(): void {
    this.tweens.killTweensOf(this.basketImg);
    this.basketImg.setScale(0.5);
    this.tweens.add({
      targets: this.basketImg,
      scaleX: 0.58,
      scaleY: 0.42,
      duration: 70,
      yoyo: true,
      ease: "Sine.easeOut",
    });
  }

  private updateCombo(): void {
    const c = this.combo;
    if (c < 2) {
      this.comboText.setText("");
      return;
    }
    const big = c >= T.comboThreshold;
    this.comboText.setText(big ? `Combo x${T.comboMultiplier}!  ${c} 💖` : `${c} in a row`);
    this.comboText.setColor(big ? CSS.gold : CSS.blush);
    const s = 1 + Math.min(c, 15) * 0.04;
    this.tweens.add({ targets: this.comboText, scale: { from: s + 0.25, to: s }, duration: 200, ease: "Back.easeOut" });
  }

  private breakCombo(): void {
    if (this.combo >= T.comboThreshold) this.fx.popText(this.basket.x, BASKET_Y - 120, "combo lost", "#b79bc6", 28);
    this.combo = 0;
    this.comboText.setText("");
  }

  private clearItems(): void {
    for (const it of this.items) {
      if (!it.active) continue;
      if (it.kind !== "cloud") this.fx.sparkles(it.img.x, it.img.y, 4);
      this.recycle(it);
    }
  }

  private endWin(): void {
    this.playing = false;
    this.clearItems();
    this.comboText.setText("");
    this.powerText.setText("");
    HUD.hide();
    this.fx.hearts(640, 200, 16);
    const stars = this.lives >= 3 ? 3 : this.lives === 2 ? 2 : 1;
    this.win(stars, "Jar is full! 💖", "You caught all my love.");
  }

  private endFail(): void {
    this.playing = false;
    this.clearItems();
    HUD.hide();
    this.fail("Oh no!", "The clouds got grumpy 🌧\nTry again?");
  }
}
