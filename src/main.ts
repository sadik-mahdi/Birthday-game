import Phaser from "phaser";
import { applyUrlOverrides } from "./utils/params";
import { H, RENDER_SCALE, W } from "./utils/display";
import { CSS } from "./utils/colors";
import { BootScene } from "./scenes/BootScene";
import { TitleScene } from "./scenes/TitleScene";
import { MapScene } from "./scenes/MapScene";
import { Level1_HeartCatch } from "./scenes/Level1_HeartCatch";
import { Level2_MemoryMatch } from "./scenes/Level2_MemoryMatch";
import { Level3_Runner } from "./scenes/Level3_Runner";
import { Level4_Quiz } from "./scenes/Level4_Quiz";
import { FinaleScene } from "./scenes/FinaleScene";
import { UIScene } from "./scenes/UIScene";

applyUrlOverrides();

/** Wait briefly for the web fonts so Phaser text renders in Pacifico/Fredoka. */
async function waitForFonts(): Promise<void> {
  if (!document.fonts?.load) return;
  const timeout = new Promise<void>((r) => setTimeout(r, 2500));
  const fonts = Promise.all([
    document.fonts.load("40px Pacifico"),
    document.fonts.load("400 32px Fredoka"),
    document.fonts.load("600 32px Fredoka"),
    document.fonts.load("500 32px Caveat"),
  ]).then(() => undefined);
  await Promise.race([fonts, timeout]).catch(() => undefined);
}

waitForFonts().then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    backgroundColor: CSS.plum,
    width: W * RENDER_SCALE,
    height: H * RENDER_SCALE,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: { antialias: true, roundPixels: false, powerPreference: "high-performance" },
    input: { activePointers: 2 },
    fps: { target: 60 },
    physics: { default: "arcade", arcade: { debug: false } },
    scene: [
      BootScene,
      TitleScene,
      MapScene,
      Level1_HeartCatch,
      Level2_MemoryMatch,
      Level3_Runner,
      Level4_Quiz,
      FinaleScene,
      UIScene,
    ],
  });
  if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
});
