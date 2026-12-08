import { useEffect, useRef, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { TutorialModal } from './components/TutorialModal';
import { getLevel, LEVELS } from './game/levels';
import { loadProgress, saveProgress } from './game/storage';
import { sound } from './game/sound';
import type { Progress } from './game/types';

type View = { screen: 'home' } | { screen: 'game'; levelId: number };

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [view, setView] = useState<View>({ screen: 'home' });
  const [tutorialMode, setTutorialMode] = useState<'first' | 'help' | null>(null);
  const pendingLevel = useRef<number | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    sound.setEnabled(progress.soundOn);
  }, [progress.soundOn]);

  const startLevel = (levelId: number) => {
    if (levelId < 1 || levelId > LEVELS.length) return;
    if (levelId > progress.unlocked) return;
    if (!progress.tutorialSeen) {
      pendingLevel.current = levelId;
      setTutorialMode('first');
      return;
    }
    setView({ screen: 'game', levelId });
  };

  const finishTutorial = () => {
    setProgress((current) => ({ ...current, tutorialSeen: true }));
    setTutorialMode(null);
    if (pendingLevel.current !== null) {
      const levelId = pendingLevel.current;
      pendingLevel.current = null;
      setView({ screen: 'game', levelId });
    }
  };

  const closeTutorial = () => {
    if (pendingLevel.current !== null) {
      finishTutorial();
      return;
    }
    setProgress((current) => ({ ...current, tutorialSeen: true }));
    setTutorialMode(null);
  };

  const handleToggleSound = () => {
    setProgress((current) => {
      const soundOn = !current.soundOn;
      sound.setEnabled(soundOn);
      if (soundOn) sound.play('click');
      return { ...current, soundOn };
    });
  };

  const handleComplete = (levelId: number, stars: number) => {
    setProgress((current) => ({
      ...current,
      stars: {
        ...current.stars,
        [levelId]: Math.max(current.stars[levelId] ?? 0, stars),
      },
      unlocked: Math.max(current.unlocked, Math.min(LEVELS.length, levelId + 1)),
    }));
  };

  const handleNextLevel = (levelId: number) => {
    setView({ screen: 'game', levelId });
  };

  return (
    <div className="app">
      {view.screen === 'home' ? (
        <HomeScreen
          progress={progress}
          onPlay={startLevel}
          onHelp={() => setTutorialMode('help')}
          onToggleSound={handleToggleSound}
        />
      ) : (
        <GameScreen
          key={view.levelId}
          level={getLevel(view.levelId)}
          inputLocked={tutorialMode !== null}
          soundOn={progress.soundOn}
          onToggleSound={handleToggleSound}
          onExit={() => setView({ screen: 'home' })}
          onHelp={() => setTutorialMode('help')}
          onComplete={handleComplete}
          onNextLevel={handleNextLevel}
        />
      )}

      {tutorialMode ? (
        <TutorialModal
          mode={tutorialMode}
          onClose={closeTutorial}
          onStart={finishTutorial}
        />
      ) : null}
    </div>
  );
}
