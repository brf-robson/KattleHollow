import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSaveScheduler, type SaveScheduler } from './game/saveScheduler';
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
  UpgradeId,
  VisitorId,
} from './game/types';
import { QUALITY_PRESETS, autoGraphics, loadGraphics, saveGraphics } from './game/graphics';
import { batterySaverActive } from './game/frameBudget';
import { escapeFreesMouse, isMouseCaptured, releaseMouse } from './game/pointerCapture';
import type { QualityTier } from './game/autoQuality';
import {
  TEA_RECIPES,
  brewExperiment,
  brewTea,
  buyArtifact,
  checkMilestones,
  pickVisitor,
  serveVisitor,
  setArtifactVariant,
  claimJournalTask,
  createInitialProgress,
  gatherHerb,
  getClaimableTaskCount,
  getFilledSlotCount,
  isFreshProgress,
  loadProgress,
  exportSaveFile,
  parseSaveFile,
  saveFileName,
  saveProgress,
  placeArtifact,
  recordRelaxMoment,
  sellHerb,
  sellTea,
  buyUpgrade,
  buyDye,
  buyHat,
  dyePart,
  wearHat,
  advanceWorld,
  sleepInBed,
  buySeed,
  harvestGarden,
  plantSeed,
  JOURNAL_TASKS,
} from './game/cozyLoop';
import { minutesPerRealSecond, seasonOfDay } from './game/worldTime';
import { RELAX_TIME_MULTIPLIER } from './data/seasons';
import { GardenModal } from './components/GardenModal';
import { WardrobeModal } from './components/WardrobeModal';
import { DEFAULT_OUTFIT, type DyeId, type HatId, type OutfitPart } from './data/wardrobe';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import type { PhotoModeState } from './components/GameCanvas';
import type { StoreTab } from './components/StoreModal';
import { CozyAudioEngine } from './game/audio';
import { GameCanvas } from './components/GameCanvas';
import { GameHud } from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { useTouchDetected } from './hooks/useTouchDetected';
import { shouldShowTouchControls } from './game/touchInput';
import { MilestoneModal } from './components/MilestoneModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useI18n } from './i18n';
import { loadPreferences, savePreferences, type PlayerPreferences } from './game/preferences';
import { getTutorialStep } from './game/tutorial';
import { SettingsModal } from './components/SettingsModal';
import { ArtifactPlacementModal, KettleModal, VisitorModal } from './components/CraftModals';
import { VISITOR_DELAY_SECONDS, VISITOR_FIRST_DELAY_SECONDS } from './data/visitors';
import type { MILESTONES } from './data/milestones';
import { StoreModal } from './components/StoreModal';
import { JournalModal } from './components/JournalModal';
import { FpsCounter } from './components/FpsCounter';
import { useGamepad, type PadContext } from './hooks/useGamepad';
import { onOfflineReady } from './game/pwa';
import { DevMenu } from './components/DevMenu';
import {
  INFINITE_COINS,
  devTuning,
  initDevMode,
  loadDevSettings,
  saveDevSettings,
  turnDevModeOff,
  type DevSettings,
} from './game/devMode';

function devToastText(lang: string, kind: 'on' | 'off'): string {
  if (lang === 'pt-BR') return kind === 'on' ? 'Modo dev ligado: toque em DEV ou aperte F9' : 'Modo dev desligado';
  return kind === 'on' ? 'Dev mode on: tap DEV or press F9' : 'Dev mode off';
}

