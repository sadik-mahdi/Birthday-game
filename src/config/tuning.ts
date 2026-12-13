/** Gameplay numbers. Tweak freely; no personal content here. */
export const tuning = {
  baseWidth: 720,
  baseHeight: 1280,

  transitions: { fadeMs: 450, wipeMs: 700 },

  level1: {
    goalPoints: 30,
    lives: 3,
    basketLerp: 0.18, // 0..1 per frame at 60fps; higher = snappier
    basketMaxTiltDeg: 12,
    spawnIntervalMs: 750,
    spawnIntervalMinMs: 420,
    fallSpeedMin: 260,
    fallSpeedMax: 420,
    chances: { heart: 0.62, star: 0.14, rainbow: 0.05, cloud: 0.19 },
    comboThreshold: 5,
    comboMultiplier: 2,
    powerUpMs: 5000,
  },

  level2: {
    pairs: 6,
    flipMs: 260,
    // Stars by number of moves (a move = flipping 2 cards).
    stars3MaxMoves: 9,
    stars2MaxMoves: 14,
  },

  level3: {
    runSpeed: 360,
    gravity: 2200,
    jumpVelocity: -900,
    doubleJumpVelocity: -780,
    obstacleKnockbackPx: 120,
    blinkMs: 900,
    /** Letters are spaced so the run lasts about this long (clamped below). */
    targetSeconds: 65,
    letterSpacingMinPx: 600,
    letterSpacingMaxPx: 1400,
    /** Chance of an obstacle between two letters. */
    obstacleChance: 0.8,
  },

  level4: {
    revealDelayMs: 1300,
    stars3MinCorrect: 0.85, // fraction of non-trick questions
    stars2MinCorrect: 0.5,
  },

  finale: {
    candles: 5,
    slideMs: 4200,
    crossfadeMs: 1100,
    typewriterCharMs: 38,
  },

  /** Show "Skip level" after this many failed attempts. */
  skipAfterFails: 2,
};
