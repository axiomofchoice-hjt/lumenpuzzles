import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { CANONICAL_SOLUTIONS } from './solutions';
import { applyMove, boardStats, parseLevel } from './engine';
import { nextFromKnownSolution, solveBoard } from './solver';

describe('level integrity', () => {
  it('parses every level with a valid layout', () => {
    for (const level of LEVELS) {
      const board = parseLevel(level);
      const stats = boardStats(board);
      expect(board).toHaveLength(level.size * level.size);
      expect(stats.remaining).toBeGreaterThan(0);
      expect(stats.litCount).toBeGreaterThan(0);
    }
  });

  it('has a verified canonical solution for every level', () => {
    for (const level of LEVELS) {
      const solution = CANONICAL_SOLUTIONS[level.id];
      expect(solution, `missing solution for level ${level.id}`).toBeDefined();
      expect(new Set(solution).size).toBe(solution.length);

      let board = parseLevel(level);
      expect(solution).toHaveLength(boardStats(board).remaining);

      for (const index of solution) {
        const cell = board[index];
        expect(cell, `level ${level.id}: cell ${index} should still exist`).not.toBeNull();
        expect(cell?.lit, `level ${level.id}: cell ${index} should be lit`).toBe(true);
        const result = applyMove(board, index, level.size);
        expect(result, `level ${level.id}: move ${index} should be legal`).not.toBeNull();
        board = result!.board;
      }
      expect(boardStats(board).remaining).toBe(0);
    }
  });

  it('can give a hint from any prefix of the canonical path', () => {
    for (const level of LEVELS) {
      const solution = CANONICAL_SOLUTIONS[level.id];
      let board = parseLevel(level);
      for (let step = 0; step < solution.length; step += 1) {
        expect(nextFromKnownSolution(board, level.size, solution)).toBe(solution[step]);
        const result = applyMove(board, solution[step], level.size);
        expect(result).not.toBeNull();
        board = result!.board;
      }
      expect(nextFromKnownSolution(board, level.size, solution)).toBeNull();
    }
  });
});

describe('board mechanics', () => {
  it('a plus lights its surrounding 3×3 neighbourhood', () => {
    const board = parseLevel(LEVELS[0]);
    const result = applyMove(board, 3, 3)!;
    expect(result.removed).toBe(3);
    expect(result.board[3]).toBeNull();
    expect(result.board[4]?.lit).toBe(true);
    expect(result.board[5]?.lit).toBe(false);
    expect(result.remaining).toBe(2);
    expect(result.litCount).toBe(1);
    expect(result.won).toBe(false);
    expect(result.dead).toBe(false);
  });

  it('a minus extinguishes its surrounding 3×3 neighbourhood', () => {
    const board = parseLevel(LEVELS[2]);
    // Click the top plus first, which opens up the middle run of minus blocks.
    const first = applyMove(board, 1, 3)!;
    const second = applyMove(first.board, 3, 3)!;
    expect(second.removedSign).toBe(-1);
    expect(second.board[4]?.lit).toBe(false);
  });

  it('rejects unlit and empty cells', () => {
    const board = parseLevel(LEVELS[2]);
    expect(applyMove(board, 4, 3)).toBeNull();
    expect(applyMove(board, 0, 3)).toBeNull();
    expect(applyMove(board, 20, 3)).toBeNull();
  });

  it('detects a win and a dead end', () => {
    const emptyNeighbourBoard = [
      { sign: 1 as const, lit: true },
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      { sign: -1 as const, lit: false },
    ];
    const dead = applyMove(emptyNeighbourBoard, 0, 3)!;
    expect(dead.dead).toBe(true);
    expect(dead.won).toBe(false);

    const lastTile = [
      null,
      null,
      null,
      null,
      { sign: -1 as const, lit: true },
      null,
      null,
      null,
      null,
    ];
    const win = applyMove(lastTile, 4, 3)!;
    expect(win.won).toBe(true);
    expect(boardStats(win.board).remaining).toBe(0);
  });

  it('finds a quick solution for the first level with the runtime solver', () => {
    const outcome = solveBoard(parseLevel(LEVELS[0]), 3, { timeBudgetMs: 500 });
    expect(outcome.moves).not.toBeNull();
    expect(outcome.moves).toHaveLength(3);
  });
});
