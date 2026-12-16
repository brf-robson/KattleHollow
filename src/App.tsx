import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivePrompt,
  ArtifactId,
  CozyProgressState,
  GamePhase,
  GraphicsSettings,
  HerbId,
  JournalTaskId,
  PlacementSlotId,
  TeaId,
} from './game/types';
import { autoGraphics, loadGraphics, saveGraphics } from './game/graphics';
import type { QualityTier } from './game/autoQuality';
import {
  TEA_RECIPES,
  brewTea,
  buyArtifact,
  claimJournalTask,
  createInitialProgress,
  gatherHerb,
  getClaimableTaskCount,
  getFilledSlotCount,
  isCozyMilestoneComplete,
  isFreshProgress,
  loadProgress,
  saveProgress,
  placeArtifact,
  recordRelaxMoment,
  sellHerb,
} from './game/cozyLoop';
import { CozyAudioEngine } from './game/audio';
import { GameCanvas } from './components/GameCanvas';
import { GameHud } from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import { MilestoneModal } from './components/MilestoneModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useI18n } from './i18n';
import { loadPreferences, savePreferences, type PlayerPreferences } from './game/preferences';
import { getTutorialStep } from './game/tutorial';
import { SettingsModal } from './components/SettingsModal';
import { ArtifactPlacementModal, KettleModal } from './components/CraftModals';
import { StoreModal } from './components/StoreModal';
import { JournalModal } from './components/JournalModal';
import { FpsCounter } from './components/FpsCounter';

