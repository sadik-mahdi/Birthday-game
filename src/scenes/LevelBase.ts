import { BaseScene } from "./BaseScene";
import { LEVELS, SceneKeys, type SceneKey } from "./keys";
import { canSkip, completeLevel, recordFail } from "../systems/GameState";
import { AudioManager } from "../systems/AudioManager";
import { Particles } from "../systems/Particles";
import { showPanel, type PanelButton } from "../utils/ui";
import { C, CSS } from "../utils/colors";

/**
 * Shared bits for the four levels: index, particles, music, and the
 * end-of-level panels (win → stars → map; fail → retry / skip).
 */
export abstract class LevelBase extends BaseScene {
  protected fx!: Particles;
  protected finished = false;

  protected get levelIdx(): number {
    return LEVELS.indexOf(this.scene.key as SceneKey);
  }

  /** Call at the start of create(). `music: false` = quiet level (no background loop). */
  protected setupLevel(music = true): void {
    this.finished = false;
    this.initCamera();
    this.fx = new Particles(this);
    if (music) AudioManager.playMusic("level");
    else AudioManager.stopMusic(800);
  }

  protected win(stars: number, title: string, message?: string): void {
    if (this.finished) return;
    this.finished = true;
    AudioManager.sfx("chime");
    this.fx.confetti(90);
    this.time.delayedCall(700, () => {
      showPanel(this, {
        title,
        message,
        stars,
        buttons: [
          {
            label: "Continue 💖",
            onClick: () => {
              completeLevel(this.levelIdx, stars);
              this.goTo(SceneKeys.Map);
            },
          },
        ],
      });
    });
  }

  protected fail(title: string, message: string): void {
    if (this.finished) return;
    this.finished = true;
    recordFail(this.levelIdx);
    AudioManager.sfx("bonk", 0.8);
    const buttons: PanelButton[] = [{ label: "Try again", onClick: () => this.scene.restart() }];
    if (canSkip(this.levelIdx)) {
      buttons.push({
        label: "Skip this level ⏭",
        onClick: () => {
          completeLevel(this.levelIdx, 1);
          this.goTo(SceneKeys.Map);
        },
        fill: C.plumMid,
        textColor: CSS.gold,
      });
    }
    buttons.push({ label: "Back to map", onClick: () => this.goTo(SceneKeys.Map), fill: C.plumLight });
    this.time.delayedCall(500, () => showPanel(this, { title, message, buttons }));
  }
}
