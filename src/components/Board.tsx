import type { CSSProperties } from 'react';
import type { Board as BoardState, Sign } from '../game/types';
import { cellName } from '../game/engine';

export interface GhostState {
  index: number;
  sign: Sign;
  id: number;
}

export interface CellEffect {
  kind: 'on' | 'off';
  id: number;
}

interface BoardProps {
  board: BoardState;
  size: number;
  onCellClick: (index: number) => void;
  hintIndex: number | null;
  ghost: GhostState | null;
  effects: Record<number, CellEffect>;
  shakeIndex: number | null;
  disabled?: boolean;
}

export function Board({
  board,
  size,
  onCellClick,
  hintIndex,
  ghost,
  effects,
  shakeIndex,
  disabled = false,
}: BoardProps) {
  const boardStyle = {
    '--board-size': size,
    '--board-max': `${Math.min(560, 240 + size * 54)}px`,
  } as CSSProperties;

  return (
    <div className={`board-shell ${disabled ? 'is-disabled' : ''}`} style={boardStyle}>
      <div className="board-frame" aria-hidden="true">
        <span className="board-frame__corner board-frame__corner--tl" />
        <span className="board-frame__corner board-frame__corner--tr" />
        <span className="board-frame__corner board-frame__corner--bl" />
        <span className="board-frame__corner board-frame__corner--br" />
      </div>
      <div className="board-grid">
        {board.map((cell, index) => {
          const effect = effects[index];
          const isHint = hintIndex === index;
          const isShaking = shakeIndex === index;
          const hasGhost = ghost?.index === index;
          return (
            <div
              className={`cell ${cell ? 'cell--filled' : 'cell--empty'} ${isHint ? 'is-hint' : ''}`}
              key={index}
            >
              {cell ? (
                <button
                  type="button"
                  className={[
                    'tile',
                    cell.sign === 1 ? 'tile--plus' : 'tile--minus',
                    cell.lit ? 'is-lit' : 'is-unlit',
                    isShaking ? 'is-shaking' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onCellClick(index)}
                  aria-label={`${cellName(index, size)}，${cell.sign === 1 ? '加号' : '减号'}，${
                    cell.lit ? '亮着' : '熄灭'
                  }${cell.lit ? '，点击消除' : '，无法点击'}`}
                  aria-disabled={disabled || !cell.lit}
                >
                  <span className="tile__face">
                    <span className="tile__sign">{cell.sign === 1 ? '+' : '−'}</span>
                    <span className="tile__status" aria-hidden="true" />
                  </span>
                  {effect ? (
                    <span
                      key={effect.id}
                      className={`tile__flash tile__flash--${effect.kind}`}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              ) : (
                <span className="empty-slot" aria-hidden="true">
                  <span className="empty-slot__dot" />
                </span>
              )}
              {isHint ? <span className="tile__hint-label">点这里</span> : null}
              {hasGhost ? (
                <span
                  key={ghost.id}
                  className={`ghost-tile ghost-tile--${ghost.sign === 1 ? 'plus' : 'minus'}`}
                  aria-hidden="true"
                >
                  <span>{ghost.sign === 1 ? '+' : '−'}</span>
                  <span className="ghost-tile__ring" />
                  <span className="ghost-tile__spark ghost-tile__spark--one" />
                  <span className="ghost-tile__spark ghost-tile__spark--two" />
                  <span className="ghost-tile__spark ghost-tile__spark--three" />
                  <span className="ghost-tile__spark ghost-tile__spark--four" />
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
