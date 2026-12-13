import Phaser from "phaser";
import { LevelBase } from "./LevelBase";
import { SceneKeys } from "./keys";
import { personal } from "../config/personal";
import { tuning } from "../config/tuning";
import { AudioManager } from "../systems/AudioManager";
import { heartPoints } from "../systems/Transitions";
import { HUD } from "./UIScene";
import { addText } from "../utils/ui";
import { C, CSS, FONT_UI } from "../utils/colors";
import { reducedMotion } from "../utils/display";

const T = tuning.level3;
const PLAYER_X = 180;
const GROUND = 1010;
const hex = (s: string) => Phaser.Display.Color.HexStringToColor(s).color;

interface Thing {
  obj: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject;
  wx: number; // world x
  kind: "letter" | "puddle" | "cactus";
  charIdx: number;
  y: number;
  done: boolean;
}

/**
 * Level 3 — Birthday Runner. Auto-run; tap / Space / ↑ to jump (double
 * jump allowed). Collect the letters of HAPPY BIRTHDAY <NAME>. Obstacles
 * only make you blink and step back — you can't lose.
 */
export class Level3_Runner extends LevelBase {
  private phrase = "";
  private queue: number[] = [];
  private collected = new Set<number>();
  private total = 0;
  private things: Thing[] = [];
  private nextX = 0;
  private spacing = 900;
  private dist = 0;
  private running = false;
  private hits = 0;
  private invuln = 0;
  private pushBack = 0;
  private vy = 0;
  private py = GROUND;
  private jumps = 0;
  private runPhase = 0;
  private player!: Phaser.GameObjects.Container;
  private legs: Phaser.GameObjects.Rectangle[] = [];
  private pony!: Phaser.GameObjects.Graphics;
  private slots = new Map<number, Phaser.GameObjects.Text>();
  private layers: { ts: Phaser.GameObjects.TileSprite; k: number }[] = [];
  private arch?: { obj: Phaser.GameObjects.Container; wx: number };

  constructor() {
    super(SceneKeys.Level3);
  }

  create(): void {
    this.setupLevel();
    this.phrase = `HAPPY BIRTHDAY ${personal.herName}`.toUpperCase();
    this.queue = [];
    for (let i = 0; i < this.phrase.length; i++) if (/[A-Z]/.test(this.phrase[i])) this.queue.push(i);
    this.total = this.queue.length;
    this.collected = new Set();
    this.things = [];
    this.layers = [];
    this.slots = new Map();
    this.arch = undefined;
    this.dist = 0;
    this.hits = 0;
    this.invuln = 0;
    this.pushBack = 0;
    this.vy = 0;
    this.py = GROUND;
    this.jumps = 0;
    this.running = false;
    this.spacing = Phaser.Math.Clamp(
      (T.targetSeconds * T.runSpeed) / Math.max(1, this.total),
      T.letterSpacingMinPx,
      T.letterSpacingMaxPx,
    );
    this.nextX = 700;

    this.buildWorld();
    this.buildBanner();
    this.buildPlayer();

    HUD.show({ score: 0, goal: this.total, label: "Letters" });

    this.input.on("pointerdown", () => this.jump());
    this.input.keyboard?.on("keydown-SPACE", () => this.jump());
    this.input.keyboard?.on("keydown-UP", () => this.jump());
    this.input.keyboard?.on("keydown-W", () => this.jump());

    const hint = addText(this, this.W / 2, 560, "Tap to jump · tap again for a double jump\nCollect the letters ✨", {
      fontSize: "32px",
      lineSpacing: 10,
      stroke: CSS.plum,
      strokeThickness: 6,
    }).setDepth(40);
    this.tweens.add({ targets: hint, alpha: 0, delay: 2600, duration: 500, onComplete: () => hint.destroy() });
    this.time.delayedCall(900, () => (this.running = true));
  }

  // ───────────── world ─────────────

