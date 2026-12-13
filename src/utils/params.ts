import { personal } from "../config/personal";
import { SceneKeys, type SceneKey } from "../scenes/keys";

/**
 * URL overrides for quick testing:
 *   ?name=Sarah          → overrides herName (works in any build)
 *   ?skip=finale         → jump straight to a scene (DEV builds only)
 *
 * skip accepts: title, map, level1, level2, level3, level4, finale
 * (or 1-4 as shorthand for the levels).
 */
const params = new URLSearchParams(window.location.search);

export function applyUrlOverrides(): void {
  const name = params.get("name");
  if (name && name.trim()) personal.herName = name.trim().slice(0, 24);
}

const SKIP_MAP: Record<string, SceneKey> = {
  title: SceneKeys.Title,
  map: SceneKeys.Map,
  level1: SceneKeys.Level1,
  level2: SceneKeys.Level2,
  level3: SceneKeys.Level3,
  level4: SceneKeys.Level4,
  "1": SceneKeys.Level1,
  "2": SceneKeys.Level2,
  "3": SceneKeys.Level3,
  "4": SceneKeys.Level4,
  finale: SceneKeys.Finale,
};

export const SKIP_TARGETS = Object.keys(SKIP_MAP).filter((k) => !/^\d$/.test(k));

/** Scene to jump to from Boot, or null. Always null in production builds. */
export function getSkipTarget(): SceneKey | null {
  if (!import.meta.env.DEV) return null;
  const raw = params.get("skip");
  if (!raw) return null;
  const target = SKIP_MAP[raw.toLowerCase()];
  if (!target) {
    console.warn(`[skip] unknown target "${raw}". Use one of: ${SKIP_TARGETS.join(", ")}`);
    return null;
  }
  return target;
}