export default function App() {
  const initialAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [phase, setPhase] = useState<GamePhase>(initialAutostart ? 'playing' : 'title');
  const [graphics, setGraphics] = useState<GraphicsSettings>(loadGraphics);
  useEffect(() => saveGraphics(graphics), [graphics]);
  const [preferences, setPreferences] = useState<PlayerPreferences>(loadPreferences);
  const touchDetected = useTouchDetected();
  const touchDetectedRef = useRef(touchDetected);
  touchDetectedRef.current = touchDetected;
  const [progress, setProgress] = useState<CozyProgressState>(loadProgress);
  // The clock changes progress every second: write the save at most every few
  // seconds, and right away when the tab is hidden or closed.
  const saverRef = useRef<SaveScheduler<CozyProgressState> | null>(null);
  saverRef.current ??= createSaveScheduler(saveProgress);
  useEffect(() => saverRef.current!.schedule(progress), [progress]);
  useEffect(() => {
    const flush = () => saverRef.current!.flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, []);
  const [activePrompt, setActivePrompt] = useState<ActivePrompt | null>(null);
  // Secret dev mode (#dev=passphrase in the address, see game/devMode.ts).
  const [devInit] = useState(initDevMode);
  const [devActive, setDevActive] = useState(devInit.active);
  const [devOpen, setDevOpen] = useState(false);
  const [devSettings, setDevSettings] = useState<DevSettings>(loadDevSettings);
  const [kettleOpen, setKettleOpen] = useState(false);
  const [placementSlotModal, setPlacementSlotModal] = useState<PlacementSlotId | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [storeTab, setStoreTab] = useState<StoreTab>('buy');
  const [gardenOpen, setGardenOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  /** The screen fades to dark while the player sleeps in the bedroom (v0.6.0). */
  const [sleeping, setSleeping] = useState(false);
  const sleepingRef = useRef(false);
  const [photo, setPhoto] = useState<PhotoModeState>({ active: false, minuteOverride: null, hidePlayer: false });
  const [photoUiHidden, setPhotoUiHidden] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [photoCaptureSignal, setPhotoCaptureSignal] = useState(0);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalTab, setJournalTab] = useState<'tasks' | 'album'>('tasks');
  // Phase 4.5 controls: hide the screen info, track a journal task, repeat the last tea
  const [hudHidden, setHudHidden] = useState(false);
  const [trackedTask, setTrackedTask] = useState<JournalTaskId | null>(null);
  const [lastTea, setLastTea] = useState<TeaId | null>(null);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [relaxSpot, setRelaxSpot] = useState<'campfire' | 'window' | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [interactSignal, setInteractSignal] = useState(0);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  /** A save file the player picked, waiting for "replace and load". */
  const [pendingImport, setPendingImport] = useState<CozyProgressState | null>(null);
  const [drink, setDrink] = useState({ signal: 0, colorCss: '#d8a14a' });
  const [visitorOpen, setVisitorOpen] = useState(false);
  const [milestoneKind, setMilestoneKind] = useState<keyof typeof MILESTONES>('cabin');
  const lastVisitorRef = useRef<VisitorId | null>(null);
  const visitorsSeenRef = useRef(0);

  // Handlers read text through a ref so that switching language does not
  // recreate the callbacks handed to the 3D canvas.
  const { t, lang } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const langRef = useRef(lang);
  langRef.current = lang;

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
      preferences.musicVolume,
    );
  }, [preferences]);

  const showToast = useCallback((msg: string, durationMs = 3200) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, durationMs);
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
    setVisitorOpen(false);
    setPlacementSlotModal(null);
    setStoreOpen(false);
    setJournalOpen(false);
    setGardenOpen(false);
    setWardrobeOpen(false);
    setPhoto((p) => ({ ...p, active: false, minuteOverride: null }));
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
    setVisitorOpen(false);
    setPlacementSlotModal(null);
    setStoreOpen(false);
    setJournalOpen(false);
    setGardenOpen(false);
    setWardrobeOpen(false);
    setPhoto((p) => ({ ...p, active: false, minuteOverride: null }));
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

  const enterPhotoMode = useCallback(() => {
    setRelaxSpot(null);
    setPhotoUiHidden(false);
    setPhoto((p) => ({ ...p, active: true, minuteOverride: null }));
    setPreferences((p) => (p.photoTried ? p : { ...p, photoTried: true }));
    setPhase('playing');
  }, []);

  const exitPhotoMode = useCallback(() => {
    setPhoto((p) => ({ ...p, active: false, minuteOverride: null }));
  }, []);

  // Mouse capture: a short hint until the first capture, then a brief "Esc frees it" each time.
  const [mouseCaptured, setMouseCaptured] = useState(false);
  const [mouseEverCaptured, setMouseEverCaptured] = useState(false);
  const [releaseHintVisible, setReleaseHintVisible] = useState(false);
  const releaseHintTimer = useRef<number | undefined>(undefined);
  const handleMouseCaptureChange = useCallback((captured: boolean) => {
    setMouseCaptured(captured);
    window.clearTimeout(releaseHintTimer.current);
    setReleaseHintVisible(captured);
    if (captured) {
      setMouseEverCaptured(true);
      releaseHintTimer.current = window.setTimeout(() => setReleaseHintVisible(false), 2600);
    }
  }, []);

  const handlePhotoCaptured = useCallback(
    (blob: Blob | null) => {
      if (!blob) {
        showToast(tRef.current.toasts.photoFailed);
        return;
      }
      const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      const name = `kattlehollow-${stamp}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      // On phones the share sheet is the way to keep a picture (iOS ignores downloads).
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (touchDetectedRef.current && nav.canShare?.({ files: [file] })) {
        navigator.share({ files: [file] }).then(
          () => showToast(tRef.current.toasts.photoReady),
          () => undefined,
        );
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(tRef.current.toasts.photoSaved);
    },
    [showToast],
  );

  const capturePhoto = useCallback(() => {
    audioRef.current?.playPlaceDecor();
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 180);
    setPhotoCaptureSignal((n) => n + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmNewGame || pendingImport || devOpen) return;
      if (e.code === 'F9' && devActive && phase === 'playing' && !photo.active) {
        e.preventDefault();
        setDevOpen(true);
        return;
      }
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

      // The Esc that gives the mouse back only does that, it does not pause.
      if (e.code === 'Escape' && escapeFreesMouse(isMouseCaptured())) {
        releaseMouse();
        return;
      }

      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }

      if (photo.active) {
        if (e.code === 'Escape' || e.code === 'KeyC') exitPhotoMode();
        else if (e.code === 'KeyH') setPhotoUiHidden((h) => !h);
        return;
      }

      if (phase === 'playing' && !kettleOpen && !placementSlotModal && !visitorOpen && !gardenOpen && !wardrobeOpen) {
        if (e.code === 'KeyC' && !storeOpen && !journalOpen) {
          enterPhotoMode();
          return;
        }
        if (e.code === 'KeyB') {
          setJournalOpen(false);
          setStoreOpen((open) => !open);
          return;
        }
        if (e.code === 'KeyJ') {
          setStoreOpen(false);
          setJournalTab('tasks');
          setJournalOpen((open) => !open);
          return;
        }
        if (e.code === 'KeyL') {
          setStoreOpen(false);
          setJournalTab('album');
          setJournalOpen((open) => !open);
          return;
        }
        if (!storeOpen && !journalOpen) {
          if (e.code === 'KeyH') {
            setHudHidden((h) => {
              if (!h) showToast(tRef.current.toasts.hudHidden, 3500);
              return !h;
            });
            return;
          }
          if (e.code === 'KeyT') {
            const open = JOURNAL_TASKS.filter((task) => !progress.claimedTasks.includes(task.id)).map((task) => task.id);
            const at = trackedTask ? open.indexOf(trackedTask) : -1;
            const next = open.length === 0 ? null : at + 1 < open.length ? open[at + 1] : null;
            setTrackedTask(next);
            setHudHidden(false);
            const tx = tRef.current;
            showToast(next ? tx.toasts.tracking(tx.tasks[next].title) : open.length ? tx.toasts.trackingOff : tx.toasts.trackingNone);
            return;
          }
        }
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (kettleOpen) {
          setKettleOpen(false);
          return;
        }
        if (visitorOpen) {
          setVisitorOpen(false);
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
        if (gardenOpen) {
          setGardenOpen(false);
          return;
        }
        if (wardrobeOpen) {
          setWardrobeOpen(false);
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
    pendingImport,
    devOpen,
    devActive,
    toggleMute,
    phase,
    titleSettingsOpen,
    kettleOpen,
    visitorOpen,
    placementSlotModal,
    storeOpen,
    journalOpen,
    gardenOpen,
    wardrobeOpen,
    photo.active,
    relaxSpot,
    startGame,
    enterPhotoMode,
    exitPhotoMode,
    trackedTask,
    progress.claimedTasks,
    showToast,
  ]);

  /** Sets the milestone flag and opens its screen, if this change reached one. */
  const withMilestone = useCallback((state: CozyProgressState): CozyProgressState => {
    const res = checkMilestones(state);
    if (res.reached) {
      const kind = res.reached;
      setKettleOpen(false);
      setVisitorOpen(false);
      window.setTimeout(() => {
        setMilestoneKind(kind);
        setPhase('gameover');
      }, 450);
    }
    return res.next;
  }, []);

  // A visitor shows up a while after the last one left (only during play, once a tea is known).
  useEffect(() => {
    if (phase !== 'playing' || progress.visitor || progress.brewedTeas.length === 0) return;
    const delay = visitorsSeenRef.current === 0 && progress.visitorsServed === 0 ? VISITOR_FIRST_DELAY_SECONDS : VISITOR_DELAY_SECONDS;
    const timer = window.setTimeout(() => {
      setProgress((prev) => {
        if (prev.visitor) return prev;
        const request = pickVisitor(prev, Math.random, lastVisitorRef.current);
        if (!request) return prev;
        lastVisitorRef.current = request.id;
        visitorsSeenRef.current += 1;
        showToast(tRef.current.toasts.visitorArrived(tRef.current.visitors[request.id].name));
        audioRef.current?.playCoinChime();
        return { ...prev, visitor: request };
      });
    }, delay * 1000);
    return () => window.clearTimeout(timer);
  }, [phase, progress.visitor, progress.brewedTeas.length, progress.visitorsServed, showToast]);

  // The clock: runs once a second while playing with nothing open (faster while resting).
  useEffect(() => {
    if (phase !== 'playing' || photo.active) return;
    if (kettleOpen || visitorOpen || placementSlotModal || storeOpen || journalOpen || gardenOpen || wardrobeOpen || devOpen || confirmNewGame || pendingImport) return;
    const perSecond = minutesPerRealSecond(preferences.timeFlow) * (relaxSpot ? RELAX_TIME_MULTIPLIER : 1);
    if (perSecond <= 0) return;
    const timer = window.setInterval(() => setProgress((prev) => advanceWorld(prev, perSecond)), 1000);
    return () => window.clearInterval(timer);
  }, [
    phase,
    photo.active,
    kettleOpen,
    visitorOpen,
    placementSlotModal,
    storeOpen,
    journalOpen,
    gardenOpen,
    wardrobeOpen,
    devOpen,
    confirmNewGame,
    pendingImport,
    preferences.timeFlow,
    relaxSpot,
  ]);

  // A new season gets a little note.
  const season = seasonOfDay(progress.clock.day);
  const lastSeasonRef = useRef(season);
  useEffect(() => {
    if (lastSeasonRef.current === season) return;
    lastSeasonRef.current = season;
    if (phase === 'playing') showToast(tRef.current.toasts.seasonArrived(tRef.current.seasons[season]), 4500);
  }, [season, phase, showToast]);

  const handleBuySeed = useCallback(
    (herbId: HerbId) => {
      setProgress((prev) => {
        const res = buySeed(prev, herbId);
        if (!res.purchased) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.seedBought(tRef.current.herbs[herbId].name));
        return res.next;
      });
    },
    [showToast],
  );

  const handlePlant = useCallback(
    (plot: number, herbId: HerbId) => {
      setProgress((prev) => {
        const res = plantSeed(prev, plot, herbId);
        if (!res.planted) return prev;
        audioRef.current?.playPlaceDecor();
        showToast(tRef.current.toasts.planted(tRef.current.herbs[herbId].name));
        return res.next;
      });
    },
    [showToast],
  );

  const handleHarvestGarden = useCallback(() => {
    setProgress((prev) => {
      const res = harvestGarden(prev);
      if (res.count === 0) return prev;
      const tx = tRef.current;
      const list = (Object.entries(res.harvested) as [HerbId, number][])
        .map(([h, n]) => `${n} ${tx.herbs[h].short}`)
        .join(', ');
      showToast(tx.toasts.harvested(list));
      return res.next;
    });
  }, [showToast]);

  const handleServeVisitor = useCallback(() => {
    setProgress((prev) => {
      const res = serveVisitor(prev);
      if (!res.served || !prev.visitor) return prev;
      audioRef.current?.playBrewTeaChord();
      const tx = tRef.current;
      const name = tx.visitors[prev.visitor.id].name;
      showToast(
        res.gift ? tx.toasts.visitorGift(name, tx.artifacts[res.gift].name) : tx.toasts.served(name, res.reward),
      );
      setVisitorOpen(false);
      return withMilestone(res.next);
    });
  }, [showToast, withMilestone]);

  const handleSetVariant = useCallback((artifactId: ArtifactId, variant: number) => {
    setProgress((prev) => setArtifactVariant(prev, artifactId, variant));
  }, []);

  const handleBrewMix = useCallback(
    (mix: HerbId[]) => {
      setProgress((prev) => {
        const res = brewExperiment(prev, mix);
        if (!res.brewed || !res.teaId) {
          showToast(tRef.current.toasts.noMatch);
          return prev;
        }
        audioRef.current?.playBrewTeaChord();
        const cupColor = TEA_RECIPES.find((r) => r.id === res.teaId)?.cupColorCss ?? '#d8a14a';
        setKettleOpen(false);
        setDrink((d) => ({ signal: d.signal + 1, colorCss: cupColor }));
        const tx = tRef.current;
        const teaName = tx.teas[res.teaId].name;
        if (res.discovered && res.newlyUnlockedArtifact) {
          showToast(tx.toasts.discovered(teaName, tx.artifacts[res.newlyUnlockedArtifact].name));
        } else if (res.newlyUnlockedArtifact) {
          showToast(tx.toasts.brewedUnlocked(teaName, tx.artifacts[res.newlyUnlockedArtifact].name));
        } else {
          showToast(tx.toasts.brewedAgain(teaName));
        }
        return withMilestone(res.next);
      });
    },
    [showToast, withMilestone],
  );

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
        setLastTea(teaId);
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
        return withMilestone(res.next);
      });
    },
    [showToast, withMilestone],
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
        return withMilestone(next);
      });
    },
    [showToast, withMilestone],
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

  const toastSale = useCallback(
    (name: string, res: { earned: number; amount: number; filledOrder: boolean }, one: (n: string, c: number) => string) => {
      const tx = tRef.current;
      if (res.filledOrder) showToast(tx.toasts.orderFilled(res.earned));
      else if (res.amount > 1) showToast(tx.toasts.soldMany(res.amount, name, res.earned));
      else showToast(one(name, res.earned));
    },
    [showToast],
  );

  const handleSellHerb = useCallback(
    (herbId: HerbId, count: number) => {
      setProgress((prev) => {
        const res = sellHerb(prev, herbId, count);
        if (!res.sold) return prev;
        audioRef.current?.playCoinChime();
        toastSale(tRef.current.herbs[herbId].name, res, tRef.current.toasts.sold);
        return res.next;
      });
    },
    [toastSale],
  );

  const handleSellTea = useCallback(
    (teaId: TeaId, count: number) => {
      setProgress((prev) => {
        const res = sellTea(prev, teaId, count);
        if (!res.sold) return prev;
        audioRef.current?.playCoinChime();
        toastSale(tRef.current.teas[teaId].name, res, tRef.current.toasts.teaSold);
        return res.next;
      });
    },
    [toastSale],
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      setProgress((prev) => {
        const res = buyUpgrade(prev, upgradeId);
        if (!res.purchased) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.upgradeBought(tRef.current.upgrades[upgradeId].name));
        return res.next;
      });
    },
    [showToast],
  );

  const handleBuyHat = useCallback(
    (hatId: HatId) => {
      setProgress((prev) => {
        const res = buyHat(prev, hatId);
        if (!res.purchased) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.clothingBought(tRef.current.wardrobe.hats[hatId]));
        return res.next;
      });
    },
    [showToast],
  );

  const handleBuyDye = useCallback(
    (dyeId: DyeId) => {
      setProgress((prev) => {
        const res = buyDye(prev, dyeId);
        if (!res.purchased) return prev;
        audioRef.current?.playCoinChime();
        showToast(tRef.current.toasts.clothingBought(tRef.current.wardrobe.dyes[dyeId]));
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

  // --- Save file export / import -------------------------------------------
  const handleExportSave = useCallback(() => {
    const name = saveFileName();
    const blob = new Blob([exportSaveFile(progress)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    // On phones the share sheet is how a file is kept (iOS ignores downloads).
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (touchDetectedRef.current && nav.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] }).then(
        () => showToast(tRef.current.toasts.saveExported),
        () => undefined,
      );
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(tRef.current.toasts.saveExported);
  }, [progress, showToast]);

  const handleImportSave = useCallback(
    (file: File) => {
      file.text().then(
        (text) => {
          const state = parseSaveFile(text);
          if (state) setPendingImport(state);
          else showToast(tRef.current.toasts.saveImportFailed, 4500);
        },
        () => showToast(tRef.current.toasts.saveImportFailed, 4500),
      );
    },
    [showToast],
  );

  const applyImport = useCallback(
    (state: CozyProgressState) => {
      setPendingImport(null);
      setProgress(state);
      setActivePrompt(null);
      setKettleOpen(false);
      setVisitorOpen(false);
      setPlacementSlotModal(null);
      setStoreOpen(false);
      setJournalOpen(false);
      setGardenOpen(false);
      setWardrobeOpen(false);
      setRelaxSpot(null);
      setPhoto((p) => ({ ...p, active: false, minuteOverride: null }));
      setResetSignal((n) => n + 1);
      setTitleSettingsOpen(false);
      setPhase((p) => (p === 'title' ? 'title' : 'playing'));
      showToast(tRef.current.toasts.saveImported);
    },
    [showToast],
  );

  // The first time the game is fully cached, say it now plays offline.
  useEffect(() => onOfflineReady(() => showToast(tRef.current.toasts.offlineReady)), [showToast]);

  // --- Game controller ------------------------------------------------------
  const padStateRef = useRef({ phase, photoActive: photo.active, relaxing: relaxSpot !== null });
  padStateRef.current = { phase, photoActive: photo.active, relaxing: relaxSpot !== null };
  const padInUse = useGamepad({
    context: (): PadContext => {
      const st = padStateRef.current;
      if (st.phase === 'title') return 'title';
      if (st.phase !== 'playing') return 'none';
      return st.photoActive ? 'photo' : 'play';
    },
    relaxing: () => padStateRef.current.relaxing,
    onCapturePhoto: () => capturePhoto(),
  });
  const [padConnected, setPadConnected] = useState(false);
  useEffect(() => {
    const update = (e: Event) => {
      const any = Array.from(navigator.getGamepads?.() ?? []).some((p) => p && p.connected);
      setPadConnected(any);
      if (e.type === 'gamepadconnected') showToast(tRef.current.toasts.gamepadConnected);
    };
    window.addEventListener('gamepadconnected', update);
    window.addEventListener('gamepaddisconnected', update);
    return () => {
      window.removeEventListener('gamepadconnected', update);
      window.removeEventListener('gamepaddisconnected', update);
    };
  }, [showToast]);

  // Dev mode: say so when the link turned it on or off, and apply the menu's live settings.
  useEffect(() => {
    if (devInit.result === 'on' || devInit.result === 'off') showToast(devToastText(langRef.current, devInit.result), 5000);
  }, [devInit, showToast]);
  useEffect(() => {
    saveDevSettings(devSettings);
    devTuning.speed = devActive ? devSettings.speed : 1;
    devTuning.weather = devActive ? devSettings.weather : null;
  }, [devActive, devSettings]);
  useEffect(() => {
    if (devActive && devSettings.infiniteCoins && progress.coins < INFINITE_COINS) {
      setProgress((prev) => ({ ...prev, coins: INFINITE_COINS }));
    }
  }, [devActive, devSettings.infiniteCoins, progress.coins]);
  const summonVisitor = useCallback(() => {
    setProgress((prev) => {
      const request = pickVisitor({ ...prev, visitor: null }, Math.random, lastVisitorRef.current);
      if (!request) return prev;
      lastVisitorRef.current = request.id;
      visitorsSeenRef.current += 1;
      showToast(tRef.current.toasts.visitorArrived(tRef.current.visitors[request.id].name));
      return { ...prev, visitor: request };
    });
  }, [showToast]);

  const canvasCallbacks = useMemo(
    () => ({
      onPromptChange: setActivePrompt,
      onGatherHerb: handleGatherHerb,
      onOpenKettle: () => setKettleOpen(true),
      onOpenPlacementSlot: (slotId: PlacementSlotId) => setPlacementSlotModal(slotId),
      onOpenStore: () => setStoreOpen(true),
      onToggleRelax: handleToggleRelax,
      onOpenVisitor: () => setVisitorOpen(true),
      onBrambles: () => showToast(tRef.current.toasts.brambles),
      onBedroomLocked: () => {
        showToast(tRef.current.toasts.bedroomLocked);
        setStoreTab('upgrades');
        setStoreOpen(true);
      },
      onOpenGarden: () => setGardenOpen(true),
      onOpenWardrobe: () => setWardrobeOpen(true),
      onSleep: (kind: 'sleep' | 'nap') => {
        if (sleepingRef.current) return;
        sleepingRef.current = true;
        setSleeping(true);
        audioRef.current?.playRelaxSwell();
        window.setTimeout(() => {
          setProgress((prev) => sleepInBed(prev, kind));
          showToast(kind === 'sleep' ? tRef.current.toasts.sleptTillMorning : tRef.current.toasts.nappedTillEvening);
        }, 900);
        window.setTimeout(() => {
          sleepingRef.current = false;
          setSleeping(false);
        }, 1900);
      },
      onHarvestGarden: handleHarvestGarden,
      onPhotoCaptured: handlePhotoCaptured,
      onMouseCaptureChange: handleMouseCaptureChange,
      // Ignore a late change if the player picked a fixed preset meanwhile.
      onAutoQualityChange: (tier: QualityTier) =>
        setGraphics((current) => (current.presetName === 'auto' ? autoGraphics(tier) : current)),
      onGraphicsLost: () => {
        // The phone ran out of graphics memory: come back on the lightest look.
        setGraphics((current) => (current.presetName === 'auto' ? autoGraphics('low') : QUALITY_PRESETS.low));
        showToast(tRef.current.toasts.graphicsLost, 6000);
      },
    }),
    [handleGatherHerb, handleToggleRelax, showToast, handleHarvestGarden, handlePhotoCaptured, handleMouseCaptureChange],
  );

  const modalOpen =
    kettleOpen ||
    visitorOpen ||
    placementSlotModal !== null ||
    storeOpen ||
    journalOpen ||
    gardenOpen ||
    wardrobeOpen ||
    devOpen ||
    phase === 'paused' ||
    phase === 'gameover' ||
    confirmNewGame ||
    pendingImport !== null;
  const filledSpots = getFilledSlotCount(progress);
  const claimableTasks = getClaimableTaskCount(progress);
  const hasProgress = !isFreshProgress(progress);
  const touchMode = shouldShowTouchControls(preferences.touchControls, touchDetected);
  const batterySaver = batterySaverActive(preferences.batterySaver, touchDetected);
  const cameraHint: 'capture' | 'release' | null =
    !preferences.mouseCapture || touchMode || padInUse || modalOpen || photo.active || phase !== 'playing'
      ? null
      : mouseCaptured
        ? releaseHintVisible
          ? 'release'
          : null
        : mouseEverCaptured
          ? null
          : 'capture';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1f1916]">
      {preferences.showFps && <FpsCounter />}
      <div
        aria-hidden="true"
        data-testid="sleep-fade"
        className={`pointer-events-none fixed inset-0 z-40 bg-[#0d0a08] transition-opacity duration-700 ${sleeping ? 'opacity-100' : 'opacity-0'}`}
      />
      <GameCanvas
        phase={phase}
        graphics={graphics}
        batterySaver={batterySaver}
        preferences={preferences}
        progress={progress}
        modalOpen={modalOpen}
        relaxSpot={relaxSpot}
        audio={audioRef.current}
        callbacks={canvasCallbacks}
        resetSignal={resetSignal}
        interactTriggerSignal={interactSignal}
        drink={drink}
        photo={photo}
        photoCaptureSignal={photoCaptureSignal}
      />

      {phase === 'title' && (
        <TitleScreen
          hasProgress={hasProgress}
          progress={progress}
          filledSpots={filledSpots}
          covered={titleSettingsOpen || confirmNewGame || pendingImport !== null}
          onStart={startGame}
          onNewGame={requestNewGame}
          onOpenSettings={() => setTitleSettingsOpen(true)}
          touchMode={touchMode}
          padMode={padInUse}
          onFeedbackBlocked={() => showToast(t.feedback.blocked, 7000)}
        />
      )}

      {phase === 'playing' && photo.active && (
        <PhotoModeOverlay
          photo={photo}
          clockMinute={progress.clock.minute}
          touchMode={touchMode}
          uiHidden={photoUiHidden}
          flash={photoFlash}
          onChange={setPhoto}
          onToggleUi={() => setPhotoUiHidden((h) => !h)}
          onCapture={capturePhoto}
          onExit={exitPhotoMode}
          padMode={padInUse}
        />
      )}

      {phase === 'playing' && !photo.active && (
        <GameHud
          hidden={hudHidden}
          collapsed={preferences.hudCollapsed}
          onToggleCollapsed={() => setPreferences((p) => ({ ...p, hudCollapsed: !p.hudCollapsed }))}
          trackedTask={trackedTask}
          progress={progress}
          filledSpots={filledSpots}
          claimableTasks={claimableTasks}
          toastText={toastText}
          muted={muted}
          modalOpen={modalOpen}
          relaxSpot={relaxSpot}
          activePrompt={activePrompt}
          tutorialStep={preferences.tutorialHidden ? null : getTutorialStep(progress, { photoTried: preferences.photoTried })}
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
          onPhotoMode={enterPhotoMode}
          onStandUp={() => setRelaxSpot(null)}
          onInteract={() => setInteractSignal((n) => n + 1)}
          touchMode={touchMode}
          padMode={padInUse}
          onFullscreenUnavailable={() => showToast(t.toasts.fullscreenUnavailable, 7000)}
          cameraHint={cameraHint}
        />
      )}

      {phase === 'playing' && touchMode && !modalOpen && !(photo.active && photoUiHidden) && (
        <TouchControls
          activePrompt={photo.active ? null : activePrompt}
          relaxing={!photo.active && relaxSpot !== null}
          onInteract={() => setInteractSignal((n) => n + 1)}
        />
      )}

      {/* KETTLE BREWING MODAL */}
      {phase === 'playing' && kettleOpen && (
        <KettleModal
          progress={progress}
          onBrew={handleBrewTea}
          onBrewMix={handleBrewMix}
          lastTea={lastTea}
          onClose={() => setKettleOpen(false)}
        />
      )}

      {phase === 'playing' && visitorOpen && progress.visitor && (
        <VisitorModal progress={progress} onServe={handleServeVisitor} onClose={() => setVisitorOpen(false)} />
      )}

      {/* ARTIFACT PLACEMENT MODAL (PORCH & YARD SLOTS) */}
      {phase === 'playing' && placementSlotModal && (
        <ArtifactPlacementModal
          slotId={placementSlotModal}
          progress={progress}
          onSelectArtifact={handleSelectArtifact}
          onSetVariant={handleSetVariant}
          onOpenStore={() => setStoreOpen(true)}
          onClose={() => setPlacementSlotModal(null)}
        />
      )}

      {/* WOODLAND MARKET STORE MODAL */}
      {phase === 'playing' && storeOpen && (
        <StoreModal
          progress={progress}
          initialTab={storeTab}
          onBuyArtifact={handleBuyArtifact}
          onSellHerb={handleSellHerb}
          onSellTea={handleSellTea}
          onBuyUpgrade={handleBuyUpgrade}
          onBuySeed={handleBuySeed}
          onBuyHat={handleBuyHat}
          onBuyDye={handleBuyDye}
          onClose={() => {
            setStoreOpen(false);
            setStoreTab('buy');
          }}
        />
      )}

      {phase === 'playing' && gardenOpen && !storeOpen && (
        <GardenModal
          progress={progress}
          timeFlow={preferences.timeFlow}
          onPlant={handlePlant}
          onHarvest={handleHarvestGarden}
          onBuySeeds={() => {
            setStoreTab('seeds');
            setStoreOpen(true);
          }}
          onClose={() => setGardenOpen(false)}
        />
      )}

      {phase === 'playing' && wardrobeOpen && !storeOpen && (
        <WardrobeModal
          progress={progress}
          onWearHat={(hat: HatId) => setProgress((prev) => wearHat(prev, hat))}
          onDye={(part: OutfitPart, dye: DyeId) => setProgress((prev) => dyePart(prev, part, dye))}
          onReset={() =>
            setProgress((prev) => ({ ...prev, outfit: { hat: DEFAULT_OUTFIT.hat, colors: { ...DEFAULT_OUTFIT.colors } } }))
          }
          onOpenStore={() => {
            setStoreTab('clothes');
            setStoreOpen(true);
          }}
          onClose={() => setWardrobeOpen(false)}
        />
      )}

      {/* COZY TASK JOURNAL MODAL */}
      {phase === 'playing' && journalOpen && (
        <JournalModal
          key={journalTab}
          initialTab={journalTab}
          progress={progress}
          onClaimTask={handleClaimTask}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {devActive && phase === 'playing' && !photo.active && !modalOpen && !hudHidden && (
        <button
          type="button"
          data-testid="dev-menu-button"
          onClick={() => setDevOpen(true)}
          title="Mod menu (F9)"
          className="fixed top-1/2 left-1 z-30 -translate-y-1/2 rounded-md border border-[#7fd1a8]/50 bg-[#1b211d]/80 px-1.5 py-1 text-[10px] font-bold tracking-wider text-[#a8e6c4] shadow pointer-events-auto hover:bg-[#26302a]"
        >
          DEV
        </button>
      )}

      {devActive && phase === 'playing' && devOpen && (
        <DevMenu
          progress={progress}
          onChange={(update) => setProgress(update)}
          settings={devSettings}
          onChangeSettings={setDevSettings}
          onSummonVisitor={summonVisitor}
          onResetSave={() => {
            setDevOpen(false);
            requestNewGame();
          }}
          onTurnOff={() => {
            turnDevModeOff();
            setDevOpen(false);
            setDevActive(false);
            showToast(devToastText(langRef.current, 'off'), 4500);
          }}
          onToast={(text) => showToast(text, 2200)}
          onClose={() => setDevOpen(false)}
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
          onPhotoMode={phase === 'paused' ? enterPhotoMode : undefined}
          onFeedbackBlocked={() => showToast(t.feedback.blocked, 7000)}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          padConnected={padConnected}
          onReturnTitle={() => {
            setGardenOpen(false);
            setWardrobeOpen(false);
            setRelaxSpot(null);
            setKettleOpen(false);
            setVisitorOpen(false);
            setPlacementSlotModal(null);
            setStoreOpen(false);
            setJournalOpen(false);
            setPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && (
        <MilestoneModal
          kind={milestoneKind}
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

      {/* Outside the play HUD (title, pause, photo mode) toasts still need a place to show. */}
      {toastText && !(phase === 'playing' && !photo.active) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 flex items-end justify-center px-4">
          <div
            role="status"
            data-testid="global-toast"
            className="max-w-md rounded-lg border border-[#e6a845]/45 bg-[#261b14]/95 px-3.5 py-2 text-xs font-medium text-[#ffe6be] shadow-md max-sm:text-[11px]"
          >
            {toastText}
          </div>
        </div>
      )}

      {pendingImport && (
        <ConfirmDialog
          title={t.confirmImport.title}
          message={t.confirmImport.message(pendingImport.brewedTeas.length, pendingImport.coins)}
          confirmLabel={t.confirmImport.confirm}
          cancelLabel={t.common.cancel}
          onConfirm={() => applyImport(pendingImport)}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </main>
  );
}
