import Phaser from "phaser";
import { BaseScene } from "./BaseScene";
import { LEVELS, SceneKeys } from "./keys";
import { personal } from "../config/personal";
import { gameState, totalStars } from "../systems/GameState";
import { AudioManager } from "../systems/AudioManager";
import { Particles } from "../systems/Particles";
import { HUD } from "./UIScene";
import { addNightSky, addText, addTitle } from "../utils/ui";
import { C, CSS } from "../utils/colors";
import { reducedMotion } from "../utils/display";

const STOP_NAMES = ["Catch the Hearts", "Our Moments", "Birthday Runner", "How Well Do You Know Us?"];
/** Where the walking heart stands relative to a stop. */
const WALK_DX = -92;
const WALK_DY = -46;
const STOPS = [
  { x: 200, y: 1040 },
  { x: 520, y: 830 },
  { x: 200, y: 620 },
  { x: 520, y: 410 },
  { x: 330, y: 250 }, // finale
];

/**
 * "Our Journey" map. After a level is completed, a little heart walks
 * along the path to the next stop, which then unlocks with a sparkle and
 * a "memory unlocked" toast.
 */
export class MapScene extends BaseScene {
  private curve!: Phaser.Curves.Spline;
  private nodes: (Phaser.GameObjects.Container | null)[] = [];
  private walker!: Phaser.GameObjects.Container;
  private memoryText!: Phaser.GameObjects.Text;
  private fx!: Particles;
  private busy = false;

  constructor() {
    super(SceneKeys.Map);
  }

  create(): void {
    this.initCamera();
    this.nodes = [];
    this.busy = false;
    this.fx = new Particles(this);
    AudioManager.playMusic("map");
    addNightSky(this, this.W, this.H, 50);
    addTitle(this, this.W / 2, 110, "Our Journey", 64);

    const stars = totalStars();
    if (stars > 0) {
      addText(this, this.W / 2, 175, `★ ${stars} / 12`, { fontSize: "28px", color: CSS.gold, fontStyle: "600" });
    }

    this.curve = new Phaser.Curves.Spline(STOPS.flatMap((p) => [p.x, p.y]));
    const g = this.add.graphics();
    g.fillStyle(C.blush, 0.55);
    this.curve.getSpacedPoints(70).forEach((p) => g.fillCircle(p.x, p.y, 5));

    // During the cutscene, the stop being unlocked is drawn locked first.
    const just = gameState.justCompleted;
    const cutscene = just >= 0 && just < 4 && gameState.unlocked === just + 2;
    const shownUnlocked = cutscene ? just + 1 : gameState.unlocked;

    STOPS.forEach((_, i) => this.drawStop(i, shownUnlocked > i, false));

    this.memoryText = addText(this, this.W / 2, 1210, "", {
      fontSize: "28px",
      color: CSS.blush,
      fontStyle: "italic",
      wordWrap: { width: this.W - 80 },
    });

    const startAt = cutscene ? just : Math.min(gameState.unlocked, 5) - 1;
    this.walker = this.makeWalker(STOPS[startAt].x + WALK_DX, STOPS[startAt].y + WALK_DY);

    if (cutscene) {
      gameState.justCompleted = -1;
      this.busy = true;
      this.setMemory(just); // previous line until the new one unlocks
      this.time.delayedCall(700, () => this.walk(just, just + 1));
    } else {
      this.setMemory(Math.min(gameState.unlocked, 4) - 1);
    }
  }

  private setMemory(idx: number): void {
    const line = idx >= 0 ? personal.mapMemories[Math.min(idx, personal.mapMemories.length - 1)] : "";
    this.memoryText.setText(line ?? "");
  }

