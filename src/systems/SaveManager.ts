/**
 * Persists progress to localStorage. Every access is wrapped in try/catch:
 * private windows, blocked storage or a full quota just mean "no save",
 * never a crash.
 */
const KEY = "birthday-quest-save-v1";

export interface SaveData {
  unlocked: number;
  stars: number[];
  fails: number[];
  muted: boolean;
}

const DEFAULTS: SaveData = { unlocked: 1, stars: [0, 0, 0, 0], fails: [0, 0, 0, 0], muted: false };

function clampArr(a: unknown, len: number, min: number, max: number): number[] {
  const out = new Array(len).fill(0);
  if (Array.isArray(a)) {
    for (let i = 0; i < len; i++) {
      const v = Number(a[i]);
      out[i] = Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : 0;
    }
  }
  return out;
}

export const SaveManager = {
  load(): SaveData {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULTS);
      const d = JSON.parse(raw) as Partial<SaveData>;
      return {
        unlocked: Math.min(5, Math.max(1, Math.floor(Number(d.unlocked) || 1))),
        stars: clampArr(d.stars, 4, 0, 3),
        fails: clampArr(d.fails, 4, 0, 99),
        muted: d.muted === true,
      };
    } catch {
      return structuredClone(DEFAULTS);
    }
  },

  save(data: SaveData): void {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable: progress just won't persist */
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
