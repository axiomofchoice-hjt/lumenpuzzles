import type { Progress } from './types';
import { LEVELS } from './levels';

const STORAGE_KEY = 'lumen.progress.v1';

export const DEFAULT_PROGRESS: Progress = {
  stars: {},
  unlocked: 1,
  soundOn: true,
  tutorialSeen: false,
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, stars: {} };
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const stars: Record<number, number> = {};
    for (const [id, value] of Object.entries(parsed.stars ?? {})) {
      const levelId = Number(id);
      const count = Number(value);
      if (
        Number.isInteger(levelId) &&
        levelId >= 1 &&
        levelId <= LEVELS.length &&
        Number.isFinite(count) &&
        count > 0
      ) {
        stars[levelId] = Math.min(3, Math.floor(count));
      }
    }
    const highestStarred = Object.keys(stars).reduce(
      (highest, id) => Math.max(highest, Number(id)),
      0,
    );
    const unlocked = Math.min(
      LEVELS.length,
      Math.max(1, highestStarred + 1, Math.floor(Number(parsed.unlocked ?? 1)) || 1),
    );
    return {
      stars,
      unlocked,
      soundOn: parsed.soundOn !== false,
      tutorialSeen: Boolean(parsed.tutorialSeen),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage may be unavailable in private mode; the game still works.
  }
}

export function totalStars(stars: Record<number, number>): number {
  return Object.values(stars).reduce((sum, value) => sum + value, 0);
}

export function completedLevels(stars: Record<number, number>): number {
  return Object.values(stars).filter((value) => value > 0).length;
}
