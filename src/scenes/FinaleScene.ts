import Phaser from "phaser";
import { BaseScene } from "./BaseScene";
import { SceneKeys } from "./keys";
import { personal } from "../config/personal";
import { tuning } from "../config/tuning";
import { resetProgress, totalStars } from "../systems/GameState";
import { AudioManager } from "../systems/AudioManager";
import { Particles } from "../systems/Particles";
import { HUD } from "./UIScene";
import { addButton, addNightSky, addText, addTitle } from "../utils/ui";
import { coverFit, photoTexture, queuePhotos } from "../utils/photos";
import { C, CSS, FONT_HAND, FONT_UI } from "../utils/colors";
import { reducedMotion } from "../utils/display";

const T = tuning.finale;
const FW_TINTS = [C.rose, C.gold, C.sky, 0xb48cff, 0x8ef0a6, C.blush];

/**
 * The finale, staged in one scene:
 * cake → candles → fireworks → slideshow → envelope + letter → final screen.
 */
export class FinaleScene extends BaseScene {
  private fx!: Particles;
  private stage!: Phaser.GameObjects.Container;
  private cleanups: (() => void)[] = [];

  constructor() {
    super(SceneKeys.Finale);
  }

  preload(): void {
    queuePhotos(this, personal.slideshow.map((s) => s.photo));
    this.load.on("loaderror", () => undefined);
  }

