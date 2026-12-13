# Birthday Adventure Game: Build Plan

> **For Claude Code:** This is the full spec for a small, polished browser game made as a birthday gift. Read the whole file before you write any code. Build it in the milestone order in section 10. Stop after each milestone so I can play-test it. Keep everything personal in `src/config/` so I can edit it without touching game code.

---

## 1. The idea

**"Level Up: [Her Name]'s Birthday Quest"** is a short, cute adventure (about 8 to 12 minutes) that walks her through *our story*. Each level is a different mini-game themed on a memory we share. She collects hearts and letters along the way, and the finale is a birthday celebration with a cake, fireworks, our photos and a personal letter.

**Feel:** cozy, dreamy and playful. Think *Stardew Valley meets a birthday card*. Every motion is smooth (60 fps), nothing is frustrating, and there's no harsh "Game Over". Failing just means "try again 💕".

**Must work on:** her phone (mostly portrait, touch) and a laptop (mouse and keyboard). It runs from one shareable link.

---

## 2. Tech stack

| Part | Choice | Why |
|---|---|---|
| Engine | **Phaser 3** (latest 3.x) | Mature 2D engine with smooth tweens, physics, scenes, audio and touch input |
| Language | **TypeScript** | Fewer bugs |
| Bundler | **Vite** | Fast dev server, simple static build |
| Fonts | Google Fonts: *Pacifico* (titles) + *Fredoka* (UI) | Soft and friendly |
| Deploy | **Netlify / Vercel / GitHub Pages** (static `dist/`) | Free, one link to share |
| Save | `localStorage` (wrapped in try/catch) | Remembers progress if she closes the tab |

No backend. Everything is static.

---

## 3. Project structure

```
birthday-quest/
├─ index.html
├─ vite.config.ts
├─ public/
│  └─ assets/
│     ├─ photos/        ← our photos (I'll add these)
│     ├─ sprites/       ← character, hearts, items (spritesheets/atlases)
│     ├─ backgrounds/   ← parallax layers per level
│     ├─ audio/         ← music + sfx (mp3 + ogg)
│     └─ ui/
├─ src/
│  ├─ main.ts                 ← Phaser game config
│  ├─ config/
│  │  ├─ personal.ts          ← ALL personal content lives here (see §6)
│  │  └─ tuning.ts            ← speeds, spawn rates, difficulty numbers
│  ├─ scenes/
│  │  ├─ BootScene.ts         ← load the progress bar
│  │  ├─ TitleScene.ts
│  │  ├─ MapScene.ts          ← level-select "our journey" map
│  │  ├─ Level1_HeartCatch.ts
│  │  ├─ Level2_MemoryMatch.ts
│  │  ├─ Level3_Runner.ts
│  │  ├─ Level4_Quiz.ts
│  │  ├─ FinaleScene.ts
│  │  └─ UIScene.ts           ← HUD overlay running on top
│  ├─ objects/                ← Player, Heart, Basket, Card, etc.
│  ├─ systems/
│  │  ├─ AudioManager.ts
│  │  ├─ SaveManager.ts
│  │  ├─ Transitions.ts       ← fades, iris wipes, heart-wipe
│  │  └─ Particles.ts         ← confetti, sparkles, fireworks presets
│  └─ utils/
└─ README.md                  ← how to edit personal.ts + deploy
```

---

## 4. Game flow

```
Boot (loading hearts fill up)
  → Title ("Press anywhere to start", her name in big letters, floating hearts)
  → Short intro text ("Today is a very special day… let's go on a little adventure 💖")
  → Journey Map (4 glowing stops on a winding path; locked → unlocked as she progresses)
       → Level 1: Catch the Hearts
       → Level 2: Memory Match (our photos)
       → Level 3: Birthday Runner (collect the letters H-A-P-P-Y B-I-R-T-H-D-A-Y)
       → Level 4: "How well do you know us?" quiz
  → Finale: Cake → blow candles → fireworks → photo slideshow → letter → final "gift" screen
```

- After each level, the map plays a small cutscene: a little heart character walks along the path to the next stop, with a "memory unlocked" toast that shows one line from `personal.ts`.
- **Stars:** each level awards 1 to 3 stars, but she can always move on no matter what she scores. Stars only add extra sparkle at the finale.

---

## 5. Levels in detail

### Level 1: Catch the Hearts (a polished take on the simple version)
- **Controls:** drag or touch anywhere to move the basket, or use the arrow keys / A-D. The basket follows with **smooth lerp** (not snapping) and a slight tilt in the direction it moves.
- **Falling items:**
  - Pink heart = +1
  - Gold star = +3
  - Rainbow heart (rare) = **power-up**: *Magnet* (5 s, pulls hearts in) or *Slow-mo* (5 s, everything falls at half speed)
  - Grumpy rain cloud = lose 1 of 3 lives, with a gentle screen shake and a "pout" face
