import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAPTERS, getLevel, LEVELS, TOTAL_STARS } from '../game/levels';
import { completedLevels, totalStars } from '../game/storage';
import type { Level, Progress } from '../game/types';
import { Brand } from './Brand';
import { MiniBoard } from './MiniBoard';
import { Stars } from './Stars';

interface HomeScreenProps {
  progress: Progress;
  onPlay: (levelId: number) => void;
  onHelp: () => void;
  onToggleSound: () => void;
}

const CHAPTER_ACCENT: Record<string, string> = {
  dawn: '#e3a04a',
  drift: '#dc8a70',
  dusk: '#827cc2',
};

/** The 5×5 star-ring level used as the hero illustration. */
const HERO_LEVEL = getLevel(7);

interface LevelCardProps {
  level: Level;
  stars: number;
  locked: boolean;
  onPlay: (levelId: number) => void;
}

function LevelCard({ level, stars, locked, onPlay }: LevelCardProps) {
  const completed = stars > 0;
  const style = { '--level-accent': level.accent } as CSSProperties;

  return (
    <button
      type="button"
      className={`level-card ${locked ? 'is-locked' : ''} ${completed ? 'is-complete' : ''}`}
      style={style}
      onClick={() => onPlay(level.id)}
      aria-label={`第 ${level.id} 关 ${level.name}${
        locked ? '，未解锁' : completed ? `，${stars} 颗星` : ''
      }`}
      aria-disabled={locked}
    >
      <span className="level-card__preview">
        <MiniBoard rows={level.rows} size={level.size} dimmed={locked} ariaHidden />
        {locked ? (
          <span className="level-card__badge level-card__badge--lock">
            <Lock size={15} />
          </span>
        ) : completed ? (
          <span className="level-card__badge level-card__badge--check">
            <Check size={15} />
          </span>
        ) : (
          <span className="level-card__badge level-card__badge--new">NEW</span>
        )}
        <span className="level-card__number">{String(level.id).padStart(2, '0')}</span>
      </span>
      <span className="level-card__meta">
        <span className="level-card__names">
          <strong>{level.name}</strong>
          <span>{level.english}</span>
        </span>
        <Stars count={stars} size={12} />
      </span>
    </button>
  );
}

