import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Pause,
  ShoppingBag,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
import { QUALITY_PRESETS } from './game/worldMath';
import {
  ARTIFACT_ITEMS,
  HERB_DEFINITIONS,
  JOURNAL_TASKS,
  PLACEMENT_SLOT_LABELS,
  TEA_RECIPES,
  brewTea,
  buyArtifact,
  claimJournalTask,
  createInitialProgress,
  gatherHerb,
  getClaimableTaskCount,
  getFilledSlotCount,
  isCozyMilestoneComplete,
  loadProgress,
  saveProgress,
  placeArtifact,
  recordRelaxMoment,
  sellHerb,
} from './game/cozyLoop';
import { CozyAudioEngine } from './game/audio';
import { KettlehollowCanvas } from './components/KettlehollowCanvas';
import { HerbIcon, KettlehollowTitleLockup } from './components/KettlehollowIcons';
import { SettingsModal } from './components/SettingsModal';
import { ArtifactPlacementModal, KettleModal } from './components/CraftModals';
import { StoreModal } from './components/StoreModal';
import { JournalModal } from './components/JournalModal';

export default function App() {
  const initialAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [phase, setPhase] = useState<GamePhase>(initialAutostart ? 'playing' : 'title');
  const [graphics, setGraphics] = useState<GraphicsSettings>(QUALITY_PRESETS.medium);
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

  const audioRef = useRef<CozyAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new CozyAudioEngine();
  }
  const toastTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title') {
        if ((e.code === 'Enter' || e.code === 'Space') && !titleSettingsOpen) {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.code === 'KeyM') {
        const nextMuted = audioRef.current?.toggleMute() ?? false;
        setMuted(nextMuted);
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
      showToast(`Gathered ${HERB_DEFINITIONS[herbId].name}`);
    },
    [showToast],
  );

  const handleBrewTea = useCallback(
    (teaId: TeaId) => {
      setProgress((prev) => {
        const res = brewTea(prev, teaId);
        if (!res.brewed) return prev;
        audioRef.current?.playBrewTeaChord();
        const recipe = TEA_RECIPES.find((r) => r.id === teaId);
        if (res.newlyUnlockedArtifact) {
          showToast(
            `Brewed ${recipe?.name} · Unlocked ${ARTIFACT_ITEMS[res.newlyUnlockedArtifact].name}`,
          );
        } else {
          showToast(`Steeped a fresh cup of ${recipe?.name}`);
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
          showToast(
            `Placed ${ARTIFACT_ITEMS[artifactId].name} at ${PLACEMENT_SLOT_LABELS[slotId]}`,
          );
        } else {
          showToast(`Cleared ${PLACEMENT_SLOT_LABELS[slotId]}`);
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
        showToast(`Purchased ${ARTIFACT_ITEMS[artifactId].name}`);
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
        showToast(`Sold ${HERB_DEFINITIONS[herbId].name} for +${res.earned} Coins`);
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
        const def = JOURNAL_TASKS.find((t) => t.id === taskId);
        showToast(`Completed ${def?.title} (+${res.reward} Coins)`);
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
            next === 'campfire'
              ? 'Warming up by the crackling campfire'
              : 'Watching golden hour from the cabin window bench',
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
    }),
    [handleGatherHerb, handleToggleRelax],
  );

  const modalOpen =
    kettleOpen ||
    placementSlotModal !== null ||
    storeOpen ||
    journalOpen ||
    phase === 'paused' ||
    phase === 'gameover';
  const filledSpots = getFilledSlotCount(progress);
  const claimableTasks = getClaimableTaskCount(progress);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1f1916]">
      <KettlehollowCanvas
        phase={phase}
        graphics={graphics}
        progress={progress}
        modalOpen={modalOpen}
        relaxSpot={relaxSpot}
        audio={audioRef.current}
        callbacks={canvasCallbacks}
        resetSignal={resetSignal}
        interactTriggerSignal={interactSignal}
      />

      {/* TITLE SCREEN OVERLAY */}
      {phase === 'title' && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(24, 17, 12, 0.72) 0%, rgba(24, 17, 12, 0.36) 38%, rgba(24, 17, 12, 0) 68%)',
          }}
        >
          <div className="my-auto max-w-md space-y-6 pointer-events-auto">
            <KettlehollowTitleLockup />

            <p className="max-w-sm text-sm leading-relaxed text-[#fff2df] hud-text-shadow">
              Gather wild herbs across the sunlit clearing, steep soothing teas, trade at the market stall, and decorate your cabin grounds.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="rounded-lg bg-[#e6a845] px-6 py-3 text-sm font-semibold text-[#1a110b] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#f2ba5e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
              >
                Enter Clearing
              </button>
              <button
                type="button"
                onClick={() => setTitleSettingsOpen(true)}
                className="rounded-lg border border-[#f5dfc0]/45 bg-[#241b15]/85 px-4 py-3 text-xs font-semibold text-[#fff2df] transition-colors hover:bg-[#32251d]"
              >
                Settings
              </button>
            </div>
          </div>

          <div className="text-xs font-medium tracking-wide text-[#f7ead8] hud-text-shadow">
            WASD Move · Drag Look · Space Hop · E Interact · B Store · J Journal · Esc Pause
          </div>
        </div>
      )}

      {/* ACTIVE GAMEPLAY HUD (>= 85% unobstructed center playfield, zero backdrop-blur) */}
      {phase === 'playing' && (
        <div className="fixed inset-0 z-10 pointer-events-none">
          {/* Top-Left Satchel, Coins & Milestone Progress */}
          <div className="absolute left-5 top-5 flex flex-col gap-2">
            <div className="rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 px-4 py-2.5 shadow-md">
              <div className="flex items-center gap-4">
                {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => (
                  <div
                    key={herbId}
                    className="flex items-center gap-1.5"
                    title={HERB_DEFINITIONS[herbId].name}
                  >
                    <HerbIcon herbId={herbId} className="h-4 w-4" />
                    <span
                      data-testid={`herb-count-${herbId}`}
                      className="font-mono text-sm font-semibold tabular-nums text-[#fff3e2]"
                    >
                      {progress.herbs[herbId]}
                    </span>
                  </div>
                ))}
                <div
                  className="flex items-center gap-1.5 border-l border-[#8e6e53]/35 pl-3 text-[#f4c95d]"
                  title="Acorn Coins"
                >
                  <Coins className="h-4 w-4" />
                  <span
                    data-testid="coin-balance"
                    className="font-mono text-sm font-semibold tabular-nums"
                  >
                    {progress.coins}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-[#d4bfa9]">
                <span className="tabular-nums">Teas {progress.brewedTeas.length}/3</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Artifacts {filledSpots}/6</span>
              </div>
            </div>

            {toastText && (
              <div
                role="status"
                className="rounded-lg border border-[#e6a845]/45 bg-[#261b14]/92 px-3.5 py-2 text-xs font-medium text-[#ffe6be] shadow-md"
              >
                {toastText}
              </div>
            )}
          </div>

          {/* Top-Right Compact Utility Icon Buttons */}
          <div className="absolute right-5 top-5 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-journal-btn"
              aria-label="Task Journal (J)"
              onClick={(e) => {
                e.currentTarget.blur();
                setStoreOpen(false);
                setJournalOpen(true);
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
            >
              <BookOpen className="h-4 w-4" />
              {claimableTasks > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#e6a845] px-1 font-mono text-[10px] font-bold tabular-nums text-[#1a110b]">
                  {claimableTasks}
                </span>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-store-btn"
              aria-label="Woodland Store (B)"
              onClick={(e) => {
                e.currentTarget.blur();
                setJournalOpen(false);
                setStoreOpen(true);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
            >
              <ShoppingBag className="h-4 w-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                const nextMuted = audioRef.current?.toggleMute() ?? false;
                setMuted(nextMuted);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Graphics settings and scene guide"
              onClick={(e) => {
                e.currentTarget.blur();
                setPhase('paused');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                setPhase('paused');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom-Center Contextual Interact Prompt or Relax Banner */}
          {relaxSpot && !modalOpen && (
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                onClick={() => setRelaxSpot(null)}
                className="rounded-lg border border-[#e6a845]/55 bg-[#221914]/92 px-5 py-2.5 text-xs font-semibold text-[#ffdf9e] shadow-lg transition-colors hover:bg-[#32251d]"
              >
                {relaxSpot === 'campfire'
                  ? 'Relaxing by the Campfire · Press Esc or Click to Stand'
                  : 'Resting on Window Bench · Press Esc or Click to Stand'}
              </button>
            </div>
          )}

          {!relaxSpot && activePrompt && !modalOpen && (
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                data-testid="interact-prompt"
                onClick={() => setInteractSignal((n) => n + 1)}
                className="flex items-center gap-2.5 rounded-lg border border-[#e6a845]/60 bg-[#221914]/92 px-4 py-2.5 text-xs font-semibold text-[#fff3e2] shadow-lg transition-colors hover:bg-[#32251d]"
              >
                <span className="rounded bg-[#e6a845] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#1a110b]">
                  E
                </span>
                <span>{activePrompt.actionLabel}</span>
                <span className="text-[#cbb8a3]">· {activePrompt.title}</span>
              </button>
            </div>
          )}
        </div>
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
          onResume={() => {
            if (phase === 'paused') setPhase('playing');
            else setTitleSettingsOpen(false);
          }}
          onRestart={restartGame}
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

      {/* COZY MILESTONE COMPLETE MODAL */}
      {phase === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/75 p-4 pointer-events-auto">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cozy Evening Complete"
            className="w-full max-w-md rounded-xl border border-[#e6a845]/45 bg-[#241b15] p-6 text-[#f7efe4] shadow-2xl"
          >
            <h2
              className="text-2xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              A Warm Sanctuary at Dusk
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#d4c2ae]">
              You steeped every woodland tea blend and adorned your cabin grounds with curated artifacts. Keep wandering beside the fire, or begin a fresh afternoon.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
                <div className="font-mono text-xl font-semibold tabular-nums text-[#f4c95d]">
                  {progress.brewedTeas.length}/3
                </div>
                <div className="mt-0.5 text-[11px] text-[#b7a38f]">Teas Brewed</div>
              </div>
              <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
                <div className="font-mono text-xl font-semibold tabular-nums text-[#9ec78d]">
                  {filledSpots}/6
                </div>
                <div className="mt-0.5 text-[11px] text-[#b7a38f]">Artifacts Placed</div>
              </div>
              <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
                <div className="font-mono text-xl font-semibold tabular-nums text-[#e6a845]">
                  {progress.coins}
                </div>
                <div className="mt-0.5 text-[11px] text-[#b7a38f]">Acorn Coins</div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] hover:bg-[#32261e]"
              >
                Keep Wandering
              </button>
              <button
                type="button"
                data-start="true"
                onClick={restartGame}
                className="rounded-lg bg-[#e6a845] px-5 py-2 text-xs font-semibold text-[#1a110b] hover:bg-[#f2ba5e]"
              >
                New Afternoon
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
