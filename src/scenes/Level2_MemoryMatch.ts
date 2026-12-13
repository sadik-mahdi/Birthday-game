import Phaser from "phaser";
import { LevelBase } from "./LevelBase";
import { SceneKeys } from "./keys";
import { personal } from "../config/personal";
import { tuning } from "../config/tuning";
import { AudioManager } from "../systems/AudioManager";
import { HUD } from "./UIScene";
import { addNightSky, addText, addTitle } from "../utils/ui";
import { coverFit, photoTexture, queuePhotos } from "../utils/photos";
import { C, CSS } from "../utils/colors";
import { reducedMotion } from "../utils/display";

const T = tuning.level2;
const COLS = 3;
const CW = 196;
const CH = 236;
const GAP = 22;
const TOP = 200;

interface Card {
  c: Phaser.GameObjects.Container;
  back: Phaser.GameObjects.Image;
  front: Phaser.GameObjects.Container;
  pair: number;
  up: boolean;
  matched: boolean;
}

/** Level 2 — Our Moments. Flip cards to find the matching photo pairs. */
export class Level2_MemoryMatch extends LevelBase {
  private cards: Card[] = [];
  private open: Card[] = [];
  private moves = 0;
  private matches = 0;
  private lock = false;
  private caption!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.Level2);
  }

  preload(): void {
    queuePhotos(this, personal.memoryCards.map((m) => m.photo));
    // Missing photos are fine: they become placeholder cards.
    this.load.on("loaderror", () => undefined);
  }

  create(): void {
    // Calm level: no background music, only soft tones.
    this.setupLevel(false);
    this.cards = [];
    this.open = [];
    this.moves = 0;
    this.matches = 0;
    this.lock = false;

    addNightSky(this, this.W, this.H, 50);
    addTitle(this, this.W / 2, 140, "Our Moments", 54);
    this.makeBackTexture();

    const pairs = Math.min(T.pairs, personal.memoryCards.length);
    const deck = Phaser.Utils.Array.Shuffle([...Array(pairs).keys(), ...Array(pairs).keys()]);
    const gridW = COLS * CW + (COLS - 1) * GAP;
    const x0 = (this.W - gridW) / 2 + CW / 2;

    deck.forEach((pair, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      this.cards.push(this.makeCard(x0 + col * (CW + GAP), TOP + CH / 2 + row * (CH + GAP), pair, i));
    });

    this.caption = addText(this, this.W / 2, 1222, "Tap two cards to find a matching pair 💕", {
      fontSize: "30px",
      color: CSS.blush,
      wordWrap: { width: this.W - 60 },
    });

    HUD.show({ score: 0, label: "Moves" });
  }

  /** Card back: rose card with a pattern of little hearts. */
  private makeBackTexture(): void {
    if (this.textures.exists("cardBack")) return;
    const s = 2;
    const tex = this.textures.createCanvas("cardBack", CW * s, CH * s);
    if (!tex) return;
    const ctx = tex.getContext();
    const w = CW * s;
    const h = CH * s;
    const r = 28 * s;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.arcTo(w, 0, w, h, r);
      ctx.arcTo(w, h, 0, h, r);
      ctx.arcTo(0, h, 0, 0, r);
      ctx.arcTo(0, 0, w, 0, r);
      ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#ff5d8f");
    g.addColorStop(1, "#c2407a");
    path();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.font = `${26 * s}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#fff";
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        ctx.fillText("♥", (x + (y % 2 ? 0.5 : 0)) * 46 * s, y * 38 * s + 12 * s);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.font = `${84 * s}px sans-serif`;
    ctx.fillText("💖", w / 2, h / 2 + 6 * s);
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = "#ffd166";
    path();
    ctx.stroke();
    tex.refresh();
  }

  private makeCard(x: number, y: number, pair: number, i: number): Card {
    const m = personal.memoryCards[pair];
    const frontBg = this.add.graphics();
    frontBg.fillStyle(C.cream, 1).fillRoundedRect(-CW / 2, -CH / 2, CW, CH, 26);
    const photo = this.add.image(0, -8, photoTexture(this, m.photo, pair));
    coverFit(photo, CW - 20, CH - 36);
    const front = this.add.container(0, 0, [frontBg, photo]);
    front.setVisible(false);
    const back = this.add.image(0, 0, "cardBack").setDisplaySize(CW, CH);

    const c = this.add.container(x, y, [front, back]).setSize(CW, CH);
    c.setInteractive({ useHandCursor: true });
    const card: Card = { c, back, front, pair, up: false, matched: false };
    c.on("pointerup", () => this.flip(card));

    // Deal in.
    if (!reducedMotion) {
      c.setScale(0).setAngle(Phaser.Math.Between(-20, 20));
      this.tweens.add({ targets: c, scale: 1, angle: 0, delay: 80 * i, duration: 380, ease: "Back.easeOut" });
    }
    return card;
  }

  /** scaleX squeeze → swap face → expand. */
  private turn(card: Card, faceUp: boolean, done?: () => void): void {
    card.up = faceUp;
    const half = reducedMotion ? 1 : T.flipMs / 2;
    AudioManager.sfx("fwip", faceUp ? 1.05 : 0.95, 0.25);
    this.tweens.add({
      targets: card.c,
      scaleX: 0,
      duration: half,
      ease: "Sine.easeIn",
      onComplete: () => {
        card.front.setVisible(faceUp);
        card.back.setVisible(!faceUp);
        this.tweens.add({ targets: card.c, scaleX: 1, duration: half, ease: "Sine.easeOut", onComplete: done });
      },
    });
  }

  private flip(card: Card): void {
    if (this.lock || this.finished || card.up || card.matched || this.open.length >= 2) return;
    this.open.push(card);
    this.turn(card, true, () => {
      if (this.open.length === 2 && this.open[1] === card) this.check();
    });
    if (this.open.length === 2) this.lock = true;
  }

  private check(): void {
    const [a, b] = this.open;
    this.moves++;
    HUD.setScore(this.moves);

    if (a.pair === b.pair) {
      a.matched = b.matched = true;
      this.matches++;
      AudioManager.sfx("chime", 1 + this.matches * 0.04, 0.35);
      for (const card of [a, b]) {
        const glow = this.add.graphics().setDepth(card.c.depth - 1);
        glow.fillStyle(C.gold, 0.5).fillRoundedRect(card.c.x - CW / 2 - 10, card.c.y - CH / 2 - 10, CW + 20, CH + 20, 32);
        this.tweens.add({ targets: glow, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
        this.tweens.add({ targets: card.c, scale: 1.1, duration: 160, yoyo: true, ease: "Sine.easeOut" });
        this.fx.hearts(card.c.x, card.c.y, 8);
        card.c.disableInteractive();
      }
      this.caption.setText(personal.memoryCards[a.pair].caption).setColor(CSS.cream);
      this.tweens.add({ targets: this.caption, scale: { from: 1.2, to: 1 }, duration: 300, ease: "Back.easeOut" });
      this.open = [];
      this.lock = false;
      if (this.matches === Math.min(T.pairs, personal.memoryCards.length)) this.done();
    } else {
      this.time.delayedCall(700, () => {
        for (const card of [a, b]) {
          if (!reducedMotion) this.tweens.add({ targets: card.c, x: card.c.x + 8, duration: 50, yoyo: true, repeat: 2 });
        }
        this.time.delayedCall(250, () => {
          this.turn(a, false);
          this.turn(b, false, () => {
            this.open = [];
            this.lock = false;
          });
        });
      });
    }
  }

  private done(): void {
    const stars = this.moves <= T.stars3MaxMoves ? 3 : this.moves <= T.stars2MaxMoves ? 2 : 1;
    this.time.delayedCall(900, () => {
      HUD.hide();
      this.win(stars, "All our moments 💞", `Found every pair in ${this.moves} moves.`);
    });
  }
}
