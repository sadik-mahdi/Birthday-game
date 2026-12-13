import Phaser from "phaser";
import { audioFiles, type MusicTheme, type SfxName } from "../config/audio";
import { personal } from "../config/personal";
import { gameState, setMuted } from "./GameState";
import { SceneKeys } from "../scenes/keys";

/**
 * One place for all sound.
 *  - Music crossfades between scenes; same theme = keeps playing.
 *  - Real files (config/audio.ts, personal.song) are loaded in the
 *    background after the first tap; until then (or if missing) a
 *    built-in music box and synth SFX play instead.
 *  - Mute is saved. Music can be ducked (e.g. under the letter).
 */

const MUSIC_VOLUME = 0.45;
const DUCK_FACTOR = 0.25;

// ───────────────────────── built-in music box ─────────────────────────

interface Theme {
  bpm: number;
  chords: number[][]; // MIDI notes, one chord per bar
  pattern: number[]; // chord-tone index per eighth note (-1 = rest)
}

const THEMES: Record<MusicTheme, Theme> = {
  title: { bpm: 80, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], pattern: [0, 2, 1, 3, 2, 1, 3, -1] },
  map: { bpm: 92, chords: [[65, 69, 72, 76], [67, 71, 74, 79], [64, 67, 71, 76], [62, 65, 69, 72]], pattern: [0, 1, 2, 3, 2, 1, 2, -1] },
  level: { bpm: 112, chords: [[60, 64, 67, 72], [65, 69, 72, 77], [57, 60, 64, 69], [67, 71, 74, 79]], pattern: [0, 2, 3, 2, 1, 2, 3, 2] },
  finale: { bpm: 70, chords: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], pattern: [0, 1, 2, 3, -1, 2, 1, -1] },
};

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Track {
  readonly id: string;
  fadeTo(volume: number, ms: number): void;
  stop(fadeMs: number): void;
}

class MusicBoxTrack implements Track {
  private gain: GainNode;
  private timer = 0;
  private step = 0;
  private nextTime = 0;

  constructor(private ctx: AudioContext, out: AudioNode, readonly id: string, private theme: Theme) {
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(out);
    this.nextTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 50);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (ctx.state !== "running") {
      this.nextTime = ctx.currentTime + 0.1;
      return;
    }
    const eighth = 60 / this.theme.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.25) {
      const bar = Math.floor(this.step / 8) % this.theme.chords.length;
      const chord = this.theme.chords[bar];
      const idx = this.theme.pattern[this.step % 8];
      if (idx >= 0) this.note(midiHz(chord[idx] + 12), this.nextTime, 0.16, 1.6);
      if (this.step % 8 === 0) this.note(midiHz(chord[0] - 12), this.nextTime, 0.12, eighth * 8);
      this.nextTime += eighth;
      this.step++;
    }
  }

  private note(freq: number, t: number, vol: number, decay: number): void {
    const ctx = this.ctx;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    env.connect(this.gain);
    const o1 = ctx.createOscillator();
    o1.type = "triangle";
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    o1.connect(env);
    o2.connect(g2).connect(env);
    o1.start(t);
    o2.start(t);
    o1.stop(t + decay + 0.05);
    o2.stop(t + decay + 0.05);
  }

  fadeTo(volume: number, ms: number): void {
    const g = this.gain.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(volume, now + ms / 1000);
  }

  stop(fadeMs: number): void {
    this.fadeTo(0, fadeMs);
    window.setTimeout(() => {
      window.clearInterval(this.timer);
      this.gain.disconnect();
    }, fadeMs + 1800);
  }
}

class FileTrack implements Track {
  private sound: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
  private fadeTimer = 0;

  constructor(private game: Phaser.Game, readonly id: string, key: string) {
    this.sound = game.sound.add(key, { loop: true, volume: 0 }) as Phaser.Sound.WebAudioSound;
    this.sound.play();
  }

