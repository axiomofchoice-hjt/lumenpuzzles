/**
 * A canonical winning path for every level, generated and verified offline.
 * The board is addressed in row-major order.
 *
 * Hints use this line first; if the player has stepped off it, the runtime
 * solver gets a short chance to find another way out.
 */
export const CANONICAL_SOLUTIONS: Record<number, number[]> = {
  1: [3, 4, 5],
  2: [4, 3, 5, 7],
  3: [1, 3, 5, 7, 4],
  4: [0, 12, 5, 3, 6, 9, 15, 10],
  5: [14, 8, 7, 11, 13, 5, 2, 10, 4, 9, 1, 6],
  6: [5, 2, 0, 14, 7, 3, 1, 8, 4, 12, 10, 6, 13, 15, 9, 11],
  7: [12, 6, 8, 16, 18, 2, 22, 7, 17, 10, 14, 11, 13],
  8: [12, 6, 8, 16, 18, 2, 22, 0, 4, 20, 24, 7, 17, 10, 14, 11, 13],
  9: [12, 2, 1, 10, 19, 8, 3, 6, 5, 7, 15, 17, 14, 9, 18, 22, 16, 11, 13, 21, 23],
  10: [16, 2, 18, 6, 22, 17, 20, 24, 21, 23, 7, 4, 8, 0, 1, 10, 3, 14, 5, 15, 9, 19, 12, 11, 13],
};
