import { LEVELS, type SceneKey } from "../scenes/keys";
import { SaveManager } from "./SaveManager";
import { tuning } from "../config/tuning";

/** Progress for this play-through, loaded from (and saved to) localStorage. */
const saved = SaveManager.load();

export const gameState = {
  /** How many stops are unlocked (1 = only level 1). 5 = finale unlocked. */
  unlocked: saved.unlocked,
  stars: saved.stars,
  /** Failed attempts per level (for the "skip level" button). */
  fails: saved.fails,
  muted: saved.muted,
  /** Set when a level was just completed, so the Map can play the walk cutscene. Not saved. */
  justCompleted: -1,
};

function persist(): void {
  SaveManager.save({
    unlocked: gameState.unlocked,
    stars: gameState.stars,
    fails: gameState.fails,
    muted: gameState.muted,
  });
}

export function levelIndex(key: SceneKey): number {
  return LEVELS.indexOf(key);
}

export function completeLevel(index: number, stars: number): void {
  gameState.stars[index] = Math.max(gameState.stars[index], Math.max(1, Math.min(3, stars)));
  gameState.unlocked = Math.max(gameState.unlocked, index + 2);
  gameState.fails[index] = 0;
  gameState.justCompleted = index;
  persist();
}

/** Record a failed attempt. Returns true when the "skip level" option should show. */
export function recordFail(index: number): boolean {
  gameState.fails[index] = (gameState.fails[index] ?? 0) + 1;
  persist();
  return gameState.fails[index] >= tuning.skipAfterFails;
}

export function canSkip(index: number): boolean {
  return (gameState.fails[index] ?? 0) >= tuning.skipAfterFails;
}

export function setMuted(muted: boolean): void {
  gameState.muted = muted;
  persist();
}

export function hasProgress(): boolean {
  return gameState.unlocked > 1 || gameState.stars.some((s) => s > 0);
}

export function resetProgress(): void {
  gameState.unlocked = 1;
  gameState.stars = [0, 0, 0, 0];
  gameState.fails = [0, 0, 0, 0];
  gameState.justCompleted = -1;
  persist(); // keeps the mute preference
}

export function totalStars(): number {
  return gameState.stars.reduce((a, b) => a + b, 0);
}