- **Combo:** catch 5 in a row without missing to get x2 points, shown as a growing "Combo!" label.
- **Goal:** fill the heart jar (30 points). The jar visibly fills with a liquid-pink tween.
- **Juice:** squash-and-stretch on the basket when catching, particle burst, rising pitch on combo sounds, parallax night sky with twinkling stars and a moon.
- **Fail state:** "The clouds got grumpy 🌧 Try again?" Retry is instant.

### Level 2: Memory Match ("Our Moments")
- A 4×3 grid (6 pairs) of cards, each with **one of our photos** on the front and a heart pattern on the back.
- 3D-ish flip using a scaleX tween. A match makes both cards glow, pop and show a **caption** from `personal.ts` ("Our first date at ___").
- No timer pressure. Stars are based on the number of moves.
- On phones, a 3×4 grid sized to the screen.

### Level 3: Birthday Runner
- A side-scrolling auto-runner. Her character (a cute customizable avatar, see §7) runs on its own. **Tap / Space / ↑ = jump**, and a double jump is allowed.
- Collect floating letters to spell **HAPPY BIRTHDAY [NAME]**. The letters fill a banner at the top of the screen.
- Gentle obstacles (puddles, little cacti in party hats). Hitting one = brief blink and a step back, **no death**.
- 3-layer parallax background: city at sunset → park → fairy-lights street.
- About 60 to 90 seconds long. It ends when all the letters are collected, and her character jumps through a heart-shaped finish arch.

### Level 4: "How Well Do You Know Us?" Quiz
- 5 to 8 multiple-choice questions taken from `personal.ts` (for example "Where did we first meet?" or "What's my most annoying habit? 😅").
- Answers are big rounded buttons. A right answer bursts confetti and plays a ding. A wrong one wiggles the button, shows a cheeky line, then reveals the correct answer.
- One optional "trick" question where **every answer is correct** ("Who loves you most?" → all options say my name).

### Finale: The Celebration
1. **Cake scene:** a big illustrated cake with animated candle flames, one per… let's say 5 decorative candles.
   - "Make a wish 🌠" text, then **tap the candles** to blow them out, one by one or all with a swipe.
   - *Optional:* a "blow into the mic" mode using the Web Audio API (only if she taps "Use microphone", with a fallback to tap if permission is denied).
2. **Fireworks + confetti** over a night skyline. Our birthday song or her favourite song starts (music file from `personal.ts`).
3. **Photo slideshow:** 8 to 15 of our photos with slow Ken Burns zoom/pan and crossfades, each with an optional caption.
4. **The letter:** an envelope opens and a paper unfolds, then my message types out with a **typewriter effect** (tap to skip ahead). Handwriting-style font option.
5. **Final screen:** "Happy Birthday, [Name] 💖", stars earned, a "Play again" button and an optional **"Your real gift is…" clue** (for example "Check under your pillow" or a hidden reveal she taps to open).

---

## 6. Personal content: `src/config/personal.ts`

All the custom content lives here and nowhere else. Generate this file with clear placeholder values and comments, and **never** hard-code personal text in scenes.

```ts
export const personal = {
  herName: "NAME",
  nickname: "NICKNAME",
  myName: "MY NAME",
  birthdayAge: 0,                 // optional; 0 = don't show
  introLines: [
    "Today is a very special day…",
    "So I made you a little adventure 💖",
  ],
  mapMemories: [                  // shown when each level unlocks
    "The day we met…",
    "Our first trip together…",
    "All the silly moments…",
    "And everything still to come…",
  ],
  memoryCards: [                  // Level 2 (6 entries)
    { photo: "photos/01.jpg", caption: "Our first date at ___" },
    // …
  ],
  quiz: [                         // Level 4
    { q: "Where did we first meet?", options: ["A","B","C","D"], answer: 1, wrongLine: "Hmm, are you sure? 😏" },
    // …
  ],
  slideshow: [ { photo: "photos/10.jpg", caption: "" } /* … */ ],
  letter: `My love,\n\nWrite the real letter here…\n\nForever yours,\nME`,
  song: "audio/our-song.mp3",     // must be a file I own/bought or a royalty-free track
  realGiftClue: "",               // optional; empty = hide
  colors: { primary: "#ff5d8f", accent: "#ffd166", night: "#1a0b24" },
};
```

Also support **URL overrides** so I can test quickly: `?name=Sarah&skip=finale` (`skip` jumps to any scene, **dev builds only**).

---

## 7. Art & audio direction

**Visual style:** soft pastel and night-sky palette (deep plum `#1a0b24`, rose `#ff5d8f`, blush `#ffb3c9`, candle gold `#ffd166`, sky blue `#7bdff2`). Rounded shapes, soft glows, and no harsh black outlines.