  private drawStop(i: number, unlocked: boolean, pop: boolean): void {
    this.nodes[i]?.destroy();
    const p = STOPS[i];
    const isFinale = i === 4;
    const r = isFinale ? 70 : 58;

    const node = this.add.container(p.x, p.y);
    const disc = this.add.graphics();
    if (unlocked) {
      disc.fillStyle(isFinale ? C.gold : C.rose, 0.25).fillCircle(0, 0, r + 16);
    }
    disc.fillStyle(unlocked ? (isFinale ? C.gold : C.rose) : C.plumMid, 1).fillCircle(0, 0, r);
    disc.lineStyle(5, unlocked ? C.cream : 0x6b4a7d, 1).strokeCircle(0, 0, r);
    node.add(disc);
    node.add(
      addText(this, 0, 0, unlocked ? (isFinale ? "🎂" : `${i + 1}`) : "🔒", {
        fontSize: isFinale ? "60px" : "48px",
        fontStyle: "700",
      }),
    );
    const label = addText(this, 0, r + 30, isFinale ? "The Celebration" : STOP_NAMES[i], {
      fontSize: "26px",
      color: unlocked ? CSS.cream : "#8a6e99",
      wordWrap: { width: 280 },
    });
    node.add(label);
    if (!isFinale && gameState.stars[i] > 0) {
      node.add(
        addText(this, 0, -r - 22, "★".repeat(gameState.stars[i]) + "☆".repeat(3 - gameState.stars[i]), {
          fontSize: "30px",
          color: CSS.gold,
        }),
      );
    }

    if (unlocked) {
      if (!reducedMotion) {
        this.tweens.add({ targets: disc, scale: 1.07, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
      node.setSize(r * 2 + 20, r * 2 + 20).setInteractive({ useHandCursor: true });
      node.on("pointerup", () => this.enter(i));
    }
    if (pop) {
      node.setScale(0.4);
      this.tweens.add({ targets: node, scale: 1, duration: 500, ease: "Back.easeOut" });
    }
    this.nodes[i] = node;
  }

  private enter(i: number): void {
    if (this.busy) return;
    AudioManager.sfx("pop");
    const p = STOPS[i];
    this.tweens.add({ targets: this.walker, x: p.x + WALK_DX, y: p.y + WALK_DY, duration: 250, ease: "Sine.easeOut" });
    this.goTo(i === 4 ? SceneKeys.Finale : LEVELS[i], undefined, p);
  }

  /** Little heart character with eyes and feet. */
  private makeWalker(x: number, y: number): Phaser.GameObjects.Container {
    const body = this.add.image(0, 0, "heart").setScale(0.75);
    const face = this.add.graphics();
    face.fillStyle(C.plum, 1).fillCircle(-11, -6, 4.5).fillCircle(11, -6, 4.5);
    face.fillStyle(C.white, 1).fillCircle(-9.5, -7.5, 1.6).fillCircle(12.5, -7.5, 1.6);
    face.lineStyle(3, C.plum, 1).beginPath().arc(0, 2, 7, 0.2, Math.PI - 0.2).strokePath();
    face.fillStyle(C.blush, 0.8).fillCircle(-19, 4, 4).fillCircle(19, 4, 4);
    const footL = this.add.ellipse(-12, 26, 16, 10, C.rose);
    const footR = this.add.ellipse(12, 26, 16, 10, C.rose);
    const shadow = this.add.ellipse(0, 36, 50, 12, 0x000000, 0.25);
    const c = this.add.container(x, y, [shadow, footL, footR, body, face]).setDepth(20);
    c.setData("feet", [footL, footR]);
    if (!reducedMotion) {
      this.tweens.add({ targets: [body, face], y: -5, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    return c;
  }

  private walk(from: number, to: number): void {
    const t0 = from / (STOPS.length - 1);
    const t1 = to / (STOPS.length - 1);
    const [footL, footR] = this.walker.getData("feet") as Phaser.GameObjects.Ellipse[];
    const stepTween = this.tweens.add({ targets: footL, y: 20, duration: 160, yoyo: true, repeat: -1 });
    const stepTween2 = this.tweens.add({ targets: footR, y: 20, duration: 160, yoyo: true, repeat: -1, delay: 160 });
    const tmp = new Phaser.Math.Vector2();
    const prog = { t: t0 };
    AudioManager.sfx("whoosh", 1.4, 0.5);
    this.tweens.add({
      targets: prog,
      t: t1,
      duration: reducedMotion ? 900 : 2200,
      ease: "Sine.easeInOut",
      onUpdate: () => {
        this.curve.getPoint(prog.t, tmp);
        const nx = tmp.x + WALK_DX;
        if (Math.abs(nx - this.walker.x) > 0.5) this.walker.scaleX = nx < this.walker.x ? -1 : 1;
        this.walker.setPosition(nx, tmp.y + WALK_DY);
      },
      onComplete: () => {
        stepTween.stop();
        stepTween2.stop();
        this.walker.scaleX = 1;
        this.unlockStop(to);
      },
    });
  }

  private unlockStop(i: number): void {
    const p = STOPS[i];
    AudioManager.sfx("sparkle");
    this.fx.sparkles(p.x, p.y, 26);
    this.fx.hearts(p.x, p.y, 8);
    this.drawStop(i, true, true);
    // Re-draw the completed stop so its fresh stars show with a pop.
    if (i > 0) this.drawStop(i - 1, true, true);
    if (i < 4) {
      this.setMemory(i);
      HUD.toast(`💖 Memory unlocked\n${personal.mapMemories[i] ?? ""}`, 2200);
    } else {
      HUD.toast("🎂 The celebration is ready!", 2200);
    }
    this.time.delayedCall(500, () => (this.busy = false));
  }
}
