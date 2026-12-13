import Phaser from "phaser";
import { H, RENDER_SCALE, W } from "../utils/display";
import { tuning } from "../config/tuning";
import type { SceneKey } from "./keys";
import { Transitions } from "../systems/Transitions";
import { AudioManager } from "../systems/AudioManager";
import { HUD } from "./UIScene";

/**
 * Common base for every scene: sets up the camera so code works in
 * 720×1280 design coordinates regardless of render scale, and provides
 * `goTo` for scene changes using the heart iris wipe.
 */
export abstract class BaseScene extends Phaser.Scene {
  protected readonly W = W;
  protected readonly H = H;
  private leaving = false;

  protected initCamera(fadeIn = true): void {
    this.leaving = false;
    const cam = this.cameras.main;
    cam.setZoom(RENDER_SCALE);
    cam.centerOn(W / 2, H / 2);
    if (!fadeIn) return;
    if (Transitions.isCovered) Transitions.open();
    else cam.fadeIn(tuning.transitions.fadeMs, 26, 11, 36);
  }

  /**
   * Leave for another scene. `from` = where the heart wipe closes to
   * (e.g. the map stop that was tapped); defaults to the centre.
   */
  protected goTo(key: SceneKey, data?: object, from?: { x: number; y: number }): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    HUD.hide();
    const start = () => {
      this.input.enabled = true;
      this.scene.start(key, data);
    };

    if (Transitions.ready) {
      AudioManager.sfx("whoosh");
      Transitions.close(start, from?.x, from?.y);
    } else {
      this.cameras.main.fadeOut(tuning.transitions.fadeMs, 26, 11, 36);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, start);
    }
  }
}
