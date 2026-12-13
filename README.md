# Birthday Quest 💖

A small Phaser 3 + TypeScript + Vite birthday adventure. Spec: `BIRTHDAY_GAME_PLAN.md`.

**Status: complete.** Title → map → 4 levels (heart catch, memory match, runner, quiz) → finale (cake, fireworks, slideshow, letter). Progress saves in the browser, so "Continue" picks up where she left off.

## Run it

```powershell
npm install
npm run dev
```

Open the URL Vite prints (http://localhost:5173). `--host` is on, so you can also open the "Network" URL on your phone if it's on the same Wi-Fi.

### Quick testing (dev only)

| URL | What it does |
|---|---|
| `?name=Sarah` | Overrides her name (works in production too) |
| `?skip=title` / `map` / `level1` … `level4` / `finale` | Jumps straight to that scene (dev builds only) |

Combine them: `http://localhost:5173/?name=Sarah&skip=finale`

## Editing the personal content

Everything personal lives in **`src/config/personal.ts`**. Search it for `TODO`.

- Photos go in `public/assets/photos/`. Paths in `personal.ts` are relative to `public/assets/` (e.g. `"photos/01.jpg"`).
- After adding photos, run `npm run optimize-photos` to shrink each one to ≤ 300 KB (originals are backed up in `.photos-original/`).
- The finale song goes in `public/assets/audio/`. Use a track you own or a royalty-free one.

Game-feel numbers (speeds, spawn rates, star thresholds) are in `src/config/tuning.ts`.

### Music

The game ships with soft built-in synth music, so it works with no audio files. To use real tracks, drop MP3s in `public/assets/audio/` and set their paths in `src/config/audio.ts` (e.g. `title: "audio/title.mp3"`). Leave a path empty to keep the built-in tune. Level 2 (memory match) has no music on purpose, only quiet flip and match sounds.

Her song for the slideshow and letter is `song` in `personal.ts`.

## Build & deploy

```powershell
npm run build
```

This makes a static `dist/` folder. Any of these publish it:

- `npm run deploy:netlify` (asks you to log in to Netlify the first time)
- `npm run deploy:vercel`
- `npm run deploy:gh-pages` (repo must be on GitHub)

Or drag the `dist/` folder onto https://app.netlify.com/drop.

## Credits

Fonts: Pacifico and Fredoka (Google Fonts, OFL). Art: generated SVG in `src/utils/art.ts`.
Music and sound effects: synthesized in code (`src/systems/AudioManager.ts`), no third-party audio. Add credits here for any tracks you drop in.