export default function App() {
  const initialAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [phase, setPhase] = useState<GamePhase>(initialAutostart ? 'playing' : 'title');
  const [graphics, setGraphics] = useState<GraphicsSettings>(loadGraphics);
  useEffect(() => saveGraphics(graphics), [graphics]);
  const [preferences, setPreferences] = useState<PlayerPreferences>(loadPreferences);
  const [progress, setProgress] = useState<CozyProgressState>(loadProgress);
  useEffect(() => saveProgress(progress), [progress]);
  const [activePrompt, setActivePrompt] = useState<ActivePrompt | null>(null);
  const [kettleOpen, setKettleOpen] = useState(false);
  const [placementSlotModal, setPlacementSlotModal] = useState<PlacementSlotId | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [relaxSpot, setRelaxSpot] = useState<'campfire' | 'window' | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [interactSignal, setInteractSignal] = useState(0);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [drink, setDrink] = useState({ signal: 0, colorCss: '#d8a14a' });

  // Handlers read text through a ref so that switching language does not
  // recreate the callbacks handed to the 3D canvas.
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const audioRef = useRef<CozyAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new CozyAudioEngine();
  }
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savePreferences(preferences);
    audioRef.current?.setVolumes(
      preferences.masterVolume,
      preferences.ambienceVolume,
      preferences.effectsVolume,
    );
  }, [preferences]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 3200);
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
    audioRef.current?.setAmbienceActive(phase === 'playing');
  }, [phase]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  const startGame = useCallback(() => {
    audioRef.current?.unlockAndStartAmbience();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setTitleSettingsOpen(false);
    setKettleOpen(false);
    setPlacementSlotModal(null);
    setStoreOpen(false);
    setJournalOpen(false);
    setRelaxSpot(null);
    document.body.dataset.state = 'playing';
    setPhase('playing');
  }, []);

  const restartGame = useCallback(() => {
    audioRef.current?.unlockAndStartAmbience();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setProgress(createInitialProgress());
    setActivePrompt(null);
    setKettleOpen(false);
    setPlacementSlotModal(null);
    setStoreOpen(false);
    setJournalOpen(false);
    setRelaxSpot(null);
    setResetSignal((n) => n + 1);
    document.body.dataset.state = 'playing';
    setPhase('playing');
  }, []);

  // Starting over erases the save, so ask first whenever there is progress to lose.
  const requestNewGame = useCallback(() => {
    if (isFreshProgress(progress)) restartGame();
    else setConfirmNewGame(true);
  }, [progress, restartGame]);

  const toggleMute = useCallback(() => {
    setMuted(audioRef.current?.toggleMute() ?? false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmNewGame) return;
      if (phase === 'title') {
        if (titleSettingsOpen) {
          if (e.code === 'Escape') setTitleSettingsOpen(false);
          return;
        }
        // Let a keyboard-focused control (Settings, New Game, language) handle its own Enter/Space.
        const target = e.target as HTMLElement | null;
        const onControl = !!target?.closest('button, a, input, select, textarea, [role="switch"]');
        if ((e.code === 'Enter' || e.code === 'Space') && !onControl) {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }

      if (phase === 'playing' && !kettleOpen && !placementSlotModal) {
        if (e.code === 'KeyB') {
          setJournalOpen(false);
          setStoreOpen((open) => !open);
          return;
        }
        if (e.code === 'KeyJ') {
          setStoreOpen(false);
          setJournalOpen((open) => !open);
          return;
        }
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (kettleOpen) {
          setKettleOpen(false);
          return;
        }
        if (placementSlotModal) {
          setPlacementSlotModal(null);
          return;
        }
        if (storeOpen) {
          setStoreOpen(false);
          return;
        }
        if (journalOpen) {
          setJournalOpen(false);
          return;
        }
        if (relaxSpot) {
          setRelaxSpot(null);
          return;
        }
        if (phase === 'playing') {
          setPhase('paused');
        } else if (phase === 'paused') {
          setPhase('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmNewGame,
    toggleMute,
    phase,
    titleSettingsOpen,
    kettleOpen,
    placementSlotModal,
    storeOpen,
    journalOpen,
    relaxSpot,
    startGame,
  ]);

  const handleGatherHerb = useCallback(
    (herbId?: HerbId) => {
      if (!herbId) return;
      setProgress((prev) => gatherHerb(prev, herbId, 1));
      showToast(tRef.current.toasts.gathered(tRef.current.herbs[herbId].name));
    },
    [showToast],
  );

  const handleBrewTea = useCallback(
    (teaId: TeaId) => {
      setProgress((prev) => {
        const res = brewTea(prev, teaId);
        if (!res.brewed) return prev;
        audioRef.current?.playBrewTeaChord();
        // Close the kettle so the player sees their character sip the new tea.
        const cupColor = TEA_RECIPES.find((r) => r.id === teaId)?.cupColorCss ?? '#d8a14a';
        setKettleOpen(false);
        setDrink((d) => ({ signal: d.signal + 1, colorCss: cupColor }));
        const tx = tRef.current;
        const teaName = tx.teas[teaId].name;
        if (res.newlyUnlockedArtifact) {
          showToast(tx.toasts.brewedUnlocked(teaName, tx.artifacts[res.newlyUnlockedArtifact].name));
        } else {
          showToast(tx.toasts.brewedAgain(teaName));
        }
        if (isCozyMilestoneComplete(res.next) && !res.next.milestoneShown) {
          res.next = { ...res.next, milestoneShown: true };
          setKettleOpen(false);
          window.setTimeout(() => setPhase('gameover'), 450);
        }
        return res.next;
      });
    },
    [showToast],
  );

  const handleSelectArtifact = useCallback(
    (slotId: PlacementSlotId, artifactId: ArtifactId | null) => {
      setProgress((prev) => {
        const next = placeArtifact(prev, slotId, artifactId);
        if (artifactId) {
          audioRef.current?.playPlaceDecor();
          const tx = tRef.current;
          showToast(tx.toasts.placed(tx.artifacts[artifactId].name, tx.slots[slotId]));
        } else {
          showToast(tRef.current.toasts.cleared(tRef.current.slots[slotId]));
        }
        if (isCozyMilestoneComplete(next) && !next.milestoneShown) {
          const flagged = { ...next, milestoneShown: true };
          window.setTimeout(() => setPhase('gameover'), 450);
          return flagged;
        }
        return next;
      });
    },
    [showToast],
  );

  const handleBuyArtifact = useCallback(
    (artifactId: ArtifactId) => {
      setProgress((prev) => {
        const res = buyArtifact(prev, artifactId);
        if (!res.purchased) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.purchased(tRef.current.artifacts[artifactId].name));
        return res.next;
      });
    },
    [showToast],
  );

  const handleSellHerb = useCallback(
    (herbId: HerbId) => {
      setProgress((prev) => {
        const res = sellHerb(prev, herbId);
        if (!res.sold) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.sold(tRef.current.herbs[herbId].name, res.earned));
        return res.next;
      });
    },
    [showToast],
  );

  const handleClaimTask = useCallback(
    (taskId: JournalTaskId) => {
      setProgress((prev) => {
        const res = claimJournalTask(prev, taskId);
        if (!res.claimed) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.taskDone(tRef.current.tasks[taskId].title, res.reward));
        return res.next;
      });
    },
    [showToast],
  );

  const handleToggleRelax = useCallback(
    (spot: 'campfire' | 'window') => {
      setRelaxSpot((curr) => {
        const next = curr === spot ? null : spot;
        if (next) {
          setProgress((p) => recordRelaxMoment(p));
          showToast(
            next === 'campfire' ? tRef.current.toasts.relaxFire : tRef.current.toasts.restWindow,
          );
        }
        return next;
      });
    },
    [showToast],
  );

  const canvasCallbacks = useMemo(
    () => ({
      onPromptChange: setActivePrompt,
      onGatherHerb: handleGatherHerb,
      onOpenKettle: () => setKettleOpen(true),
      onOpenPlacementSlot: (slotId: PlacementSlotId) => setPlacementSlotModal(slotId),
      onOpenStore: () => setStoreOpen(true),
      onToggleRelax: handleToggleRelax,
      // Ignore a late change if the player picked a fixed preset meanwhile.
      onAutoQualityChange: (tier: QualityTier) =>
        setGraphics((current) => (current.presetName === 'auto' ? autoGraphics(tier) : current)),
    }),
    [handleGatherHerb, handleToggleRelax],
  );

  const modalOpen =
    kettleOpen ||
    placementSlotModal !== null ||
    storeOpen ||
    journalOpen ||
    phase === 'paused' ||
    phase === 'gameover' ||
    confirmNewGame;
  const filledSpots = getFilledSlotCount(progress);
  const claimableTasks = getClaimableTaskCount(progress);
  const hasProgress = !isFreshProgress(progress);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1f1916]">
      {preferences.showFps && <FpsCounter />}
      <GameCanvas
        phase={phase}
        graphics={graphics}
        preferences={preferences}
        progress={progress}
        modalOpen={modalOpen}
        relaxSpot={relaxSpot}
        audio={audioRef.current}
        callbacks={canvasCallbacks}
        resetSignal={resetSignal}
        interactTriggerSignal={interactSignal}
        drink={drink}
      />

      {phase === 'title' && (
        <TitleScreen
          hasProgress={hasProgress}
          progress={progress}
          filledSpots={filledSpots}
          covered={titleSettingsOpen || confirmNewGame}
          onStart={startGame}
          onNewGame={requestNewGame}
          onOpenSettings={() => setTitleSettingsOpen(true)}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          progress={progress}
          filledSpots={filledSpots}
          claimableTasks={claimableTasks}
          toastText={toastText}
          muted={muted}
          modalOpen={modalOpen}
          relaxSpot={relaxSpot}
          activePrompt={activePrompt}
          tutorialStep={preferences.tutorialHidden ? null : getTutorialStep(progress)}
          onHideTutorial={() => setPreferences((p) => ({ ...p, tutorialHidden: true }))}
          onOpenJournal={() => {
            setStoreOpen(false);
            setJournalOpen(true);
          }}
          onOpenStore={() => {
            setJournalOpen(false);
            setStoreOpen(true);
          }}
          onToggleMute={toggleMute}
          onPause={() => setPhase('paused')}
          onStandUp={() => setRelaxSpot(null)}
          onInteract={() => setInteractSignal((n) => n + 1)}
        />
      )}

      {/* KETTLE BREWING MODAL */}
      {phase === 'playing' && kettleOpen && (
        <KettleModal
          progress={progress}
          onBrew={handleBrewTea}
          onClose={() => setKettleOpen(false)}
        />
      )}

      {/* ARTIFACT PLACEMENT MODAL (PORCH & YARD SLOTS) */}
      {phase === 'playing' && placementSlotModal && (
        <ArtifactPlacementModal
          slotId={placementSlotModal}
          progress={progress}
          onSelectArtifact={handleSelectArtifact}
          onOpenStore={() => setStoreOpen(true)}
          onClose={() => setPlacementSlotModal(null)}
        />
      )}

      {/* WOODLAND MARKET STORE MODAL */}
      {phase === 'playing' && storeOpen && (
        <StoreModal
          progress={progress}
          onBuyArtifact={handleBuyArtifact}
          onSellHerb={handleSellHerb}
          onClose={() => setStoreOpen(false)}
        />
      )}

      {/* COZY TASK JOURNAL MODAL */}
      {phase === 'playing' && journalOpen && (
        <JournalModal
          progress={progress}
          onClaimTask={handleClaimTask}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {/* PAUSE / SETTINGS & FIELD GUIDE MODAL */}
      {(phase === 'paused' || (phase === 'title' && titleSettingsOpen)) && (
        <SettingsModal
          mode={phase === 'paused' ? 'pause' : 'title_settings'}
          graphics={graphics}
          onChangeGraphics={setGraphics}
          preferences={preferences}
          onChangePreferences={setPreferences}
          onResume={() => {
            if (phase === 'paused') setPhase('playing');
            else setTitleSettingsOpen(false);
          }}
          onRestart={requestNewGame}
          onReturnTitle={() => {
            setRelaxSpot(null);
            setKettleOpen(false);
            setPlacementSlotModal(null);
            setStoreOpen(false);
            setJournalOpen(false);
            setPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && (
        <MilestoneModal
          progress={progress}
          filledSpots={filledSpots}
          onKeepWandering={() => setPhase('playing')}
          onNewGame={requestNewGame}
        />
      )}

      {confirmNewGame && (
        <ConfirmDialog
          title={t.confirmNewGame.title}
          message={t.confirmNewGame.message}
          confirmLabel={t.confirmNewGame.confirm}
          cancelLabel={t.common.cancel}
          onConfirm={() => {
            setConfirmNewGame(false);
            restartGame();
          }}
          onCancel={() => setConfirmNewGame(false)}
        />
      )}
    </main>
  );
}
