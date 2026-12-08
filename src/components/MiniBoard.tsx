import type { CSSProperties } from 'react';
import { parseRows } from '../game/engine';
import type { Board } from '../game/types';

interface MiniBoardProps {
  rows: string[];
  size: number;
  dimmed?: boolean;
  className?: string;
  ariaHidden?: boolean;
}

export function MiniBoard({ rows, size, dimmed = false, className = '', ariaHidden = false }: MiniBoardProps) {
  const board: Board = parseRows(size, rows);
  return (
    <span
      className={`mini-board ${dimmed ? 'is-dimmed' : ''} ${className}`}
      style={{ '--mini-size': size } as CSSProperties}
      aria-hidden={ariaHidden || undefined}
    >
      {board.map((cell, index) => (
        <span
          key={index}
          className={`mini-cell ${cell ? `mini-cell--${cell.sign === 1 ? 'plus' : 'minus'}` : ''}`}
        >
          {cell ? (
            <span className={`mini-tile ${cell.lit ? 'is-lit' : 'is-unlit'}`}>
              {cell.sign === 1 ? '+' : '−'}
            </span>
          ) : (
            <span className="mini-dot" />
          )}
        </span>
      ))}
    </span>
  );
}