  private canvasTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): void {
    if (this.textures.exists(key)) return;
    const t = this.textures.createCanvas(key, w * 2, h * 2);
    if (!t) return;
    const ctx = t.getContext();
    ctx.scale(2, 2);
    draw(ctx);
    t.refresh();
  }

  private buildWorld(): void {
    const W = this.W;
    this.canvasTex("run:sky", 8, 1280, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 1280);
      g.addColorStop(0, "#2b1238");
      g.addColorStop(0.35, "#7a2f6b");
      g.addColorStop(0.62, "#ff7a8a");
      g.addColorStop(0.8, "#ffc28a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 8, 1280);
    });
    this.canvasTex("run:city", 720, 320, (ctx) => {
      let x = 0;
      let i = 0;
      while (x < 720) {
        const bw = 50 + ((i * 37) % 60);
        const bh = 110 + ((i * 71) % 190);
        ctx.fillStyle = i % 2 ? "#6b2d63" : "#5a2558";
        ctx.fillRect(x, 320 - bh, bw - 4, bh);
        ctx.fillStyle = "rgba(255,209,102,0.55)";
        for (let wy = 320 - bh + 14; wy < 300; wy += 26) {
          for (let wx = x + 8; wx < x + bw - 14; wx += 16) {
            if ((wx * 7 + wy * 3 + i) % 5 < 2) ctx.fillRect(wx, wy, 7, 10);
          }
        }
        x += bw;
        i++;
      }
    });
    this.canvasTex("run:park", 720, 240, (ctx) => {
      ctx.fillStyle = "#3a1e45";
      ctx.fillRect(0, 170, 720, 70);
      for (let i = 0; i < 6; i++) {
        const tx = 40 + i * 125 + ((i * 29) % 40);
        ctx.fillStyle = "#2d1838";
        ctx.fillRect(tx - 6, 120, 12, 60);
        ctx.fillStyle = i % 2 ? "#4a2456" : "#3f1f4b";
        ctx.beginPath();
        ctx.arc(tx, 100, 48 + (i % 3) * 8, 0, Math.PI * 2);
        ctx.arc(tx - 30, 125, 32, 0, Math.PI * 2);
        ctx.arc(tx + 30, 125, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lamp post
      ctx.fillStyle = "#24122e";
      ctx.fillRect(330, 70, 6, 110);
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(333, 66, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    this.canvasTex("run:lights", 720, 120, (ctx) => {
      ctx.strokeStyle = "rgba(255,246,238,0.5)";
      ctx.lineWidth = 2;
      const cols = ["#ff5d8f", "#ffd166", "#7bdff2", "#b48cff", "#8ef0a6"];
      for (let seg = 0; seg < 2; seg++) {
        const x0 = seg * 360;
        ctx.beginPath();
        ctx.moveTo(x0, 20);
        ctx.quadraticCurveTo(x0 + 180, 110, x0 + 360, 20);
        ctx.stroke();
        for (let b = 1; b < 10; b++) {
          const t = b / 10;
          const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + 180) + t * t * (x0 + 360);
          const by = (1 - t) * (1 - t) * 20 + 2 * (1 - t) * t * 110 + t * t * 20;
          ctx.fillStyle = cols[(b + seg) % cols.length];
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(bx, by + 8, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    });
    this.canvasTex("run:ground", 720, 280, (ctx) => {
      ctx.fillStyle = "#4b2a5c";
      ctx.fillRect(0, 0, 720, 280);
      ctx.fillStyle = "#ff8fb1";
      ctx.fillRect(0, 0, 720, 10);
      ctx.fillStyle = "#6a3a7a";
      for (let x = 0; x < 720; x += 90) ctx.fillRect(x + 10, 40, 60, 14);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let x = 0; x < 720; x += 45) ctx.fillRect(x, 90 + ((x / 45) % 3) * 40, 20, 8);
    });

    this.add.image(W / 2, 640, "run:sky").setDisplaySize(W, 1280);
    const sun = this.add.circle(W * 0.7, 760, 110, 0xffd166, 0.85);
    this.add.image(sun.x, sun.y, "glow").setScale(7).setTint(0xff9a6a).setAlpha(0.5);
    const mk = (key: string, y: number, h: number, k: number) => {
      const ts = this.add.tileSprite(W / 2, y, W, h, key).setOrigin(0.5, 1).setTileScale(0.5, 0.5);
      this.layers.push({ ts, k });
    };
    mk("run:city", 900, 320, 0.15);
    mk("run:park", 1000, 240, 0.4);
    mk("run:ground", 1280, 280, 1);
    mk("run:lights", 400, 120, 0.7);
  }

  private buildBanner(): void {
    // Words on lines: "HAPPY BIRTHDAY" then the name (wraps if long).
    const words: { start: number; text: string }[] = [];
    this.phrase.replace(/\S+/g, (m, off: number) => {
      words.push({ start: off, text: m });
      return m;
    });
    const slot = 40;
    const maxW = this.W - 60;
    const lines: { start: number; text: string }[][] = [[]];
    let lineW = 0;
    for (const w of words) {
      const ww = w.text.length * slot;
      if (lineW > 0 && lineW + slot + ww > maxW) {
        lines.push([]);
        lineW = 0;
      }
      lines[lines.length - 1].push(w);
      lineW += (lineW > 0 ? slot : 0) + ww;
    }
    // Keep "HAPPY BIRTHDAY" and the name on separate lines when possible.
    if (lines.length === 1 && words.length > 2) {
      lines[0] = words.slice(0, 2);
      lines.push(words.slice(2));
    }

    const bg = this.add.graphics().setDepth(30);
    const top = 120;
    const h = lines.length * 52 + 22;
    bg.fillStyle(C.plum, 0.65).fillRoundedRect(24, top, this.W - 48, h, 24);
    bg.lineStyle(3, C.blush, 0.6).strokeRoundedRect(24, top, this.W - 48, h, 24);

    lines.forEach((line, li) => {
      const chars = line.reduce((n, w) => n + w.text.length, 0) + (line.length - 1);
      let x = this.W / 2 - (chars * slot) / 2 + slot / 2;
      const y = top + 37 + li * 52;
      line.forEach((w) => {
        for (let k = 0; k < w.text.length; k++) {
          const idx = w.start + k;
          const ch = this.phrase[idx];
          const t = this.add
            .text(x, y, ch, {
              fontFamily: FONT_UI,
              fontSize: "36px",
              fontStyle: "700",
              color: "#6b4a7d",
            })
            .setOrigin(0.5)
            .setDepth(31)
            .setResolution(2);
          if (/[A-Z]/.test(ch)) this.slots.set(idx, t);
          else t.setColor(CSS.blush);
          x += slot;
        }
        x += slot;
      });
    });
  }

  private buildPlayer(): void {
    const a = personal.avatar;
    const skin = hex(a.skinColor);
    const hair = hex(a.hairColor);
    const outfit = hex(a.outfitColor);

    const shadow = this.add.ellipse(0, 2, 70, 14, 0x000000, 0.3);
    const legL = this.add.rectangle(-10, -30, 12, 34, skin).setOrigin(0.5, 0);
    const legR = this.add.rectangle(10, -30, 12, 34, skin).setOrigin(0.5, 0);
    const shoeL = this.add.rectangle(-10, 2, 18, 8, C.white);
    const shoeR = this.add.rectangle(10, 2, 18, 8, C.white);
    legL.setData("shoe", shoeL);
    legR.setData("shoe", shoeR);
    this.legs = [legL, legR];

    const body = this.add.graphics();
    body.fillStyle(outfit, 1);
    body.fillTriangle(-30, -24, 30, -24, 0, -80);
    body.fillRoundedRect(-20, -82, 40, 40, 12);
    body.fillStyle(C.white, 0.25).fillRect(-30, -32, 60, 6);
    body.fillStyle(skin, 1).fillCircle(-26, -58, 8).fillCircle(26, -58, 8);

    this.pony = this.add.graphics();
    this.pony.fillStyle(hair, 1).fillEllipse(-46, -118, 34, 22).fillCircle(-34, -118, 10);
    this.pony.setPosition(0, 0);

    const head = this.add.graphics();
    head.fillStyle(hair, 1).fillCircle(0, -120, 44);
    head.fillStyle(skin, 1).fillCircle(4, -114, 38);
    head.fillStyle(hair, 1).fillEllipse(-6, -146, 80, 30);
    head.fillStyle(C.plum, 1).fillEllipse(14, -114, 8, 12).fillEllipse(32, -114, 8, 12);
    head.fillStyle(C.white, 1).fillCircle(15, -117, 2).fillCircle(33, -117, 2);
    head.fillStyle(C.rose, 0.55).fillCircle(4, -100, 7).fillCircle(38, -100, 6);
    head.lineStyle(3, C.plum, 1).beginPath().arc(24, -102, 6, 0.2, Math.PI - 0.2).strokePath();
    // Bow
    head.fillStyle(C.rose, 1).fillTriangle(-22, -160, -44, -172, -40, -148).fillTriangle(-22, -160, -2, -174, -4, -148);
    head.fillStyle(C.gold, 1).fillCircle(-22, -160, 6);

    this.player = this.add
      .container(PLAYER_X, GROUND, [shadow, legL, legR, shoeL, shoeR, this.pony, body, head])
      .setDepth(20);
  }

  // ───────────── loop ─────────────

  private jump(): void {
    if (!this.running || this.finished) return;
    if (this.jumps >= 2) return;
    this.vy = this.jumps === 0 ? T.jumpVelocity : T.doubleJumpVelocity;
    this.jumps++;
    AudioManager.sfx("fwip", this.jumps === 1 ? 1 : 1.3, 0.8);
    if (this.jumps === 2) this.fx.sparkles(this.player.x, this.player.y - 40, 8);
    if (!reducedMotion) {
      this.tweens.add({ targets: this.player, scaleY: { from: 1.15, to: 1 }, scaleX: { from: 0.9, to: 1 }, duration: 180 });
    }
  }

  update(_t: number, dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;

    // Scroll (or step back after a bump).
    let dx = 0;
    if (this.pushBack > 0) {
      const step = Math.min(this.pushBack, 600 * dt);
      this.pushBack -= step;
      dx = -step;
    } else if (this.running && !this.finished) {
      dx = T.runSpeed * dt;
    }
    this.dist += dx;
    for (const l of this.layers) l.ts.tilePositionX = (this.dist * l.k) / 0.5;

    // Player physics.
    {
      this.vy += T.gravity * dt;
      this.py += this.vy * dt;
      if (this.py >= GROUND) {
        if (this.jumps > 0 && this.vy > 200) AudioManager.sfx("pop", 0.6, 0.3);
        this.py = GROUND;
        this.vy = 0;
        this.jumps = 0;
      }
    }
    this.player.y = this.py;
    const air = this.py < GROUND - 1;
    (this.player.list[0] as Phaser.GameObjects.Ellipse).setVisible(!air); // shadow

    // Running legs + ponytail swing.
    if (dx > 0 && !air) this.runPhase += dt * 16;
    const s = Math.sin(this.runPhase);
    this.legs.forEach((leg, i) => {
      const a = air ? (i ? -0.5 : 0.4) : (i ? s : -s) * 0.6;
      leg.rotation = a;
      const shoe = leg.getData("shoe") as Phaser.GameObjects.Rectangle;
      shoe.setPosition(leg.x - Math.sin(a) * 34, leg.y + Math.cos(a) * 34);
    });
    this.pony.rotation = air ? -0.15 : Math.sin(this.runPhase * 0.5) * 0.08;

    // Blink while invulnerable.
    if (this.invuln > 0) {
      this.invuln -= dtMs;
      this.player.alpha = this.invuln > 0 ? (Math.floor(this.invuln / 90) % 2 ? 0.35 : 1) : 1;
    }

    if (!this.running || this.finished) return;
    this.spawnAhead();
    this.updateThings();
    this.updateArch();
  }

  private spawnAhead(): void {
    while (this.queue.length > 0 && this.nextX - this.dist < this.W + 300) {
      const idx = this.queue.shift()!;
      const first = this.things.length === 0;
      if (!first && Math.random() < T.obstacleChance) this.spawnObstacle(this.nextX - this.spacing / 2);
      const heights = [80, 80, 240, 240, 360];
      this.spawnLetter(idx, this.nextX, GROUND - Phaser.Utils.Array.GetRandom(heights));
      this.nextX += this.spacing;
    }
  }

  private spawnLetter(idx: number, wx: number, y: number): void {
    const glow = this.add.image(0, 0, "glow").setScale(1.6).setTint(C.gold).setAlpha(0.6);
    const star = this.add.image(0, 0, "heart").setScale(0.62);
    const txt = this.add
      .text(0, 2, this.phrase[idx], { fontFamily: FONT_UI, fontSize: "40px", fontStyle: "700", color: CSS.white })
      .setOrigin(0.5)
      .setResolution(2)
      .setStroke(CSS.plum, 5);
    const c = this.add.container(0, y, [glow, star, txt]).setDepth(15);
    if (!reducedMotion) this.tweens.add({ targets: c, y: y - 14, duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.things.push({ obj: c, wx, kind: "letter", charIdx: idx, y, done: false });
  }

  private spawnObstacle(wx: number): void {
    const kind = Math.random() < 0.5 ? "puddle" : "cactus";
    const img = this.add
      .image(0, GROUND + (kind === "puddle" ? 4 : 0), kind)
      .setOrigin(0.5, 1)
      .setScale(kind === "puddle" ? 0.55 : 0.5)
      .setDepth(14);
    this.things.push({ obj: img, wx, kind, charIdx: -1, y: GROUND, done: false });
  }

  private updateThings(): void {
    const feet = this.py;
    const headY = this.py - 170;
    for (const th of this.things) {
      if (th.kind === "letter" && th.done) continue; // flying to the banner
      const sx = PLAYER_X + (th.wx - this.dist);
      th.obj.x = sx;
      if (th.done) {
        if (sx < -120) th.obj.destroy();
        continue;
      }

      if (th.kind === "letter") {
        const ly = (th.obj as Phaser.GameObjects.Container).y;
        if (Math.abs(sx - PLAYER_X) < 60 && ly > headY - 30 && ly < feet + 10) {
          this.collect(th);
        } else if (sx < -60) {
          // Missed: it comes back later.
          th.done = true;
          th.obj.destroy();
          this.queue.push(th.charIdx);
        }
      } else {
        const halfW = th.kind === "puddle" ? 50 : 26;
        const height = th.kind === "puddle" ? 14 : 100;
        if (this.invuln <= 0 && Math.abs(sx - PLAYER_X) < halfW + 16 && feet > GROUND - height) {
          this.bump(th);
        }
        if (sx < -120) th.obj.destroy();
      }
    }
    this.things = this.things.filter((t) => t.obj.active);
  }

  private collect(th: Thing): void {
    th.done = true;
    this.collected.add(th.charIdx);
    const c = th.obj as Phaser.GameObjects.Container;
    this.tweens.killTweensOf(c);
    AudioManager.sfx("ding", 1 + this.collected.size * 0.03);
    this.fx.sparkles(c.x, c.y, 12);

    // Fly to the banner slot.
    const slot = this.slots.get(th.charIdx);
    if (slot) {
      this.tweens.add({
        targets: c,
        x: slot.x,
        y: slot.y,
        scale: 0.5,
        duration: 450,
        ease: "Cubic.easeIn",
        onComplete: () => {
          c.destroy();
          slot.setColor(CSS.gold).setShadow(0, 0, CSS.rose, 10, true, true);
          this.tweens.add({ targets: slot, scale: { from: 1.6, to: 1 }, duration: 260, ease: "Back.easeOut" });
        },
      });
    } else {
      c.destroy();
    }
    HUD.setScore(this.collected.size);
    if (this.collected.size === this.total) this.spawnArch();
  }

  private bump(th: Thing): void {
    th.done = true;
    this.hits++;
    this.invuln = T.blinkMs;
    this.pushBack = T.obstacleKnockbackPx;
    AudioManager.sfx("bonk", 1.1, 0.7);
    this.fx.popText(PLAYER_X + 30, this.py - 200, th.kind === "puddle" ? "splash! 💦" : "ouch! 🌵", CSS.sky, 32);
    this.tweens.add({ targets: th.obj, alpha: 0.25, duration: 300 });
  }

  private spawnArch(): void {
    const wx = Math.max(this.nextX, this.dist + this.W + 100);
    const g = this.add.graphics();
    const pts = heartPoints(340, 0, -250);
    g.lineStyle(34, C.rose, 1).strokePoints(pts, true, true);
    g.lineStyle(12, C.blush, 1).strokePoints(pts, true, true);
    const glow = this.add.image(0, -250, "glow").setScale(7).setTint(C.rose).setAlpha(0.35);
    const label = addText(this, 0, -250, "🎂", { fontSize: "80px" });
    // Clip the bottom of the heart so it reads as an arch over the path.
    const obj = this.add.container(0, GROUND, [glow, g, label]).setDepth(12);
    this.arch = { obj, wx };
    HUD.toast("All the letters! Run to the heart 💖", 1800);
  }

  private updateArch(): void {
    if (!this.arch) return;
    const sx = PLAYER_X + (this.arch.wx - this.dist);
    this.arch.obj.x = sx;
    if (sx <= PLAYER_X + 10) {
      this.running = false;
      this.player.alpha = 1;
      this.fx.hearts(PLAYER_X, this.py - 120, 20);
      HUD.hide();
      const stars = this.hits <= 1 ? 3 : this.hits <= 4 ? 2 : 1;
      this.win(stars, `HAPPY BIRTHDAY! 🎉`, this.hits === 0 ? "Not a single bump!" : `${this.hits} little bump${this.hits > 1 ? "s" : ""} along the way.`);
    }
  }
}
