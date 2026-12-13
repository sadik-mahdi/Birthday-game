export const SceneKeys = {
  Boot: "Boot",
  Title: "Title",
  Map: "Map",
  Level1: "Level1_HeartCatch",
  Level2: "Level2_MemoryMatch",
  Level3: "Level3_Runner",
  Level4: "Level4_Quiz",
  Finale: "Finale",
  UI: "UI",
} as const;

export type SceneKey = (typeof SceneKeys)[keyof typeof SceneKeys];

/** The four journey levels, in order. Index = level number - 1. */
export const LEVELS: SceneKey[] = [SceneKeys.Level1, SceneKeys.Level2, SceneKeys.Level3, SceneKeys.Level4];
