import type { Board, Cell, Level, MoveResult, Sign } from './types';

const neighborCache = new Map<number, number[][]>();

export function getNeighbors(size: number): number[][] {
  const cached = neighborCache.get(size);
  if (cached) return cached;

  const neighbors: number[][] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const list: number[] = [];
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
            list.push(ny * size + nx);
          }
        }
      }
      neighbors.push(list);
    }
  }
  neighborCache.set(size, neighbors);
  return neighbors;
}

export function parseLevel(level: Level): Board {
  const board: Board = [];
  if (level.rows.length !== level.size) {
    throw new Error(`Level ${level.id}: row count does not match size`);
  }

  for (const row of level.rows) {
    const tokens = row.trim().split(/\s+/);
    if (tokens.length !== level.size) {
      throw new Error(`Level ${level.id}: malformed row "${row}"`);
    }
    for (const token of tokens) {
      if (token === '.') {
        board.push(null);
        continue;
      }
      const sign: Sign = token.startsWith('+') ? 1 : -1;
      const lit = token.endsWith('*');
      if (!lit && token !== '+' && token !== '-') {
        throw new Error(`Level ${level.id}: unknown token "${token}"`);
      }
      board.push({ sign, lit });
    }
  }

  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((cell) => (cell ? { ...cell } : null));
}

export function boardStats(board: Board) {
  let remaining = 0;
  let litCount = 0;
  for (const cell of board) {
    if (!cell) continue;
    remaining += 1;
    if (cell.lit) litCount += 1;
  }
  return { remaining, litCount };
}

export function applyMove(board: Board, index: number, size: number): MoveResult | null {
  const target = board[index];
  if (!target || !target.lit) return null;

  const next = cloneBoard(board);
  next[index] = null;

  const affected: number[] = [];
  const changed: number[] = [];
  const desired = target.sign === 1;

  for (const neighbor of getNeighbors(size)[index]) {
    const cell = next[neighbor];
    if (!cell) continue;
    affected.push(neighbor);
    if (cell.lit !== desired) {
      cell.lit = desired;
      changed.push(neighbor);
    }
  }

  const stats = boardStats(next);
  return {
    board: next,
    removed: index,
    removedSign: target.sign,
    affected,
    changed,
    remaining: stats.remaining,
    litCount: stats.litCount,
    won: stats.remaining === 0,
    dead: stats.remaining > 0 && stats.litCount === 0,
  };
}

export function boardToCells(board: Board): Array<Cell | null> {
  return cloneBoard(board);
}

export function cellName(index: number, size: number): string {
  const row = Math.floor(index / size) + 1;
  const col = (index % size) + 1;
  return `第 ${row} 行第 ${col} 列`;
}

export function parseRows(size: number, rows: string[]): Board {
  return parseLevel({
    id: 0,
    name: '',
    english: '',
    subtitle: '',
    chapter: '',
    size,
    rows,
    accent: '#000000',
  });
}