  create(): void {
    this.initCamera();
    this.cleanups = [];
    this.fx = new Particles(this, 60);
    HUD.hide();
    AudioManager.stopMusic(1200);
    addNightSky(this, this.W, this.H, 90);
    this.drawSkyline();
    this.cakeStage();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.clearStage());
  }

  // ───────────── helpers ─────────────

  private newStage(): Phaser.GameObjects.Container {
    this.clearStage();
    this.stage = this.add.container(0, 0).setDepth(10);
    return this.stage;
  }

  private clearStage(): void {
    this.cleanups.forEach((f) => f());
    this.cleanups = [];
    this.stage?.destroy();
  }

  /** Add a scene input listener that's removed when the stage changes. */
  private onInput(event: string, fn: (p: Phaser.Input.Pointer) => void): void {
    this.input.on(event, fn);
    this.cleanups.push(() => this.input.off(event, fn));
  }

  private drawSkyline(): void {
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x24102f, 1);
    let x = 0;
    let i = 0;
    while (x < this.W) {
      const w = 60 + ((i * 41) % 70);
      const h = 120 + ((i * 67) % 200);
      g.fillRect(x, this.H - h, w - 3, h);
      x += w;
      i++;
    }
    g.fillStyle(C.gold, 0.35);
    for (let k = 0; k < 70; k++) g.fillRect((k * 97) % this.W, this.H - 30 - ((k * 53) % 260), 6, 9);
  }

  // ───────────── 1. Cake ─────────────

  private cakeStage(): void {
    const s = this.newStage();
    const title = addTitle(this, this.W / 2, 190, "Make a wish 🌠", 64);
    const sub = addText(this, this.W / 2, 290, "Close your eyes, make a wish…\nthen tap or swipe to blow out the candles", {
      fontSize: "28px",
      color: CSS.blush,
      lineSpacing: 8,
    });
    s.add([title, sub]);

    // Cake
    const cx = this.W / 2;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3).fillEllipse(cx, 1000, 560, 70);
    g.fillStyle(C.cream, 1).fillEllipse(cx, 990, 540, 60);
    g.fillStyle(C.rose, 1).fillRoundedRect(cx - 220, 830, 440, 160, 26);
    g.fillStyle(C.blush, 1).fillRoundedRect(cx - 160, 720, 320, 130, 22);
    g.fillStyle(C.cream, 1);
    g.fillRoundedRect(cx - 224, 822, 448, 34, 17);
    for (let k = 0; k < 9; k++) g.fillCircle(cx - 200 + k * 50, 858, 13 + (k % 3) * 3);
    g.fillRoundedRect(cx - 164, 712, 328, 28, 14);
    for (let k = 0; k < 7; k++) g.fillCircle(cx - 144 + k * 48, 742, 11 + (k % 2) * 4);
    const sprinkle = [C.gold, C.sky, 0xb48cff, C.white];
    for (let k = 0; k < 40; k++) {
      g.fillStyle(sprinkle[k % 4], 1);
      const y = k % 2 ? 900 + ((k * 31) % 70) : 770 + ((k * 13) % 60);
      const half = k % 2 ? 200 : 140;
      g.fillRoundedRect(cx - half + ((k * 61) % (half * 2)), y, 12, 5, 2);
    }
    s.add(g);

    // Candles
    const flames: (Phaser.GameObjects.Image | null)[] = [];
    const n = T.candles;
    const stripe = [C.sky, C.gold, 0xb48cff, C.sky, C.gold];
    for (let k = 0; k < n; k++) {
      const x = cx + (k - (n - 1) / 2) * 58;
      const cg = this.add.graphics();
      cg.fillStyle(C.white, 1).fillRoundedRect(x - 8, 640, 16, 82, 5);
      cg.fillStyle(stripe[k % stripe.length], 1);
      for (let sy = 648; sy < 715; sy += 18) cg.fillRect(x - 8, sy, 16, 7);
      cg.lineStyle(2, C.plum, 1).lineBetween(x, 640, x, 630);
      const glow = this.add.image(x, 610, "glow").setScale(1.4).setTint(C.gold).setAlpha(0.5);
      const f = this.add.image(x, 630, "flame").setOrigin(0.5, 1).setScale(0.5);
      f.setData("glow", glow);
      if (!reducedMotion) {
        this.tweens.add({
          targets: f,
          scaleX: 0.44,
          scaleY: 0.56,
          angle: { from: -4, to: 4 },
          duration: 180 + k * 23,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
      s.add([cg, glow, f]);
      flames.push(f);
    }

    let lit = n;
    const blow = (k: number) => {
      const f = flames[k];
      if (!f) return;
      flames[k] = null;
      lit--;
      this.tweens.killTweensOf(f);
      AudioManager.sfx("whoosh", 1.6 + Math.random() * 0.3, 0.45);
      this.tweens.add({ targets: [f, f.getData("glow")], scaleY: 0, alpha: 0, duration: 220 });
      for (let p = 0; p < 4; p++) {
        const puff = this.add.circle(f.x, 620, 8 + p * 3, 0xdddddd, 0.5);
        s.add(puff);
        this.tweens.add({
          targets: puff,
          y: 500 - p * 30,
          x: f.x + Phaser.Math.Between(-30, 30),
          alpha: 0,
          scale: 2,
          duration: 900 + p * 200,
          onComplete: () => puff.destroy(),
        });
      }
      if (lit === 0) this.allBlown(sub);
    };
    const nearest = (x: number, y: number, maxD: number) => {
      let best = -1;
      let bd = maxD;
      flames.forEach((f, k) => {
        if (!f) return;
        const d = Phaser.Math.Distance.Between(x, y, f.x, f.y - 30);
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      return best;
    };

    // Tap anywhere → nearest candle; swipe through flames → each one.
    this.onInput("pointerdown", (p) => {
      AudioManager.unlock();
      if (p.worldY > 1090) return; // mic button area
      const k = nearest(p.worldX, p.worldY, 9999);
      if (k >= 0) blow(k);
    });
    this.onInput("pointermove", (p) => {
      if (!p.isDown) return;
      const k = nearest(p.worldX, p.worldY, 60);
      if (k >= 0) blow(k);
    });

    // Optional microphone mode.
    if (typeof navigator.mediaDevices?.getUserMedia === "function") {
      const mic = addButton(this, this.W / 2, 1140, "🎤 Blow into the mic", () => this.startMic(mic, () => {
        const k = flames.findIndex((f) => f);
        if (k >= 0) blow(k);
        return lit > 0;
      }), { width: 420, height: 84, fill: C.plumLight, textColor: CSS.blush, fontSize: 28 });
      s.add(mic);
    }
  }

  private startMic(btn: Phaser.GameObjects.Container, blowOne: () => boolean): void {
    btn.destroy();
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        let loud = 0;
        let cooldown = 0;
        HUD.toast("🎤 Blow!", 1200);
        const timer = this.time.addEvent({
          delay: 50,
          loop: true,
          callback: () => {
            an.getFloatTimeDomainData(buf);
            let sum = 0;
            for (const v of buf) sum += v * v;
            const rms = Math.sqrt(sum / buf.length);
            loud = rms > 0.12 ? loud + 50 : 0;
            cooldown -= 50;
            if (loud >= 150 && cooldown <= 0) {
              cooldown = 250;
              if (!blowOne()) stop();
            }
          },
        });
        const stop = () => {
          timer.remove();
          stream.getTracks().forEach((t) => t.stop());
          ctx.close().catch(() => undefined);
        };
        this.cleanups.push(stop);
      })
      .catch(() => HUD.toast("No mic? Just tap the candles 💨", 1800));
  }

  private allBlown(sub: Phaser.GameObjects.Text): void {
    this.cleanups.forEach((f) => f());
    this.cleanups = [];
    sub.setText("Yay! 🎉 Your wish is on its way…").setColor(CSS.gold);
    AudioManager.sfx("sparkle");
    this.fx.confetti(60);
    this.time.delayedCall(1600, () => this.fireworksStage());
  }

  // ───────────── 2. Fireworks ─────────────

  private fireworksStage(): void {
    const s = this.newStage();
    AudioManager.playMusic("finale", 1500);
    const t1 = addTitle(this, this.W / 2, 470, "Happy Birthday,", 66);
    const t2 = addTitle(this, this.W / 2, 600, `${personal.herName}! 💖`, 84);
    const hint = addText(this, this.W / 2, 1120, "tap for more fireworks ✨", { fontSize: "26px", color: CSS.blush });
    s.add([t1, t2, hint]);
    [t1, t2].forEach((t, k) => {
      t.setScale(0);
      this.tweens.add({ targets: t, scale: 1, delay: 300 + k * 350, duration: 600, ease: "Back.easeOut" });
    });

    const boom = (x: number, y: number) => {
      this.fx.firework(x, y, Phaser.Utils.Array.GetRandom(FW_TINTS));
      AudioManager.sfx("firework", 0.8 + Math.random() * 0.4, 0.6);
    };
    const auto = this.time.addEvent({
      delay: reducedMotion ? 1400 : 650,
      loop: true,
      callback: () => boom(Phaser.Math.Between(90, this.W - 90), Phaser.Math.Between(160, 820)),
    });
    this.cleanups.push(() => auto.remove());
    this.onInput("pointerdown", (p) => boom(p.worldX, p.worldY));
    this.fx.confetti(80);

    const next = this.time.delayedCall(7500, () => this.slideshowStage());
    this.cleanups.push(() => next.remove());
  }

  // ───────────── 3. Slideshow ─────────────

  private slideshowStage(): void {
    const s = this.newStage();
    const slides = personal.slideshow;
    if (slides.length === 0) {
      this.envelopeStage();
      return;
    }
    const fw = 600;
    const fh = 760;
    const cx = this.W / 2;
    const cy = 560;

    const frame = this.add.graphics();
    frame.fillStyle(C.cream, 1).fillRoundedRect(cx - fw / 2 - 14, cy - fh / 2 - 14, fw + 28, fh + 28, 34);
    s.add(frame);
    const maskG = this.make.graphics({}, false);
    maskG.fillStyle(0xffffff).fillRoundedRect(cx - fw / 2, cy - fh / 2, fw, fh, 24);
    const mask = maskG.createGeometryMask();
    const caption = addText(this, cx, 1040, "", {
      fontSize: "34px",
      fontStyle: "600",
      color: CSS.cream,
      wordWrap: { width: this.W - 80 },
    });
    const count = addText(this, cx, 1110, "", { fontSize: "24px", color: "#b79bc6" });
    const skip = addButton(this, this.W - 130, 1200, "Skip ⏭", () => this.envelopeStage(), {
      width: 200,
      height: 72,
      fill: C.plumLight,
      textColor: CSS.blush,
      fontSize: 26,
    });
    s.add([caption, count, skip]);

    let idx = -1;
    let current: Phaser.GameObjects.Image | null = null;
    let timer: Phaser.Time.TimerEvent | null = null;

    const show = () => {
      idx++;
      timer?.remove();
      if (idx >= slides.length) {
        this.envelopeStage();
        return;
      }
      const sl = slides[idx];
      const img = this.add.image(cx, cy, photoTexture(this, sl.photo, idx)).setMask(mask).setAlpha(0);
      s.addAt(img, 1);
      const base = coverFit(img, fw * 1.12, fh * 1.12);
      // Ken Burns: slow zoom + drift.
      if (!reducedMotion) {
        const dir = idx % 2 ? 1 : -1;
        img.x = cx - dir * 20;
        this.tweens.add({
          targets: img,
          scale: base * 1.08,
          x: cx + dir * 20,
          y: cy + (idx % 3 === 0 ? -14 : 14),
          duration: T.slideMs + T.crossfadeMs,
          ease: "Sine.easeInOut",
        });
      }
      this.tweens.add({ targets: img, alpha: 1, duration: T.crossfadeMs });
      const prev = current;
      if (prev) this.tweens.add({ targets: prev, alpha: 0, duration: T.crossfadeMs, onComplete: () => prev.destroy() });
      current = img;
      caption.setText(sl.caption).setAlpha(0);
      this.tweens.add({ targets: caption, alpha: 1, duration: 600, delay: 300 });
      count.setText(`${idx + 1} / ${slides.length}  ·  tap for next`);
      timer = this.time.delayedCall(T.slideMs, show);
    };
    this.cleanups.push(() => {
      timer?.remove();
      maskG.destroy();
    });
    this.onInput("pointerdown", (p) => {
      if (p.worldY < 1150) show();
    });
    show();
  }

  // ───────────── 4. Envelope + letter ─────────────

  private envelopeStage(): void {
    const s = this.newStage();
    const cx = this.W / 2;
    const cy = 660;
    const ew = 520;
    const eh = 340;

    const title = addTitle(this, cx, 300, "One more thing…", 56);
    const env = this.add.container(cx, cy);
    const body = this.add.graphics();
    body.fillStyle(0xf4d9c6, 1).fillRoundedRect(-ew / 2, -eh / 2, ew, eh, 18);
    body.fillStyle(0xe9c2ab, 1).fillTriangle(-ew / 2, eh / 2, 0, 10, ew / 2, eh / 2);
    body.fillStyle(0xeccab4, 1).fillTriangle(-ew / 2, -eh / 2, 0, 20, -ew / 2, eh / 2);
    body.fillTriangle(ew / 2, -eh / 2, 0, 20, ew / 2, eh / 2);
    const flap = this.add.graphics();
    flap.fillStyle(0xdfb39b, 1).fillTriangle(-ew / 2, 0, 0, eh / 2 + 10, ew / 2, 0);
    flap.y = -eh / 2;
    const seal = this.add.image(0, -10, "heart").setScale(0.55);
    env.add([body, flap, seal]);
    const hint = addText(this, cx, 920, "Tap to open 💌", { fontSize: "34px", color: CSS.blush });
    s.add([title, env, hint]);
    if (!reducedMotion) {
      this.tweens.add({ targets: env, y: cy - 12, angle: { from: -2, to: 2 }, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: hint, alpha: 0.4, duration: 800, yoyo: true, repeat: -1 });
    }
    env.setScale(0.5).setAlpha(0);
    this.tweens.add({ targets: env, scale: 1, alpha: 1, duration: 600, ease: "Back.easeOut" });

    let opened = false;
    this.onInput("pointerdown", () => {
      if (opened) return;
      opened = true;
      AudioManager.sfx("fwip", 0.8);
      AudioManager.duck(true);
      this.tweens.killTweensOf([env, hint]);
      hint.destroy();
      this.tweens.add({ targets: seal, alpha: 0, scale: 0.8, duration: 200 });
      this.tweens.add({
        targets: flap,
        scaleY: -1,
        duration: 380,
        ease: "Sine.easeInOut",
        onComplete: () => {
          this.fx.hearts(cx, cy - 100, 12);
          this.tweens.add({ targets: [env, title], alpha: 0, y: "+=200", duration: 500, delay: 200 });
          this.time.delayedCall(450, () => this.letterStage());
        },
      });
    });
  }

  private letterStage(): void {
    const s = this.newStage();
    const pw = 640;
    const ph = 1080;
    const cx = this.W / 2;
    const cy = 640;
    const paper = this.add.graphics();
    paper.fillStyle(0x000000, 0.3).fillRoundedRect(cx - pw / 2 + 6, cy - ph / 2 + 10, pw, ph, 22);
    paper.fillStyle(0xfff8ef, 1).fillRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 22);
    paper.lineStyle(2, 0xf3c9d6, 1);
    for (let y = cy - ph / 2 + 110; y < cy + ph / 2 - 40; y += 44) paper.lineBetween(cx - pw / 2 + 40, y, cx + pw / 2 - 40, y);
    paper.fillStyle(C.rose, 0.8).fillCircle(cx + pw / 2 - 50, cy - ph / 2 + 50, 16);
    s.add(paper);
    s.setY(900).setAlpha(0);
    this.tweens.add({ targets: s, y: 0, alpha: 1, duration: 700, ease: "Cubic.easeOut" });

    const hand = personal.letterStyle !== "rounded";
    const full = personal.letter;
    const txt = this.add.text(cx - pw / 2 + 50, cy - ph / 2 + 70, full, {
      fontFamily: hand ? FONT_HAND : FONT_UI,
      fontSize: hand ? "40px" : "32px",
      color: "#3d1a4f",
      lineSpacing: hand ? 4 : 10,
      wordWrap: { width: pw - 100, useAdvancedWrap: true },
    });
    txt.setResolution(2);
    // Shrink to fit.
    let size = hand ? 40 : 32;
    const maxH = ph - 230;
    while (txt.height > maxH && size > 18) {
      size -= 2;
      txt.setFontSize(size);
    }
    txt.setText("");
    s.add(txt);

    let i = 0;
    let done = false;
    const tick = this.time.addEvent({
      delay: T.typewriterCharMs,
      loop: true,
      startAt: -700,
      callback: () => {
        i++;
        txt.setText(full.slice(0, i));
        if (i % 3 === 0 && full[i - 1] !== " " && full[i - 1] !== "\n") AudioManager.sfx("click", 1.6 + Math.random() * 0.4, 0.12);
        if (i >= full.length) finish();
      },
    });
    const finish = () => {
      if (done) return;
      done = true;
      tick.remove();
      txt.setText(full);
      const btn = addButton(this, cx, cy + ph / 2 - 80, "💖  Continue", () => this.finalStage(), {
        width: 360,
        height: 88,
        fill: C.rose,
      });
      btn.setAlpha(0);
      s.add(btn);
      this.tweens.add({ targets: btn, alpha: 1, duration: 500, delay: 400 });
    };
    this.cleanups.push(() => tick.remove());
    this.onInput("pointerdown", () => finish()); // tap = skip typing
  }

  // ───────────── 5. Final screen ─────────────

  private finalStage(): void {
    const s = this.newStage();
    AudioManager.duck(false);
    AudioManager.sfx("chime");
    this.fx.confetti(100);

    const stars = totalStars();
    const t1 = addTitle(this, this.W / 2, 330, "Happy Birthday,", 64);
    const t2 = addTitle(this, this.W / 2, 460, `${personal.herName} 💖`, 88);
    const st = addText(this, this.W / 2, 590, `${"★".repeat(stars)}${"☆".repeat(Math.max(0, 12 - stars))}`, {
      fontSize: "36px",
      color: CSS.gold,
    });
    const from = addText(this, this.W / 2, 660, `with all my love — ${personal.myName}`, {
      fontSize: "30px",
      color: CSS.blush,
      fontStyle: "italic",
    });
    s.add([t1, t2, st, from]);
    [t1, t2, st, from].forEach((o, k) => {
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: 1, y: { from: o.y + 30, to: o.y }, delay: 200 + k * 250, duration: 600 });
    });

    if (personal.realGiftClue) {
      const reveal = addButton(this, this.W / 2, 860, "🎁 Your real gift is…", () => {
        reveal.destroy();
        AudioManager.sfx("sparkle");
        const clue = addText(this, this.W / 2, 860, personal.realGiftClue, {
          fontSize: "34px",
          fontStyle: "600",
          color: CSS.gold,
          wordWrap: { width: this.W - 100 },
        });
        s.add(clue);
        clue.setScale(0.3);
        this.tweens.add({ targets: clue, scale: 1, duration: 500, ease: "Back.easeOut" });
        this.fx.sparkles(this.W / 2, 860, 30);
      }, { width: 480, fill: C.gold, textColor: CSS.plum });
      s.add(reveal);
    }

    const again = addButton(this, this.W / 2, 1050, "Play again", () => {
      resetProgress();
      this.goTo(SceneKeys.Title);
    }, { width: 340, height: 88, fill: C.plumLight, textColor: CSS.blush, fontSize: 30 });
    s.add(again);

    // Gentle fireworks keep going.
    const ev = this.time.addEvent({
      delay: reducedMotion ? 2500 : 1300,
      loop: true,
      callback: () => this.fx.firework(Phaser.Math.Between(80, this.W - 80), Phaser.Math.Between(150, 300), Phaser.Utils.Array.GetRandom(FW_TINTS)),
    });
    this.cleanups.push(() => ev.remove());
  }
}
