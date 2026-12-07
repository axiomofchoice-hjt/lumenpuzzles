import { useMemo } from 'react';
import { ArrowRight, Home, RotateCcw } from 'lucide-react';
import { Modal } from './Modal';
import { Stars } from './Stars';
import type { Level } from '../game/types';

interface WinModalProps {
  level: Level;
  nextLevel: Level | null;
  stars: number;
  moves: number;
  hintsUsed: number;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
}

const CONFETTI_COLORS = ['#f3b14a', '#f07b58', '#6f8fe8', '#7fc7bd', '#d9a4d1', '#f5d27b'];

export function WinModal({
  level,
  nextLevel,
  stars,
  moves,
  hintsUsed,
  onNext,
  onReplay,
  onHome,
}: WinModalProps) {
  const confetti = useMemo(
    () =>
      Array.from({ length: 38 }, (_, index) => ({
        id: index,
        left: `${(index * 37 + 13) % 100}%`,
        delay: `${(index % 11) * 0.07}s`,
        duration: `${2.6 + (index % 7) * 0.27}s`,
        size: `${6 + (index % 5) * 2}px`,
        rotate: `${(index * 61) % 360}deg`,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      })),
    [],
  );

  return (
    <Modal labelledBy="win-title" className="win-modal" dismissible={false} showClose={false}>
      <div className="confetti" aria-hidden="true">
        {confetti.map((piece) => (
          <span
            key={piece.id}
            style={{
              left: piece.left,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              width: piece.size,
              height: piece.size,
              background: piece.color,
              transform: `rotate(${piece.rotate})`,
            }}
          />
        ))}
      </div>

      <div className="win-modal__halo" aria-hidden="true" />
      <span className="eyebrow win-modal__eyebrow">LEVEL CLEARED</span>
      <h2 id="win-title">棋盘清空了。</h2>
      <p className="win-modal__level">第 {String(level.id).padStart(2, '0')} 关 · {level.name}</p>

      <div className="win-modal__stars">
        <Stars count={stars} size={38} animate />
      </div>
      <p className="win-modal__note">这一关完成了。</p>

      <div className="win-modal__stats">
        <div><strong>{moves}</strong><span>步数</span></div>
        <div><strong>{hintsUsed}</strong><span>提示</span></div>
        <div><strong>{level.size}×{level.size}</strong><span>棋盘</span></div>
      </div>

      <div className="win-modal__actions">
        {nextLevel ? (
          <button type="button" className="button button--primary" onClick={onNext}>
            下一关 · {nextLevel.name}
            <ArrowRight size={17} />
          </button>
        ) : (
          <button type="button" className="button button--primary" onClick={onHome}>
            返回关卡
            <Home size={17} />
          </button>
        )}
        <div className="win-modal__secondary">
          <button type="button" className="button button--ghost button--small" onClick={onReplay}>
            <RotateCcw size={15} />
            再玩一次
          </button>
          {nextLevel ? (
            <button type="button" className="button button--ghost button--small" onClick={onHome}>
              <Home size={15} />
              返回关卡
            </button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
