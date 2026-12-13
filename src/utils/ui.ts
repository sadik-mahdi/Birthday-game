import Phaser from "phaser";
import { RENDER_SCALE, reducedMotion } from "./display";
import { C, CSS, FONT_TITLE, FONT_UI } from "./colors";
import { AudioManager } from "../systems/AudioManager";

/** Text that stays crisp on high-DPI screens. */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT_UI,
    fontSize: "32px",
    color: CSS.cream,
    align: "center",
    ...style,
  });
  t.setResolution(Math.max(RENDER_SCALE, window.devicePixelRatio || 1));
  t.setOrigin(0.5);
  return t;
}

export function addTitle(scene: Phaser.Scene, x: number, y: number, text: string, size = 72): Phaser.GameObjects.Text {
  return addText(scene, x, y, text, {
    fontFamily: FONT_TITLE,
    fontSize: `${size}px`,
    color: CSS.blush,
    stroke: CSS.plum,
    strokeThickness: 2,
    shadow: { offsetX: 0, offsetY: 0, color: CSS.rose, blur: 24, fill: true, stroke: true },
    padding: { x: 16, y: 16 },
  });
}

export interface ButtonOpts {
  width?: number;
  height?: number;
  fill?: number;
  textColor?: string;
  fontSize?: number;
  /** Wrap long labels inside the button. */
  wrap?: boolean;
  /** Play the click sound (default true). */
  sound?: boolean;
}

/** Big rounded button with press animation and hover glow (≥ 48px tall). */
export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOpts = {},
): Phaser.GameObjects.Container {
  const w = opts.width ?? 420;
  const h = Math.max(48, opts.height ?? 96);
  const fill = opts.fill ?? C.rose;

  const glow = scene.add.graphics();
  glow.fillStyle(fill, 0.35);
  glow.fillRoundedRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, h / 2 + 8);
  glow.setAlpha(0);

  const bg = scene.add.graphics();
  bg.fillStyle(0x000000, 0.18);
  bg.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
  bg.fillStyle(fill, 1);
  bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  bg.fillStyle(0xffffff, 0.18);
  bg.fillRoundedRect(-w / 2 + 12, -h / 2 + 6, w - 24, h * 0.38, h * 0.2);

  const txt = addText(scene, 0, 0, label, {
    fontSize: `${opts.fontSize ?? 36}px`,
    fontStyle: "600",
    color: opts.textColor ?? CSS.white,
    ...(opts.wrap ? { wordWrap: { width: w - 48, useAdvancedWrap: true } } : {}),
  });

  const c = scene.add.container(x, y, [glow, bg, txt]);
  c.setSize(w, h);
  c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
  if (c.input) c.input.cursor = "pointer";

  c.on("pointerover", () => scene.tweens.add({ targets: glow, alpha: 1, duration: 150 }));
  c.on("pointerout", () => {
    pressed = false;
    scene.tweens.add({ targets: glow, alpha: 0, duration: 150 });
    scene.tweens.add({ targets: c, scale: 1, duration: 120, ease: "Sine.easeOut" });
  });
  let pressed = false;
  c.on("pointerdown", () => {
    if (c.getData("disabled")) return;
    pressed = true;
    scene.tweens.add({ targets: c, scale: 0.94, duration: 80, ease: "Sine.easeOut" });
  });
  let firing = false; // a fast double-tap shouldn't fire twice
  c.on("pointerup", () => {
    if (!pressed || firing || c.getData("disabled")) return;
    pressed = false;
    firing = true;
    if (opts.sound !== false) AudioManager.sfx("click");
    scene.tweens.add({
      targets: c,
      scale: 1,
      duration: 220,
      ease: "Back.easeOut",
      onComplete: () => {
        firing = false;
        onClick();
      },
    });
  });
  return c;
}