**Assets (free, commercial-safe):**
- Sprites/UI: **Kenney.nl** packs (CC0) or simple shapes drawn in code / SVG converted to textures. Claude Code can generate SVG sprites for hearts, stars, clouds, the cake and candles.
- Character: a simple chibi avatar made of layered shapes (hair color and outfit color set in `personal.ts`), *or* a CC0 character spritesheet.
- Music: royalty-free tracks from **Pixabay Music** or **Incompetech** (credit them in the README), plus my chosen finale song.
- SFX: **Kenney audio packs** / **freesound.org** (CC0): pop, ding, whoosh, sparkle, candle "fwip", firework.

**Audio rules:** browsers block autoplay, so start audio on the first tap of the Title screen. Include a mute toggle on every screen, crossfade music between scenes, and duck the music under the letter.

---

## 8. Quality bar ("smooth" means this)

- **60 fps** on a mid-range phone. Use texture atlases, object pooling for falling items and particles, and no per-frame allocations in hot loops.
- **Responsive:** use `Phaser.Scale.FIT` with a base resolution of 720×1280 (portrait). On landscape desktop, center the game with a decorative background around it.
- Handle `devicePixelRatio` so everything stays crisp.
- **Transitions everywhere:** heart-shaped iris wipe between scenes, fades on UI, and eased tweens (`Sine.easeInOut`, `Back.easeOut`) instead of linear ones.
- **Juice checklist:** squash/stretch, particle bursts, screen shake (subtle, and off under reduced motion), number pop-ups, button press animation, hover glow.
- **Input:** touch, mouse and keyboard all work. Buttons are at least 48 px. No double-tap zoom (`touch-action: none` on the canvas).
- **Accessibility:** respect `prefers-reduced-motion` (fewer particles, no shake), use readable font sizes, and add a "skip level" option that appears after 2 failed attempts, so she can never get stuck.
- **Save progress:** store the current level and stars in localStorage. A "Continue" button appears on the Title screen.
- **Loading:** BootScene shows a heart filling up as the assets load. Photos are compressed to ≤ 300 KB each (add a `npm run optimize-photos` script using `sharp`).

---

## 9. What I need to prepare (not Claude Code)

- [ ] Her name, nickname and my name
- [ ] 6 photos for memory cards plus 8 to 15 for the slideshow (put them in `public/assets/photos/`)
- [ ] A caption for each memory card
- [ ] 5 to 8 quiz questions with answers
- [ ] 4 short "memory unlocked" lines for the map
- [ ] The letter (the most important part ❤️)
- [ ] The finale song (an mp3 file)
- [ ] Optional: a clue to the real gift, her favorite colors, her hair color for the avatar

---

## 10. Milestones (build in this order, stop after each)

1. **Scaffold:** Vite + TS + Phaser, scene skeletons, scaling, `personal.ts` with placeholders, deploy script. *Done when it runs locally and every scene is reachable via `?skip=`.*
2. **Core systems:** AudioManager, SaveManager, Transitions, Particles, UIScene (HUD + mute).
3. **Title + Map** with unlock flow and the walking-heart cutscene.
4. **Level 1:** Heart Catch, fully juiced.
5. **Level 2:** Memory Match with photos and captions.
6. **Level 3:** Birthday Runner.
7. **Level 4:** Quiz.
8. **Finale:** cake → candles → fireworks → slideshow → letter → final screen.
9. **Polish pass:** performance on a phone (test in Chrome DevTools mobile emulation with 4× CPU throttle), reduced motion, save/continue, edge cases.
10. **Deploy:** `npm run build`, deploy to Netlify/Vercel, and write the README with "how to edit personal.ts" and "how to redeploy".

---

## 11. Acceptance checklist (final test before the birthday)

- [ ] Plays start to finish on an iPhone (Safari) **and** an Android phone (Chrome) without stutter
- [ ] Works on a laptop with mouse and keyboard
- [ ] Music starts after the first tap; mute works everywhere
- [ ] No level can soft-lock or make her stuck (skip appears after 2 fails)
- [ ] Closing and reopening the tab continues from the saved level
- [ ] All personal text and photos come from `personal.ts`; no placeholder text is left anywhere
- [ ] Total load is under about 15 MB; first screen appears in under 3 s on 4G
- [ ] The letter reads correctly, with no typos 😅
- [ ] Shareable link works in a private/incognito window

---

## 12. Kickoff prompt to paste into Claude Code

> Read `BIRTHDAY_GAME_PLAN.md` in this folder. It's the full spec for a birthday game for my girlfriend. Build it with Phaser 3 + TypeScript + Vite exactly as described. Start with Milestone 1 only, then stop, tell me how to run it, and wait for me to test it before moving on. Put all personal content in `src/config/personal.ts` with placeholders. Generate simple SVG art in code where no asset is provided so the game is fully playable before I add my photos.
