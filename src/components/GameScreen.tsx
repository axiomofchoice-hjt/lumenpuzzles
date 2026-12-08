import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  Home,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Board, type CellEffect, type GhostState } from './Board';
import { StuckModal } from './StuckModal';
import { WinModal } from './WinModal';
import { CANONICAL_SOLUTIONS } from '../game/solutions';
import { applyMove, boardStats, parseLevel } from '../game/engine';
import { getChapter, getLevel, LEVELS } from '../game/levels';
import { solveBoard, nextFromKnownSolution } from '../game/solver';
import { sound } from '../game/sound';
import type { Board as BoardState, Level } from '../game/types';

interface GameScreenProps {
  level: Level;
  /** Set while an app-level dialog (the how-to-play modal) owns the input. */
  inputLocked: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onExit: () => void;
  onHelp: () => void;
  onComplete: (levelId: number, stars: number) => void;
  onNextLevel: (levelId: number) => void;
}

const WIN_DELAY = 620;
const STUCK_DELAY = 520;
const EFFECT_DURATION = 460;
const GHOST_DURATION = 480;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  );
}

function vibrate(pattern: number | number[]) {
  if (prefersReducedMotion()) return;
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Vibration is a nicety, not a requirement.
    }
  }
}

function clearTimer(ref: MutableRefObject<number | null>) {
  if (ref.current !== null) {
    window.clearTimeout(ref.current);
    ref.current = null;
  }
}

/** Matches the CSS `ease` timing used by the dial's `--progress` transition. */
const easeProgress = (() => {
  const p1x = 0.25;
  const p1y = 0.1;
  const p2x = 0.25;
  const p2y = 1;
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (progress: number) => {
    let t = progress;
    for (let i = 0; i < 8; i += 1) {
      const error = sampleX(t) - progress;
      if (Math.abs(error) < 1e-5) break;
      const slope = sampleDx(t);
      if (Math.abs(slope) < 1e-5) break;
      t -= error / slope;
    }
    return sampleY(Math.min(1, Math.max(0, t)));
  };
})();

const PROGRESS_ANIM_MS = 500;