  fadeTo(volume: number, ms: number): void {
    window.clearInterval(this.fadeTimer);
    const from = this.sound.volume;
    const start = performance.now();
    this.fadeTimer = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / Math.max(1, ms));
      this.sound.setVolume(from + (volume - from) * k);
      if (k >= 1) window.clearInterval(this.fadeTimer);
    }, 30);
  }

  stop(fadeMs: number): void {
    this.fadeTo(0, fadeMs);
    window.setTimeout(() => {
      window.clearInterval(this.fadeTimer);
      this.sound.stop();
      this.sound.destroy();
    }, fadeMs + 50);
    void this.game;
  }
}

// ───────────────────────────── manager ─────────────────────────────

class AudioManagerImpl {
  private game: Phaser.Game | null = null;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private current: Track | null = null;
  private currentTheme: MusicTheme | null = null;
  private ducked = false;
  private unlocked = false;
  private loadedFiles = new Set<string>();
  private listeners = new Set<(muted: boolean) => void>();

  init(game: Phaser.Game): void {
    if (this.game) return;
    this.game = game;
    const gesture = () => this.unlock();
    for (const ev of ["pointerdown", "pointerup", "touchend", "keydown"]) {
      window.addEventListener(ev, gesture, { passive: true });
    }
    game.sound.mute = gameState.muted;
    game.sound.pauseOnBlur = true;
    if (game.sound instanceof Phaser.Sound.WebAudioSoundManager) {
      this.ctx = game.sound.context;
      this.master = this.ctx.createGain();
      this.master.gain.value = gameState.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.7;
      this.sfxBus.connect(this.master);
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
  }

  get muted(): boolean {
    return gameState.muted;
  }

  /**
   * Resume audio after a user gesture (browsers block autoplay). Called
   * automatically on the first tap/key anywhere; safe to call repeatedly.
   */
  unlock(): void {
    if (!this.game) return;
    if (this.ctx && this.ctx.state !== "running") void this.ctx.resume().catch(() => undefined);
    if (this.unlocked) return;
    const loader = this.game.scene.getScene(SceneKeys.UI);
    if (!loader || !loader.sys.isActive()) return; // try again on the next gesture
    this.unlocked = true;
    void this.loadOptionalFiles(loader);
  }

  setMuted(muted: boolean): void {
    setMuted(muted);
    if (this.game) this.game.sound.mute = muted;
    if (this.master && this.ctx) {
      const g = this.master.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
    this.listeners.forEach((fn) => fn(muted));
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  onMuteChange(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  // ── music ──

  private musicKey(theme: MusicTheme): string | null {
    const key = `music-${theme}`;
    return this.loadedFiles.has(key) ? key : null;
  }

  private targetVolume(): number {
    return MUSIC_VOLUME * (this.ducked ? DUCK_FACTOR : 1);
  }

  /** Crossfade to a theme. Same theme already playing = no-op. */
  playMusic(theme: MusicTheme, fadeMs = 1200): void {
    const fileKey = this.musicKey(theme);
    const id = fileKey ?? `box-${theme}`;
    this.currentTheme = theme;
    if (this.current?.id === id) return;

    let next: Track | null = null;
    if (fileKey && this.game) next = new FileTrack(this.game, id, fileKey);
    else if (this.ctx && this.musicBus) next = new MusicBoxTrack(this.ctx, this.musicBus, id, THEMES[theme]);
    this.current?.stop(fadeMs);
    this.current = next;
    next?.fadeTo(this.targetVolume(), fadeMs);
  }

  stopMusic(fadeMs = 1000): void {
    this.current?.stop(fadeMs);
    this.current = null;
    this.currentTheme = null;
  }

  /** Lower the music (e.g. while the letter types out). */
  duck(on: boolean, ms = 600): void {
    this.ducked = on;
    this.current?.fadeTo(this.targetVolume(), ms);
  }

  // ── sfx ──

  /** Play a sound effect. `pitch` 1 = normal, 2 = an octave up. */
  sfx(name: SfxName, pitch = 1, volume = 1): void {
    if (this.muted) return;
    const key = `sfx-${name}`;
    if (this.loadedFiles.has(key)) {
      this.game?.sound.play(key, { rate: pitch, volume });
      return;
    }
    this.synth(name, pitch, volume);
  }

  private synth(name: SfxName, pitch: number, volume: number): void {
    const ctx = this.ctx;
    const out = this.sfxBus;
    if (!ctx || !out || ctx.state !== "running") return;
    const t = ctx.currentTime;

    const env = (peak: number, attack: number, decay: number, start = t) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * volume), start + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
      g.connect(out);
      return g;
    };
    const tone = (type: OscillatorType, f0: number, f1: number, dur: number, dest: AudioNode, start = t) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0 * pitch, start);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * pitch, start + dur);
      o.connect(dest);
      o.start(start);
      o.stop(start + dur + 0.05);
    };
    const noise = (dur: number, filter: BiquadFilterType, f0: number, f1: number, dest: AudioNode, start = t) => {
      if (!this.noise) return;
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      const bq = ctx.createBiquadFilter();
      bq.type = filter;
      bq.frequency.setValueAtTime(f0, start);
      bq.frequency.exponentialRampToValueAtTime(f1, start + dur);
      bq.Q.value = 1.2;
      s.connect(bq).connect(dest);
      s.start(start, Math.random() * 0.5);
      s.stop(start + dur);
    };

