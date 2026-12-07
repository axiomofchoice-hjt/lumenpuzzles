import type { Board } from './types';
import { applyMove, getNeighbors } from './engine';

export interface SolveOutcome {
  moves: number[] | null;
  nodes: number;
  timedOut: boolean;
}

interface SolverContext {
  plusComponents: number[];
  plusNeighborMasks: number[];
  neighborMasks: number[];
  failed: Set<number>;
  nodes: number;
  deadline: number;
  nodeBudget: number;
  timedOut: boolean;
  path: number[];
  result: number[] | null;
  plusMask: number;
}

const KEY_STRIDE = 33_554_432; // 2^25
const STATE_BITS = 25;

function popcount(value: number): number {
  let v = value - ((value >> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >> 2) & 0x33333333);
  return (((v + (v >> 4)) & 0x0f0f0f0f) * 0x01010101) >> 24;
}

function buildPlusComponents(size: number, plusMask: number): number[] {
  const seen = new Set<number>();
  const components: number[] = [];
  const neighbors = getNeighbors(size);

  for (let i = 0; i < size * size; i += 1) {
    if (!(plusMask & (1 << i)) || seen.has(i)) continue;
    let mask = 0;
    const stack = [i];
    seen.add(i);
    while (stack.length) {
      const current = stack.pop()!;
      mask |= 1 << current;
      for (const neighbor of neighbors[current]) {
        if (plusMask & (1 << neighbor) && !seen.has(neighbor)) {
          seen.add(neighbor);
          stack.push(neighbor);
        }
      }
    }
    components.push(mask);
  }
  return components;
}

/**
 * A necessary condition for solvability: every still-unlit block must have a
 * plus neighbour that can still be activated. Plus blocks only get lit by
 * adjacent plus blocks, so this is a reachability check over plus components.
 */
function hasUnreachableLight(ctx: SolverContext, occ: number, lit: number): boolean {
  let reachablePlus = 0;
  for (const component of ctx.plusComponents) {
    if (component & lit) reachablePlus |= component;
  }
  if (!reachablePlus) return (occ & ~lit) !== 0;

  let unlit = occ & ~lit;
  while (unlit) {
    const bit = unlit & -unlit;
    const index = 31 - Math.clz32(bit);
    if (!(ctx.plusNeighborMasks[index] & reachablePlus)) return true;
    unlit ^= bit;
  }
  return false;
}

function dfs(ctx: SolverContext, occ: number, lit: number): boolean {
  ctx.nodes += 1;
  if (ctx.nodes > ctx.nodeBudget) {
    ctx.timedOut = true;
    return false;
  }
  if ((ctx.nodes & 255) === 0 && performance.now() > ctx.deadline) {
    ctx.timedOut = true;
    return false;
  }

  if (occ === 0) return true;

  const key = occ * KEY_STRIDE + lit;
  if (ctx.failed.has(key)) return false;

  if (hasUnreachableLight(ctx, occ, lit)) {
    ctx.failed.add(key);
    return false;
  }

  const candidates: Array<{ index: number; nextOcc: number; nextLit: number; score: number }> = [];
  let available = occ & lit;
  while (available) {
    const bit = available & -available;
    const index = 31 - Math.clz32(bit);
    available ^= bit;

    const isPlus = Boolean(ctx.plusMask & bit);
    const nextOcc = occ & ~bit;
    const neighbors = ctx.neighborMasks[index] & nextOcc;
    let nextLit = lit;
    if (isPlus) nextLit |= neighbors;
    else nextLit &= ~neighbors;

    const score =
      (isPlus ? 1_000_000 : 0) +
      popcount(nextLit & nextOcc) * 100 +
      popcount(neighbors);
    candidates.push({ index, nextOcc, nextLit, score });
  }

  if (!candidates.length) {
    ctx.failed.add(key);
    return false;
  }

  candidates.sort((a, b) => b.score - a.score);

  for (const candidate of candidates) {
    ctx.path.push(candidate.index);
    if (dfs(ctx, candidate.nextOcc, candidate.nextLit)) {
      ctx.result = [...ctx.path];
      return true;
    }
    ctx.path.pop();
  }

  ctx.failed.add(key);
  return false;
}

export function solveBoard(
  board: Board,
  size: number,
  options: { timeBudgetMs?: number; nodeBudget?: number } = {},
): SolveOutcome {
  if (size * size > STATE_BITS) {
    throw new Error('Solver supports boards up to 5×5');
  }

  let occ = 0;
  let lit = 0;
  let plusMask = 0;
  for (let i = 0; i < board.length; i += 1) {
    const cell = board[i];
    if (!cell) continue;
    occ |= 1 << i;
    if (cell.lit) lit |= 1 << i;
    if (cell.sign === 1) plusMask |= 1 << i;
  }

  if (occ === 0) return { moves: [], nodes: 0, timedOut: false };
  if (lit === 0) return { moves: null, nodes: 0, timedOut: false };

  const plusNeighborMasks = new Array<number>(size * size).fill(0);
  const neighborMasks = new Array<number>(size * size).fill(0);
  const neighbors = getNeighbors(size);
  for (let i = 0; i < size * size; i += 1) {
    for (const neighbor of neighbors[i]) {
      neighborMasks[i] |= 1 << neighbor;
      if (board[neighbor]?.sign === 1) plusNeighborMasks[i] |= 1 << neighbor;
    }
  }

  const ctx: SolverContext = {
    plusComponents: buildPlusComponents(size, plusMask),
    plusNeighborMasks,
    neighborMasks,
    failed: new Set<number>(),
    nodes: 0,
    deadline: performance.now() + (options.timeBudgetMs ?? 220),
    nodeBudget: options.nodeBudget ?? 600_000,
    timedOut: false,
    path: [],
    result: null,
    plusMask,
  };

  const found = dfs(ctx, occ, lit);
  return {
    moves: found ? (ctx.result ?? []) : null,
    nodes: ctx.nodes,
    timedOut: ctx.timedOut,
  };
}

/**
 * Follows a known solution from the current board. If it is still valid, this
 * gives an instant hint (and lets us avoid running the expensive solver).
 */
export function nextFromKnownSolution(
  board: Board,
  size: number,
  solution: number[],
): number | null {
  let next = board;
  let first: number | null = null;
  let remaining = board.reduce((count, cell) => count + (cell ? 1 : 0), 0);

  for (const index of solution) {
    const cell = next[index];
    if (!cell) continue;
    if (!cell.lit) return null;
    if (first === null) first = index;
    const result = applyMove(next, index, size);
    if (!result) return null;
    next = result.board;
    remaining = result.remaining;
  }

  return remaining === 0 ? first : null;
}