function useAnimatedNumber(target: number, duration = PROGRESS_ANIM_MS) {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);

  useEffect(() => {
    const from = valueRef.current;
    if (from === target) return;

    if (duration <= 0 || prefersReducedMotion()) {
      valueRef.current = target;
      setValue(target);
      return;
    }

    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = from + (target - from) * easeProgress(progress);
      valueRef.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

export function GameScreen({
  level,
  inputLocked,
  soundOn,
  onToggleSound,
  onExit,
  onHelp,
  onComplete,
  onNextLevel,
}: GameScreenProps) {
  const [board, setBoard] = useState<BoardState>(() => parseLevel(level));
  const [history, setHistory] = useState<BoardState[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const [ghost, setGhost] = useState<GhostState | null>(null);
  const [effects, setEffects] = useState<Record<number, CellEffect>>({});
  const [shakeIndex, setShakeIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [showStuck, setShowStuck] = useState(false);
  const [locked, setLocked] = useState(false);

  const ghostTimer = useRef<number | null>(null);
  const effectTimer = useRef<number | null>(null);
  const shakeTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const outcomeTimer = useRef<number | null>(null);
  const effectSeq = useRef(0);

  const chapter = getChapter(level);
  const stats = useMemo(() => boardStats(board), [board]);
  const initialBlocks = useMemo(() => boardStats(parseLevel(level)).remaining, [level]);
  const earnedStars = Math.max(1, 3 - hintsUsed);
  const canUndo = history.length > 0;
  const nextLevel = level.id < LEVELS.length ? getLevel(level.id + 1) : null;
  const clearedPercent =
    initialBlocks === 0 ? 0 : ((initialBlocks - stats.remaining) / initialBlocks) * 100;
  const progressPercent = Math.max(0, Math.min(100, clearedPercent));
  const displayedPercent = useAnimatedNumber(progressPercent);
  const progressStyle = {
    '--progress': `${progressPercent}%`,
    '--level-accent': level.accent,
  } as CSSProperties;

  const clearTransient = useCallback(() => {
    clearTimer(ghostTimer);
    clearTimer(effectTimer);
    clearTimer(shakeTimer);
    clearTimer(toastTimer);
    clearTimer(outcomeTimer);
  }, []);

  useEffect(() => {
    return () => clearTransient();
  }, [clearTransient]);

  useEffect(() => {
    sound.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    // Warm the audio pipeline when the board opens so the first tile click
    // doesn't pay the AudioContext/device cold start.
    sound.unlock();
  }, []);

  const flashToast = useCallback((message: string, duration = 1900) => {
    setToast(message);
    clearTimer(toastTimer);
    toastTimer.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  const handleCellClick = useCallback(
    (index: number) => {
      if (locked) return;
      const cell = board[index];
      if (!cell) return;

      if (!cell.lit) {
        setShakeIndex(index);
        sound.play('error');
        vibrate(25);
        flashToast('这块还没有亮。');
        clearTimer(shakeTimer);
        shakeTimer.current = window.setTimeout(() => setShakeIndex(null), 420);
        return;
      }

      const result = applyMove(board, index, level.size);
      if (!result) return;

      clearTimer(ghostTimer);
      clearTimer(shakeTimer);
      clearTimer(outcomeTimer);
      setHistory((current) => [...current, board]);
      setBoard(result.board);
      setHintIndex(null);
      setShakeIndex(null);
      setToast(null);

      const ghostId = Date.now();
      setGhost({ index, sign: result.removedSign, id: ghostId });
      ghostTimer.current = window.setTimeout(() => setGhost(null), GHOST_DURATION);

      if (result.changed.length > 0) {
        const seq = effectSeq.current + 1;
        effectSeq.current = seq;
        const kind: 'on' | 'off' = result.removedSign === 1 ? 'on' : 'off';
        const nextEffects: Record<number, CellEffect> = {};
        for (const changedIndex of result.changed) {
          nextEffects[changedIndex] = { kind, id: ghostId + changedIndex };
        }
        setEffects(nextEffects);
        clearTimer(effectTimer);
        effectTimer.current = window.setTimeout(() => {
          if (effectSeq.current === seq) setEffects({});
        }, EFFECT_DURATION);
      } else {
        setEffects({});
      }

      sound.play('remove');
      vibrate(result.removedSign === 1 ? [10, 24, 8] : 12);

      if (result.won) {
        setLocked(true);
        // Record the clear before the dialog delay: the next-level control is
        // already live, and leaving the level during that pause must not lose
        // the stars or the unlock.
        onComplete(level.id, earnedStars);
        clearTimer(outcomeTimer);
        outcomeTimer.current = window.setTimeout(() => {
          setShowWin(true);
          sound.play('win');
        }, WIN_DELAY);
      } else if (result.dead) {
        setLocked(true);
        clearTimer(outcomeTimer);
        outcomeTimer.current = window.setTimeout(() => setShowStuck(true), STUCK_DELAY);
      }
    },
    [board, level.id, level.size, earnedStars, locked, onComplete, flashToast],
  );

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    clearTransient();
    const previous = history[history.length - 1];
    setBoard(previous);
    setHistory((current) => current.slice(0, -1));
    setHintIndex(null);
    setGhost(null);
    setEffects({});
    setShakeIndex(null);
    setToast(null);
    setShowStuck(false);
    setShowWin(false);
    setLocked(false);
    sound.play('undo');
    vibrate(8);
  }, [history, clearTransient]);

  const handleRestart = useCallback(() => {
    clearTransient();
    setBoard(parseLevel(level));
    setHistory([]);
    setHintsUsed(0);
    setHintIndex(null);
    setGhost(null);
    setEffects({});
    setShakeIndex(null);
    setToast(null);
    setShowWin(false);
    setShowStuck(false);
    setLocked(false);
    sound.play('click');
    vibrate(12);
  }, [level, clearTransient]);

  const handleHint = useCallback(() => {
    if (stats.remaining === 0) return;
    if (hintIndex !== null) {
      flashToast('试试这一格。', 1800);
      return;
    }

    let hint = nextFromKnownSolution(board, level.size, CANONICAL_SOLUTIONS[level.id] ?? []);
    if (hint === null) {
      const outcome = solveBoard(board, level.size, { timeBudgetMs: 180, nodeBudget: 380_000 });
      if (outcome.moves && outcome.moves.length > 0) {
        hint = outcome.moves[0];
      }
    }

    if (hint === null) {
      sound.play('error');
      flashToast('这个方向走不通，先撤销一步。', 2600);
      return;
    }

    setHintsUsed((value) => value + 1);
    setHintIndex(hint);
    sound.play('hint');
    vibrate([8, 20, 8]);
    flashToast('试试这一格。', 1800);
  }, [board, flashToast, hintIndex, level.id, level.size, stats.remaining]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (inputLocked || showWin || showStuck) return;
      if (event.key === 'z' || event.key === 'Z') {
        event.preventDefault();
        handleUndo();
      } else if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        handleHint();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleRestart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleHint, handleRestart, handleUndo, inputLocked, showStuck, showWin]);

  const handleNext = () => {
    if (!nextLevel) {
      onExit();
      return;
    }
    onNextLevel(nextLevel.id);
  };

  return (
    <div className="game" style={{ '--level-accent': level.accent } as CSSProperties}>
      <div className="ambient ambient--game-top" aria-hidden="true" />
      <div className="ambient ambient--game-bottom" aria-hidden="true" />

      <header className="game__nav">
        <button type="button" className="icon-button icon-button--back" onClick={onExit} aria-label="返回关卡">
          <ArrowLeft size={20} />
        </button>
        <div className="game__crumb">
          <span>{chapter.label}</span>
          <i>/</i>
          <strong>{level.name}</strong>
        </div>
        <div className="game__nav-actions">
          <button type="button" className="icon-button" onClick={onHelp} aria-label="查看玩法">
            <CircleHelp size={19} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onToggleSound}
            aria-label={soundOn ? '关闭声音' : '打开声音'}
          >
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <main className="game__main">
        <section className="play-area">
          <div className="level-intro">
            <div className="level-intro__chip">
              <span>LEVEL</span>
              <strong>{String(level.id).padStart(2, '0')}</strong>
            </div>
            <div>
              <h1>{level.name}</h1>
              <p>{level.subtitle}</p>
            </div>
            <span className="level-intro__english">{level.english}</span>
          </div>

          <div className="game-stats">
            <div className="game-stat">
              <span>剩余方块</span>
              <strong>{stats.remaining}</strong>
            </div>
            <div className="game-stat">
              <span>亮着</span>
              <strong className="game-stat__lit">{stats.litCount}</strong>
            </div>
            <div className="game-stat">
              <span>步数</span>
              <strong>{history.length}</strong>
            </div>
            <div className="game-stat game-stat--hint">
              <span>提示</span>
              <strong>{hintsUsed}</strong>
            </div>
          </div>

          <div className="board-stage">
            <div className="stage-glow" aria-hidden="true" />
            <div className="stage-orbit stage-orbit--one" aria-hidden="true" />
            <div className="stage-orbit stage-orbit--two" aria-hidden="true" />
            <Board
              board={board}
              size={level.size}
              onCellClick={handleCellClick}
              hintIndex={hintIndex}
              ghost={ghost}
              effects={effects}
              shakeIndex={shakeIndex}
              disabled={locked}
            />
          </div>

          {toast ? (
            <div className="game-toast" role="status">
              <Sparkles size={14} />
              {toast}
            </div>
          ) : null}

          <div className="game-controls" role="group" aria-label="操作">
            <button
              type="button"
              className="control-button"
              onClick={handleUndo}
              disabled={!canUndo || showWin}
              title="撤销上一步 (Z)"
            >
              <span className="control-button__icon"><Undo2 size={19} /></span>
              <span className="control-button__label">撤销</span>
              <kbd>Z</kbd>
            </button>
            {stats.remaining === 0 ? (
              <button
                type="button"
                className="control-button control-button--next"
                onClick={handleNext}
                title={nextLevel ? '下一关' : '返回关卡'}
              >
                <span className="control-button__icon">
                  {nextLevel ? <ArrowRight size={19} /> : <Home size={19} />}
                </span>
                <span className="control-button__label">{nextLevel ? '下一关' : '返回关卡'}</span>
              </button>
            ) : (
              <button
                type="button"
                className={`control-button control-button--hint ${hintIndex !== null ? 'is-active' : ''}`}
                onClick={handleHint}
                title="显示下一步 (H)"
              >
                <span className="control-button__icon"><Lightbulb size={19} /></span>
                <span className="control-button__label">提示</span>
                <kbd>H</kbd>
              </button>
            )}
            <button
              type="button"
              className="control-button"
              onClick={handleRestart}
              title="重新开始 (R)"
            >
              <span className="control-button__icon"><RotateCcw size={18} /></span>
              <span className="control-button__label">重来</span>
              <kbd>R</kbd>
            </button>
          </div>

          <div className="mobile-legend" role="group" aria-label="规则速览">
            <span><b className="text-plus">+</b> 点亮周围 3×3</span>
            <span><b className="text-minus">−</b> 熄灭周围 3×3</span>
          </div>

          <div className="mobile-note">
            <div className="mobile-note__head">
              <span className="eyebrow">小提示</span>
            </div>
            <p>这块消失后，周围的方块会怎样？</p>
          </div>
        </section>

        <aside className="side-panel">
          <section className="side-card progress-card" style={progressStyle}>
            <div className="side-card__head">
              <span className="eyebrow">当前进度</span>
            </div>
            <div className="progress-dial">
              <div className="progress-dial__inner">
                <strong>{Math.round(displayedPercent)}<span>%</span></strong>
                <span>已清理</span>
              </div>
            </div>
            <div className="progress-line">
              <span>已消除</span>
              <strong>{initialBlocks - stats.remaining} / {initialBlocks}</strong>
            </div>
          </section>

          <section className="side-card rules-card">
            <span className="eyebrow">规则</span>
            <div className="rule-row">
              <span className="rule-sign rule-sign--plus">+</span>
              <div><strong>点亮周围</strong><span>以自身为中心的 3×3 范围</span></div>
            </div>
            <div className="rule-row">
              <span className="rule-sign rule-sign--minus">−</span>
              <div><strong>熄灭周围</strong><span>以自身为中心的 3×3 范围</span></div>
            </div>
            <p className="rules-card__note">只有亮着的方块可以点击。</p>
          </section>

          <section className="side-card note-card">
            <span className="eyebrow">小提示</span>
            <p>这块消失后，周围的方块会怎样？</p>
            <div className="note-card__footer">
              <span>{level.name} · {level.english}</span>
              <span className="note-card__mark">✦</span>
            </div>
          </section>
        </aside>
      </main>

      {showWin ? (
        <WinModal
          level={level}
          nextLevel={nextLevel}
          stars={earnedStars}
          moves={history.length}
          hintsUsed={hintsUsed}
          onNext={handleNext}
          onHome={onExit}
          onClose={() => setShowWin(false)}
        />
      ) : null}

      {showStuck ? (
        <StuckModal
          canUndo={canUndo}
          onUndo={handleUndo}
          onClose={() => setShowStuck(false)}
        />
      ) : null}
    </div>
  );
}