    switch (name) {
      case "pop":
        tone("sine", 520, 1100, 0.09, env(0.35, 0.005, 0.12));
        break;
      case "click":
        tone("sine", 900, 700, 0.04, env(0.18, 0.002, 0.05));
        break;
      case "ding":
        tone("sine", 1318.5, 1318.5, 0.7, env(0.25, 0.004, 0.7));
        tone("sine", 1975.5, 1975.5, 0.5, env(0.12, 0.004, 0.5, t + 0.06), t + 0.06);
        break;
      case "chime":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const s = t + i * 0.09;
          tone("triangle", f, f, 0.8, env(0.22, 0.005, 0.8, s), s);
        });
        break;
      case "sparkle":
        [1568, 2093, 2637, 3136].forEach((f, i) => {
          const s = t + i * 0.045;
          tone("sine", f, f, 0.3, env(0.12, 0.003, 0.3, s), s);
        });
        break;
      case "whoosh":
        noise(0.4, "bandpass", 300, 2400, env(0.35, 0.12, 0.3));
        break;
      case "fwip":
        noise(0.16, "highpass", 2500, 900, env(0.3, 0.01, 0.15));
        tone("sine", 700, 250, 0.15, env(0.12, 0.005, 0.15));
        break;
      case "firework":
        tone("sine", 300, 1200, 0.35, env(0.05, 0.05, 0.3));
        noise(0.9, "lowpass", 3000, 200, env(0.45, 0.005, 0.9, t + 0.35), t + 0.35);
        break;
      case "bonk":
        tone("sine", 330, 160, 0.22, env(0.3, 0.005, 0.25));
        break;
    }
  }

  // ── background loading of optional files ──

  private async exists(url: string): Promise<boolean> {
    try {
      const res = await fetch(url, { method: "HEAD" });
      const type = res.headers.get("content-type") ?? "";
      return res.ok && !type.includes("text/html");
    } catch {
      return false;
    }
  }

  private async loadOptionalFiles(scene: Phaser.Scene): Promise<void> {
    const wanted: [string, string][] = [];
    const music = { ...audioFiles.music };
    if (personal.song) music.finale = personal.song;
    for (const [theme, path] of Object.entries(music)) if (path) wanted.push([`music-${theme}`, path]);
    for (const [name, path] of Object.entries(audioFiles.sfx)) if (path) wanted.push([`sfx-${name}`, path]);
    if (wanted.length === 0) return;

    const base = "assets/";
    const present = await Promise.all(wanted.map(async ([k, p]) => ((await this.exists(base + p)) ? ([k, base + p] as const) : null)));
    const toLoad = present.filter((x): x is readonly [string, string] => x !== null);
    if (toLoad.length === 0 || !scene.sys.isActive()) return;

    for (const [key, url] of toLoad) scene.load.audio(key, url);
    scene.load.on(Phaser.Loader.Events.FILE_COMPLETE, (key: string) => {
      this.loadedFiles.add(key);
      // Switch the playing theme to its real file as soon as it arrives.
      if (this.currentTheme && key === `music-${this.currentTheme}`) {
        const theme = this.currentTheme;
        this.currentTheme = null;
        this.playMusic(theme, 1500);
      }
    });
    scene.load.start();
  }
}

export const AudioManager = new AudioManagerImpl();
