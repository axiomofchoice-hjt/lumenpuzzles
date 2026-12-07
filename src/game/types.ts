export type Sign = 1 | -1;

export interface Cell {
  sign: Sign;
  lit: boolean;
}

export type Board = Array<Cell | null>;

export interface LevelChapter {
  id: string;
  label: string;
  english: string;
  note: string;
}

export interface Level {
  id: number;
  name: string;
  english: string;
  subtitle: string;
  chapter: string;
  size: number;
  rows: string[];
  accent: string;
}

export interface MoveResult {
  board: Board;
  removed: number;
  removedSign: Sign;
  affected: number[];
  changed: number[];
  remaining: number;
  litCount: number;
  won: boolean;
  dead: boolean;
}

export interface Progress {
  stars: Record<number, number>;
  unlocked: number;
  soundOn: boolean;
  tutorialSeen: boolean;
}