export function HomeScreen({ progress, onPlay, onHelp, onToggleSound }: HomeScreenProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const stars = totalStars(progress.stars);
  const completed = completedLevels(progress.stars);
  const allComplete = completed === LEVELS.length;

  useEffect(() => {
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2600);
  };

  const nextLevel = allComplete
    ? LEVELS[0]
    : (LEVELS.find((level) => !progress.stars[level.id] && level.id <= progress.unlocked) ??
      LEVELS[Math.max(0, progress.unlocked - 1)] ??
      LEVELS[0]);

  const continueLabel = allComplete
    ? '再玩一遍'
    : completed === 0
      ? '开始第一关'
      : `继续第 ${String(nextLevel.id).padStart(2, '0')} 关`;

  const handleLevelClick = (levelId: number) => {
    if (levelId > progress.unlocked) {
      showNotice('先完成上一关，才能解锁下一关。');
      return;
    }
    onPlay(levelId);
  };

  return (
    <div className="home">
      <div className="ambient ambient--top" aria-hidden="true" />
      <div className="ambient ambient--side" aria-hidden="true" />

      <header className="home__nav">
        <Brand />
        <div className="home__nav-actions">
          <button type="button" className="icon-button icon-button--labeled" onClick={onHelp}>
            <BookOpen size={17} />
            <span>玩法</span>
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onToggleSound}
            aria-label={progress.soundOn ? '关闭声音' : '打开声音'}
          >
            {progress.soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <main className="home__main">
        <section className="hero">
          <div className="hero__copy">
            <span className="eyebrow"><Sparkles size={13} /> A LIGHT PUZZLE</span>
            <h1>
              流明
            </h1>
            <div className="hero__latin">LUMEN</div>
            <p className="hero__lead">
              点击亮块，清空棋盘。
            </p>
            <div className="hero__actions">
              <button
                type="button"
                className="button button--primary button--hero"
                onClick={() => onPlay(nextLevel.id)}
              >
                {allComplete ? <RotateCcw size={17} /> : <Play size={17} fill="currentColor" />}
                {continueLabel}
                <ArrowRight size={17} className="button__trail" />
              </button>
              <button type="button" className="button button--ghost" onClick={onHelp}>
                <BookOpen size={16} />
                看看规则
              </button>
            </div>
            <div className="progress-summary">
              <div className="progress-summary__numbers">
                <strong>{stars}</strong>
                <span>/ {TOTAL_STARS} 颗星</span>
              </div>
              <div className="progress-summary__bar" aria-hidden="true">
                <span style={{ width: `${(stars / TOTAL_STARS) * 100}%` }} />
              </div>
              <span className="progress-summary__levels">{completed} / {LEVELS.length} 关</span>
            </div>
          </div>

          <div className="hero__art" aria-hidden="true">
            <div className="orbital orbital--one" />
            <div className="orbital orbital--two" />
            <div className="hero-board-wrap">
              <div className="hero-board">
                <MiniBoard rows={HERO_LEVEL.rows} size={HERO_LEVEL.size} ariaHidden />
              </div>
            </div>
            <span className="floating-tile floating-tile--plus">+</span>
            <span className="floating-tile floating-tile--minus">−</span>
            <span className="hero__seal"><span>流</span><span>明</span></span>
          </div>
        </section>

        <section className="how-strip" aria-label="游戏玩法速览">
          <div className="how-step">
            <span className="how-step__index">01</span>
            <div><strong>点击亮块</strong><span>它会消失</span></div>
          </div>
          <span className="how-strip__arrow" aria-hidden="true">→</span>
          <div className="how-step">
            <span className="how-step__index">02</span>
            <div>
              <strong>看它改变什么</strong>
              <span><b className="text-plus">+</b> 点亮 · <b className="text-minus">−</b> 熄灭</span>
            </div>
          </div>
          <span className="how-strip__arrow" aria-hidden="true">→</span>
          <div className="how-step">
            <span className="how-step__index">03</span>
            <div><strong>清空棋盘</strong><span>完成关卡</span></div>
          </div>
        </section>

        <section className="journey" aria-label="关卡列表">
          {CHAPTERS.map((chapter, chapterIndex) => {
            const chapterLevels = LEVELS.filter((level) => level.chapter === chapter.id);
            const chapterStars = chapterLevels.reduce((sum, level) => sum + (progress.stars[level.id] ?? 0), 0);
            return (
              <section
                className="chapter"
                key={chapter.id}
                style={{ '--chapter-accent': CHAPTER_ACCENT[chapter.id] } as CSSProperties}
              >
                <div className="chapter__head">
                  <span className="chapter__number">0{chapterIndex + 1}</span>
                  <div className="chapter__title">
                    <h2>{chapter.label}<span>{chapter.english}</span></h2>
                    <p>{chapter.note}</p>
                  </div>
                  <span className="chapter__stars">✦ {chapterStars} / {chapterLevels.length * 3}</span>
                </div>
                <div className={`level-grid level-grid--${chapterLevels.length}`}>
                  {chapterLevels.map((level) => (
                    <LevelCard
                      key={level.id}
                      level={level}
                      stars={progress.stars[level.id] ?? 0}
                      locked={level.id > progress.unlocked}
                      onPlay={handleLevelClick}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </section>

        <footer className="home__footer">
          <span>流明 · LUMEN</span>
          <span>一个关于光的小游戏</span>
        </footer>
      </main>

      {notice ? <div className="home-toast" role="status">{notice}</div> : null}
    </div>
  );
}