/** Vertical night-sky gradient + twinkling stars. */
export function addNightSky(scene: Phaser.Scene, w: number, h: number, starCount = 60): void {
  const g = scene.add.graphics();
  g.fillGradientStyle(C.plum, C.plum, C.plumMid, C.plumMid, 1);
  g.fillRect(0, 0, w, h);
  const count = reducedMotion ? Math.floor(starCount / 2) : starCount;
  for (let i = 0; i < count; i++) {
    const s = scene.add.image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h * 0.85), "dot");
    s.setScale(Phaser.Math.FloatBetween(0.12, 0.32)).setAlpha(Phaser.Math.FloatBetween(0.3, 0.9));
    if (!reducedMotion) {
      scene.tweens.add({
        targets: s,
        alpha: 0.15,
        duration: Phaser.Math.Between(900, 2400),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000),
        ease: "Sine.easeInOut",
      });
    }
  }
}

/** Enable/disable a button made with addButton (disabled = dimmed, ignores taps). */
export function setButtonEnabled(btn: Phaser.GameObjects.Container, enabled: boolean): void {
  btn.setData("disabled", !enabled);
  btn.setAlpha(enabled ? 1 : 0.5);
}

/** The label text object of a button made with addButton. */
export function buttonLabel(btn: Phaser.GameObjects.Container): Phaser.GameObjects.Text {
  return btn.list[2] as Phaser.GameObjects.Text;
}

export interface PanelButton {
  label: string;
  onClick: () => void;
  fill?: number;
  textColor?: string;
}

/**
 * Centered card that pops in over a dimmed scene (level complete / try again).
 * `stars` = 0 hides the star row.
 */
export function showPanel(
  scene: Phaser.Scene,
  opts: { title: string; message?: string; stars?: number; buttons: PanelButton[] },
): Phaser.GameObjects.Container {
  const W = 720;
  const H = 1280;
  const shade = scene.add.rectangle(W / 2, H / 2, W, H, C.plum, 0).setDepth(900).setInteractive();
  scene.tweens.add({ targets: shade, fillAlpha: 0.7, duration: 300 });

  const cardH = 360 + (opts.message ? 90 : 0) + (opts.stars ? 110 : 0) + opts.buttons.length * 120;
  const card = scene.add.container(W / 2, H / 2).setDepth(901);
  const bg = scene.add.graphics();
  bg.fillStyle(C.plumMid, 0.97).fillRoundedRect(-300, -cardH / 2, 600, cardH, 40);
  bg.lineStyle(4, C.blush, 0.6).strokeRoundedRect(-300, -cardH / 2, 600, cardH, 40);
  card.add(bg);

  let y = -cardH / 2 + 90;
  card.add(addTitle(scene, 0, y, opts.title, opts.title.length > 14 ? 46 : 56));
  y += 90;
  if (opts.message) {
    card.add(addText(scene, 0, y + 10, opts.message, { fontSize: "30px", wordWrap: { width: 520 }, lineSpacing: 6 }));
    y += 100;
  }
  if (opts.stars) {
    for (let i = 0; i < 3; i++) {
      const got = i < opts.stars;
      const s = scene.add.image((i - 1) * 110, y + 20, "star").setScale(got ? 0.95 : 0.7).setAlpha(got ? 1 : 0.25);
      if (!got) s.setTint(0x7a6a88);
      card.add(s);
      if (got) {
        s.setScale(0);
        scene.tweens.add({
          targets: s,
          scale: 0.95,
          angle: { from: -40, to: 0 },
          delay: 350 + i * 260,
          duration: 420,
          ease: "Back.easeOut",
          onStart: () => AudioManager.sfx("sparkle", 1 + i * 0.15),
        });
      }
    }
    y += 130;
  }
  y += 20;
  opts.buttons.forEach((b, i) => {
    card.add(
      addButton(scene, 0, y + i * 120, b.label, b.onClick, {
        width: 460,
        height: 96,
        fill: b.fill ?? (i === 0 ? C.rose : C.plumLight),
        textColor: b.textColor ?? (i === 0 ? CSS.white : CSS.blush),
        fontSize: i === 0 ? 36 : 30,
      }),
    );
  });

  card.setScale(0.6).setAlpha(0);
  scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 380, ease: "Back.easeOut" });
  return card;
}
