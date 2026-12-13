/**
 * Optional audio files (paths relative to public/assets/).
 *
 * Leave a path "" to use the built-in music box / synth sound instead,
 * so the game always has sound even before you add any files.
 * A path whose file doesn't exist is skipped silently (built-in is used).
 *
 * Tip: royalty-free music from Pixabay Music or Incompetech, SFX from
 * Kenney audio packs or freesound.org (CC0). Credit them in the README.
 * The finale song is set in personal.ts (`song`).
 */
export const audioFiles = {
  music: {
    title: "", // e.g. "audio/title.mp3"
    map: "",
    level: "",
    finale: "", // personal.song is used here when it exists
  },
  sfx: {
    pop: "", // catch / collect
    ding: "", // correct answer / match
    whoosh: "", // transitions
    sparkle: "", // power-up / unlock
    fwip: "", // candle blown out
    firework: "",
    bonk: "", // gentle "oops"
    click: "", // button press
    chime: "", // level complete
  },
};

export type MusicTheme = keyof typeof audioFiles.music;
export type SfxName = keyof typeof audioFiles.sfx;
