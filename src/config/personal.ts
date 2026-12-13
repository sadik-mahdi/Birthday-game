/**
 * ─────────────────────────────────────────────────────────────
 *  ALL PERSONAL CONTENT LIVES HERE.
 *  Edit this file only — no game code needs to change.
 * ─────────────────────────────────────────────────────────────
 *
 * Photo and audio paths are relative to `public/assets/`.
 *   e.g. "photos/01.jpg" → public/assets/photos/01.jpg
 * Until you add real photos the game draws cute placeholders,
 * so it is fully playable right away.
 *
 * Every value that still says NAME / ___ / "Option A" is a placeholder.
 * Search this file for "TODO" before the big day.
 */

export interface MemoryCard {
  photo: string;
  caption: string;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  /** Index into `options` of the right answer (0-based). */
  answer: number;
  /** Cheeky line shown when she picks a wrong answer. */
  wrongLine: string;
  /** If true, every option counts as correct (the "Who loves you most?" trick). */
  allCorrect?: boolean;
}

export interface SlidePhoto {
  photo: string;
  caption: string;
}

export const personal = {
  herName: "SAIMA",
  nickname: "Tanni", // TODO
  myName: "Sadik", // TODO
  birthdayAge: 24, // optional; 0 = don't show

  introLines: [
    "Today is a very special day…",
    "So I made you a little adventure 💖",
  ],

  // Shown as a "memory unlocked" toast when each level unlocks (4 entries).
  mapMemories: [
    "The day we met…", // TODO
    "Our first trip together…", // TODO
    "All the silly moments…", // TODO
    "And everything still to come…", // TODO
  ],

  // Level 2 — exactly 6 entries (6 pairs).
  memoryCards: [
    { photo: "photos/1.jpeg", caption: "Our first date outside" }, // TODO
    { photo: "photos/2.jpeg", caption: "That time you were looking awesome in this dress" }, // TODO
    { photo: "photos/3.jpeg", caption: "Our trip to nodir par" }, // TODO
    { photo: "photos/4.jpeg", caption: "I felt peace" }, // TODO
    { photo: "photos/5.jpeg", caption: "The afternoon we had really fun together" }, // TODO
    { photo: "photos/6.jpeg", caption: "Your prettiest version" }, // TODO
  ] as MemoryCard[],

  // Level 4 — 5 to 8 questions. `answer` is 0-based.
  quiz: [
    { q: "Where did we first meet?", options: ["Classroom", "Outside Campus", "In front of AB4", "just inside of Main Gate"], answer: 2, wrongLine: "Hmm, are you sure? 😏" }, // TODO
    { q: "What was our first meal together?", options: ["Kacchi", "Khichuri", "Rice with Prawn", "Chowmin"], answer: 2, wrongLine: "I'm a little hurt 🥲" }, // TODO
    { q: "What's my most annoying habit? 😅", options: ["Jhogra", "Khochano", "Just love u", "Koshto diye feli"], answer: 2, wrongLine: "Akta mair dibo pasar upore gulugulu 😳" }, // TODO
    { q: "What i love about you most?", options: ["Your smile", "Your eyes", "Your hair", "Your vuri"], answer: 0, wrongLine: "Babe you're so hot..! think again 🎶" }, // TODO
    { q: "Who loves you most?", options: ["Sadik", "Mahdi", "Me", "Your love"], answer: 0, wrongLine: "I love you Saima", allCorrect: true }, // TODO: put your name
  ] as QuizQuestion[],

  // Finale slideshow — 8 to 15 photos. Caption can be "".
  slideshow: [
    { photo: "photos/12.jpeg", caption: "" },
    { photo: "photos/13.jpeg", caption: "" },
    { photo: "photos/14.jpeg", caption: "" },
    { photo: "photos/15.jpeg", caption: "" },
    { photo: "photos/16.jpeg", caption: "" },
    { photo: "photos/17.jpeg", caption: "" },
  ] as SlidePhoto[],

  // The most important part ❤️  (\n = new line)
  // "handwriting" (Caveat font) or "rounded" (the game's normal font).
  letterStyle: "handwriting" as "handwriting" | "rounded",

  letter: `Dear Saima,\n\nHappy 24th birthday, my Tanni! 💖\n\nFrom that first meeting in front of AB4 to our trip to nodir par, every moment with you has become my favourite memory.\n\nYour smile is still the best thing I've ever seen, and I'm so lucky I get to see it every day.\n\nThank you for being you. I can't wait for all the adventures still to come.\n\nForever yours,\nSadik`,

  // Must be a file you own/bought or a royalty-free track. "" = no song.
  song: "audio/our-song.mp3",

  // Optional; "" hides the clue on the final screen.
  realGiftClue: "",

  colors: { primary: "#ff5d8f", accent: "#ffd166", night: "#1a0b24" },

  // Runner avatar (Level 3).
  avatar: { hairColor: "#5a3825", outfitColor: "#ff5d8f", skinColor: "#ffd9c2" },
};

export type Personal = typeof personal;
