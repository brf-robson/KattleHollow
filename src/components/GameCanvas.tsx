import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  ActivePrompt,
  CozyProgressState,
  GamePhase,
  GraphicsSettings,
  PlacementSlotId,
  PlayerMotionState,
} from '../game/types';
import {
  floorHeightAt,
  creekCenterX,
  DRINK_DURATION,
  upgradeColliders,
  WORLD_CIRCLE_COLLIDERS,
  decorColliders,
} from '../game/worldMath';
import { HERB_DEFINITIONS, hasUpgrade } from '../game/cozyLoop';
import { createPrecipitation } from '../game/precipitation';
import { HERB_RESPAWN_SECONDS } from '../data/world';
import { INTERIOR, INTERIOR_CAMERA, INTERIOR_SPAWN } from '../game/interior';
import type { PlayerPreferences } from '../game/preferences';
import { releaseMouse } from '../game/pointerCapture';
import { createProceduralTextures } from '../game/textures';
import { applyPlayerOutfit, applyPlayerPose, createPlayerRig } from '../game/playerRig';
import { PlayerAnimator, type AnimInput } from '../game/playerAnim';
import { CozyParticlePool } from '../game/particles';
import { buildCozyWorld } from '../game/worldBuilder';
import { FpsMeter, perfStats } from '../game/perfStats';
import { tierOf } from '../game/graphics';
import { AutoQualityController, type QualityTier } from '../game/autoQuality';
import { FrameLimiter, autoQualityOptionsFor, frameCapFor, playFpsCap } from '../game/frameBudget';
import type { CozyAudioEngine } from '../game/audio';
import { resetTouchMove } from '../game/touchInput';
import { CameraControls, followCameraTarget, wrapAngle } from '../game/scene/cameraRig';
import { attachCanvasInput } from '../game/scene/canvasInput';
import { createPhotoCamera } from '../game/scene/photoCamera';
import { stepPlayer } from '../game/scene/playerMotion';
import { findPrompt, updateHerbRings, type PromptWorld } from '../game/scene/prompts';
import { createWorldLook } from '../game/scene/worldLook';
import { createAmbientScene } from '../game/scene/ambient';
import { createRenderPipeline, type EffectiveGraphics } from '../game/scene/renderPipeline';
import { createGardenPlants, createPlacedDecor, createVisitorSpot } from '../game/scene/sceneProps';
import { installE2EHook } from '../game/e2eHook';
import { devSceneHooks, type TeleportSpot } from '../game/devMode';
import { POND } from '../data/upgrades';
import { BRIDGE, CREEK_NORTH_Z } from '../data/surfaces';

/*
 * The 3D scene. This component owns the WebGL renderer and the frame loop;
 * the pieces live in src/game/scene/:
 *   cameraRig     orbit camera angles, follow views (cabin, benches, wardrobe)
 *   canvasInput   keyboard, mouse, touch and wheel listeners
 *   playerMotion  walking, collisions, hopping and gravity
 *   prompts       the nearest thing the player can use
 *   worldLook     day and night, weather, seasons
 *   ambient       fire, smoke, fireflies, herbs, upgrades showing up
 *   sceneProps    decor on its spots, the visitor, garden plants
 *   photoCamera   photo mode's free camera
 *   renderPipeline post-processing and graphics settings
 */

export interface CanvasBridgeCallbacks {
  onPromptChange: (prompt: ActivePrompt | null) => void;
  onGatherHerb: (herbId: ActivePrompt['herbId']) => void;
  onOpenKettle: () => void;
  onOpenPlacementSlot: (slotId: PlacementSlotId) => void;
  onOpenStore: () => void;
  onToggleRelax: (spot: 'campfire' | 'window') => void;
  /** Talked to the visitor waiting by the path. */
  onOpenVisitor: () => void;
  /** Tried the closed bedroom door before the bedroom upgrade. */
  onBedroomLocked: () => void;
  /** Tried the brambles while the far bank is still closed. */
  onBrambles: () => void;
  /** Automatic quality picked a new tier. */
  onAutoQualityChange: (tier: QualityTier) => void;
  /** The browser took the graphics away (out of memory on a weak phone). */
  onGraphicsLost: () => void;
  /** At the garden bed with nothing ready: open it. */
  onOpenGarden: () => void;
  /** At the garden bed with grown plants: pick them. */
  onHarvestGarden: () => void;
  /** At the wardrobe in the cabin. */
  onOpenWardrobe: () => void;
  /** At the bed in the bedroom: sleep until morning (night) or nap until evening (day). */
  onSleep: (action: 'sleep' | 'nap') => void;
  /** Photo mode took a picture (null if the browser refused). */
  onPhotoCaptured: (photo: Blob | null) => void;
  /** The mouse was captured for the camera (true) or freed again (false). */
  onMouseCaptureChange: (captured: boolean) => void;
}

/** Photo mode: free camera around the character, HUD hidden by the app. */
export interface PhotoModeState {
  active: boolean;
  /** Minute of the day to show instead of the clock (view only), or null. */
  minuteOverride: number | null;
  hidePlayer: boolean;
}

interface GameCanvasProps {
  phase: GamePhase;
  preferences: PlayerPreferences;
  graphics: GraphicsSettings;
  /** Battery saver is on: lower frame cap and render resolution. */
  batterySaver: boolean;
  progress: CozyProgressState;
  modalOpen: boolean;
  relaxSpot: 'campfire' | 'window' | null;
  audio: CozyAudioEngine;
  callbacks: CanvasBridgeCallbacks;
  resetSignal: number;
  interactTriggerSignal: number;
  /** Increments after each brew; plays the drink animation in this cup colour. */
  drink: { signal: number; colorCss: string };
  photo: PhotoModeState;
  /** Increments to take a photo in photo mode. */
  photoCaptureSignal: number;
}

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function GameCanvas({
  phase,
  preferences,
  graphics,
  batterySaver,
  progress,
  modalOpen,
  relaxSpot,
  audio,
  callbacks,
  resetSignal,
  interactTriggerSignal,
  drink,
  photo,
  photoCaptureSignal,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  const graphicsRef = useRef<GraphicsSettings>(graphics);
  const progressRef = useRef<CozyProgressState>(progress);
  const modalOpenRef = useRef<boolean>(modalOpen);
  const relaxSpotRef = useRef<'campfire' | 'window' | null>(relaxSpot);
  const callbacksRef = useRef<CanvasBridgeCallbacks>(callbacks);
  const audioRef = useRef<CozyAudioEngine>(audio);
  const preferencesRef = useRef<PlayerPreferences>(preferences);
  preferencesRef.current = preferences;
  const photoRef = useRef<PhotoModeState>(photo);
  photoRef.current = photo;

  phaseRef.current = phase;
  graphicsRef.current = graphics;
  const batterySaverRef = useRef<boolean>(batterySaver);
  batterySaverRef.current = batterySaver;
  progressRef.current = progress;
  modalOpenRef.current = modalOpen;
  relaxSpotRef.current = relaxSpot;
  callbacksRef.current = callbacks;
  audioRef.current = audio;

  // Menus, pause, photo mode or turning the option off give the cursor back.
  useEffect(() => {
    if (modalOpen || phase !== 'playing' || photo.active || !preferences.mouseCapture) releaseMouse();
  }, [modalOpen, phase, photo.active, preferences.mouseCapture]);

  const syncArtifactsRef = useRef<(() => void) | null>(null);
  const syncVisitorRef = useRef<(() => void) | null>(null);
  const applyGraphicsRef = useRef<(() => void) | null>(null);
  const resetPlayerRef = useRef<(() => void) | null>(null);
  const triggerInteractRef = useRef<(() => void) | null>(null);
  const startDrinkRef = useRef<((colorCss: string) => void) | null>(null);
  const syncGardenRef = useRef<(() => void) | null>(null);
  const capturePhotoRef = useRef<(() => void) | null>(null);

  // Grow, plant or clear the plants in the garden bed
  useEffect(() => {
    syncGardenRef.current?.();
  }, [progress.garden]);

  useEffect(() => {
    if (photoCaptureSignal > 0) capturePhotoRef.current?.();
  }, [photoCaptureSignal]);

  // Sync 3D artifact meshes whenever placedArtifacts updates
  useEffect(() => {
    syncArtifactsRef.current?.();
  }, [progress.placedArtifacts, progress.artifactVariants]);

  // Show, swap or remove the waiting visitor
  useEffect(() => {
    syncVisitorRef.current?.();
  }, [progress.visitor]);

  // Apply graphics settings live without tearing down WebGL context
  useEffect(() => {
    applyGraphicsRef.current?.();
  }, [graphics, batterySaver]);

  // Reset player position on New Afternoon / Restart
  useEffect(() => {
    if (resetSignal > 0) {
      resetPlayerRef.current?.();
    }
  }, [resetSignal]);

  // Sip the tea that was just brewed
  useEffect(() => {
    if (drink.signal > 0) {
      startDrinkRef.current?.(drink.colorCss);
    }
  }, [drink]);

  // Allow HUD click on prompt button to trigger active world interaction
  useEffect(() => {
    if (interactTriggerSignal > 0) {
      triggerInteractRef.current?.();
    }
  }, [interactTriggerSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      // Phones on battery saver ask for the frugal GPU mode.
      powerPreference: batterySaverRef.current ? 'default' : 'high-performance',
    });
    // Weak phones can drop the WebGL context when memory runs out. Ask the
    // browser to give it back (three.js rebuilds on restore) and come back
    // on the lightest look instead of a frozen screen.
    const onContextLost = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onGraphicsLost();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('data-testid', 'game-canvas');
    // Count draw calls across every pass of a frame (shadow map, scene, bloom).
    renderer.info.autoReset = false;
    const fpsMeter = new FpsMeter();

    const initWidth = container.clientWidth || window.innerWidth;
    const initHeight = container.clientHeight || window.innerHeight;
    renderer.setSize(initWidth, initHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const horizonHex = 0xeec59a;
    scene.background = new THREE.Color(horizonHex);
    const fog = new THREE.FogExp2(horizonHex, 0.01);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    // The studio environment is a neutral grey fill: kept low so it does not wash out the warm light.
    scene.environmentIntensity = 0.32;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(52, initWidth / initHeight, 0.2, 88);

    const hemiLight = new THREE.HemisphereLight(0xb9cde0, 0x7a5a3c, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffcc88, 2.7);
    sunLight.position.set(-18, 22, 16);
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 64;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    sunLight.shadow.radius = 2.5;
    sunLight.shadow.intensity = 0.85;
    scene.add(sunLight);
    // The shadow box follows the player, so shadows work across the wider meadow.
    scene.add(sunLight.target);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const world = buildCozyWorld(scene, textures);
    const particles = new CozyParticlePool();
    scene.add(particles.mesh);
    const precipitation = createPrecipitation();
    scene.add(precipitation.group);

    const playerRig = createPlayerRig(textures);
    scene.add(playerRig.root);
    const animator = new PlayerAnimator();
    let wornOutfit = progressRef.current.outfit;
    applyPlayerOutfit(playerRig, wornOutfit);
    /** Dev only: forces parts of the character's input (rain, night...) for screenshots. */
    const animOverride: Partial<AnimInput> = {};
    /** The garden screen was opened from the bed: the character tends it while it is open. */
    let tendingGarden = false;
    const tendTarget = new THREE.Vector3();
    /** At the wardrobe: the camera comes close and the character turns to it. */
    let dressing = false;
    const dressCamera = new THREE.Vector3(INTERIOR.x + INTERIOR_CAMERA.x, 0, INTERIOR.z + INTERIOR_CAMERA.z);
    let seenCoins = progressRef.current.coins;
    let seenMilestones = Number(progressRef.current.milestoneShown) + Number(progressRef.current.bloomShown);
    let pendingCheer = false;
    let lastHorizSpeed = 0;
    let canDripTimer = 0;
    const stepCycle = { distance: 0 };
    const spoutPos = new THREE.Vector3();
    const camLookTarget = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();

    const cam = new CameraControls();
    const player: PlayerMotionState = {
      x: 0.4,
      y: floorHeightAt(0.4, 2.4),
      z: 2.4,
      vy: 0,
      yaw: Math.PI,
      grounded: true,
      walkDistance: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      squashX: 1,
      squashY: 1,
    };
    playerRig.root.position.set(player.x, player.y, player.z);
    playerRig.root.rotation.y = player.yaw;

    resetPlayerRef.current = () => {
      insideCabin = false;
      player.x = 0.4;
      player.z = 2.4;
      player.y = floorHeightAt(player.x, player.z);
      player.vy = 0;
      player.yaw = Math.PI;
      player.grounded = true;
      player.walkDistance = 0;
      player.squashX = 1;
      player.squashY = 1;
      cam.reset();
      for (const node of world.herbNodes) {
        node.collected = false;
        node.respawnTimer = 0;
        node.mesh.visible = true;
      }
    };

    // Things that follow the save: decor, the visitor, the garden plants.
    const decor = createPlacedDecor(world, textures);
    syncArtifactsRef.current = () => decor.sync(progressRef.current);
    decor.sync(progressRef.current);

    const visitor = createVisitorSpot(scene, particles);
    syncVisitorRef.current = () => visitor.sync(progressRef.current);
    visitor.sync(progressRef.current);

    const garden = createGardenPlants(scene, world, particles);
    syncGardenRef.current = () => garden.sync(progressRef.current);
    garden.sync(progressRef.current);

    // Obstacles, including the ones upgrades add; rebuilt only when the upgrades change.
    let collidersKey = '';
    let colliders = WORLD_CIRCLE_COLLIDERS;
    const worldColliders = () => {
      const placed = progressRef.current.placedArtifacts;
      const key = `${progressRef.current.upgrades.join(',')}|${Object.values(placed).join(',')}`;
      if (key !== collidersKey) {
        collidersKey = key;
        colliders = [
          ...WORLD_CIRCLE_COLLIDERS,
          ...upgradeColliders(progressRef.current.upgrades),
          ...decorColliders(placed),
        ];
      }
      return colliders;
    };

    // Inside the room, the campfire and porch lights move to the fireplace and the
    // hanging lamp (the clearing is out of sight), and daylight dims to a window glow.
    let moodInside = false;
    const fireLightHome = { parent: world.campfire.fireLight.parent!, pos: world.campfire.fireLight.position.clone() };
    const porchLightHome = { parent: world.cabin.porchLight.parent!, pos: world.cabin.porchLight.position.clone() };
    const applyInteriorMood = (inside: boolean) => {
      moodInside = inside;
      const fire = world.campfire.fireLight;
      const lamp = world.cabin.porchLight;
      if (inside) {
        world.interior.group.add(fire);
        fire.position.copy(world.interior.fireLightLocal);
        world.interior.group.add(lamp);
        lamp.position.copy(world.interior.lampLightLocal);
      } else {
        fireLightHome.parent.add(fire);
        fire.position.copy(fireLightHome.pos);
        porchLightHome.parent.add(lamp);
        lamp.position.copy(porchLightHome.pos);
      }
    };

    // Inside the cabin the player is moved to the room built above the clearing.
    let insideCabin = false;
    let snapCamera = false;
    let savedCam = cam.save();
    const enterCabin = () => {
      savedCam = cam.save();
      insideCabin = true;
      player.x = INTERIOR.x + INTERIOR_SPAWN.x;
      player.z = INTERIOR.z + INTERIOR_SPAWN.z;
      player.y = INTERIOR.y;
      player.vy = 0;
      player.yaw = Math.PI / 2;
      cam.yaw = 0;
      snapCamera = true;
      audioRef.current.playPlaceDecor();
    };
    const leaveCabin = () => {
      insideCabin = false;
      player.x = world.cabinDoorPos.x;
      player.z = world.cabinDoorPos.z + 0.4;
      player.y = floorHeightAt(player.x, player.z);
      player.vy = 0;
      player.yaw = 0;
      cam.restore(savedCam);
      snapCamera = true;
      audioRef.current.playPlaceDecor();
    };

    // Read-only state for the browser tests (only with ?e2e=1).
    const removeE2EHook = installE2EHook(() => ({
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      insideCabin,
    }));

    // Secret dev mode (mod menu): teleport and herbs back. Only the menu calls these.
    const devSpot = (spot: TeleportSpot): { x: number; z: number; lookX: number; lookZ: number } => {
      // Stand a little way from a place, on the side of the clearing, facing it.
      const near = (px: number, pz: number, gap: number) => {
        const dx = 0.4 - px;
        const dz = 2.4 - pz;
        const len = Math.hypot(dx, dz) || 1;
        return { x: px + (dx / len) * gap, z: pz + (dz / len) * gap, lookX: px, lookZ: pz };
      };
      const springZ = CREEK_NORTH_Z + 4;
      switch (spot) {
        case 'campfire':
          return near(7.4, 3.6, 2.4);
        case 'store':
          return near(world.storeStallPos.x, world.storeStallPos.z, 3);
        case 'garden':
          return near(world.gardenBedPos.x, world.gardenBedPos.z, 2.6);
        case 'grove':
          return { x: world.groveGatePos.x - 6, z: world.groveGatePos.z, lookX: world.groveGatePos.x - 12, lookZ: world.groveGatePos.z };
        case 'pond':
          return near(POND.x, POND.z, POND.radius + 1.6);
        case 'spring':
          return { x: creekCenterX(springZ) + 3, z: springZ, lookX: creekCenterX(springZ), lookZ: springZ };
        case 'bridge':
          return { x: creekCenterX(BRIDGE.z) + 3.4, z: BRIDGE.z, lookX: creekCenterX(BRIDGE.z), lookZ: BRIDGE.z };
        case 'cabin':
        default:
          return { x: world.cabinDoorPos.x, z: world.cabinDoorPos.z + 2.2, lookX: world.cabinDoorPos.x, lookZ: world.cabinDoorPos.z };
      }
    };
    devSceneHooks.teleport = (spot) => {
      if (spot === 'cabin') {
        if (!insideCabin) enterCabin();
        return;
      }
      if (insideCabin) {
        insideCabin = false;
        cam.restore(savedCam);
      }
      const p = devSpot(spot);
      player.x = p.x;
      player.z = p.z;
      player.y = floorHeightAt(p.x, p.z);
      player.vy = 0;
      player.grounded = true;
      player.yaw = Math.atan2(p.lookX - p.x, p.lookZ - p.z);
      cam.yaw = player.yaw + Math.PI;
      snapCamera = true;
    };
    devSceneHooks.respawnHerbs = () => {
      for (const node of world.herbNodes) {
        node.collected = false;
        node.respawnTimer = 0;
        node.mesh.visible = true;
      }
    };

    // Dev-only helpers for checking scenes from a script (stripped from builds).
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__kattlehollowDebug = {
        teleport: (x: number, z: number, yaw = cam.yaw) => {
          insideCabin = false;
          player.x = x;
          player.z = z;
          player.y = floorHeightAt(x, z);
          cam.yaw = yaw;
          snapCamera = true;
        },
        enterCabin: () => enterCabin(),
        world,
        player,
        animator,
        animOverride,
        drink: (colorCss = '#d8a14a') => startDrinkRef.current?.(colorCss),
      };
    }

    const pipeline = createRenderPipeline({
      renderer,
      scene,
      camera,
      fog,
      sunLight,
      world,
      precipitation,
      isSoftwareGl,
      width: initWidth,
      height: initHeight,
    });
    let activeEffConfig: EffectiveGraphics;
    let autoQuality: AutoQualityController | null = null;
    let autoQualityCap = 0;
    const frameLimiter = new FrameLimiter();

    const applyGraphics = () => {
      const settings = graphicsRef.current;
      const autoCap = playFpsCap(batterySaverRef.current);
      if (settings.presetName !== 'auto' || isSoftwareGl) {
        autoQuality = null;
      } else if (!autoQuality || autoQuality.tier !== tierOf(settings) || autoQualityCap !== autoCap) {
        autoQuality = new AutoQualityController(tierOf(settings), autoQualityOptionsFor(autoCap));
      }
      autoQualityCap = autoCap;
      // A new cap changes the frame rate: measure again from scratch.
      fpsMeter.reset();
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      activeEffConfig = pipeline.apply(settings, batterySaverRef.current, w, h);
    };

    applyGraphicsRef.current = applyGraphics;
    applyGraphics();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let titleOrbitAngle = 0.55;
    camera.position.set(12.8, 5.2, 7.6);
    camera.lookAt(-2.6, 2.2, -5.8);

    const input = attachCanvasInput({
      canvas: renderer.domElement,
      cam,
      phase: () => phaseRef.current,
      modalOpen: () => modalOpenRef.current,
      preferences: () => preferencesRef.current,
      photoActive: () => photoRef.current.active,
      onFirstGesture: () => audioRef.current.unlockAndStartAmbience(),
      onJumpPressed: () => {
        player.jumpBufferTimer = 0.12;
      },
      onJumpReleased: () => {
        if (player.vy > 0) player.vy *= 0.45;
      },
      onRecenter: () => {
        if (!insideCabin) cam.recenterYaw = player.yaw + Math.PI;
      },
      onMouseCaptureChange: (captured) => callbacksRef.current.onMouseCaptureChange(captured),
      onResize: () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        applyGraphics();
      },
    });

    let currentPrompt: ActivePrompt | null = null;
    let lastPromptId = '';

    const executeActiveInteraction = () => {
      if (!currentPrompt || phaseRef.current !== 'playing') return;
      audioRef.current.unlockAndStartAmbience();
      const cb = callbacksRef.current;

      switch (currentPrompt.kind) {
        case 'herb': {
          const node = world.herbNodes.find((n) => n.id === currentPrompt!.id);
          if (node && !node.collected) {
            node.collected = true;
            node.respawnTimer = HERB_RESPAWN_SECONDS;
            node.mesh.visible = false;
            node.ring.visible = false;
            const herbDef = HERB_DEFINITIONS[node.herbId];
            particles.spawnBurst(node.position.x, node.position.y + 0.4, node.position.z, herbDef.colorHex, 12);
            audioRef.current.playGatherChime();
            animator.gather();
            cb.onGatherHerb(node.herbId);
          }
          break;
        }
        case 'kettle':
          cb.onOpenKettle();
          break;
        case 'store_stall':
          cb.onOpenStore();
          break;
        case 'placement_slot':
          if (currentPrompt.slotId) cb.onOpenPlacementSlot(currentPrompt.slotId);
          break;
        case 'campfire':
          audioRef.current.playRelaxSwell();
          cb.onToggleRelax('campfire');
          break;
        case 'window_bench':
          audioRef.current.playRelaxSwell();
          cb.onToggleRelax('window');
          break;
        case 'cabin_door':
          if (currentPrompt.action === 'enter_cabin') enterCabin();
          else leaveCabin();
          break;
        case 'wardrobe':
          dressing = true;
          cb.onOpenWardrobe();
          break;
        case 'bed':
          cb.onSleep(currentPrompt.action === 'nap' ? 'nap' : 'sleep');
          break;
        case 'visitor':
          cb.onOpenVisitor();
          break;
        case 'bedroom_door':
          cb.onBedroomLocked();
          break;
        case 'grove_gate':
          cb.onBrambles();
          break;
        case 'garden':
          if (currentPrompt.action === 'harvest_garden') {
            garden.harvestBurst();
            audioRef.current.playGatherChime();
            player.squashX = 1.18;
            player.squashY = 0.84;
            animator.harvest();
            cb.onHarvestGarden();
          } else {
            tendingGarden = true;
            // Face the nearest stretch of the bed while tending it.
            let best = world.gardenBedPos as THREE.Vector3;
            for (const ext of world.gardenExtensions) {
              if (ext.visible && ext.position.distanceToSquared(playerRig.root.position) < best.distanceToSquared(playerRig.root.position)) best = ext.position;
            }
            tendTarget.set(best.x, 0, best.z);
            cb.onOpenGarden();
          }
          break;
      }
    };

    triggerInteractRef.current = executeActiveInteraction;

    let drinkTime = -1;
    startDrinkRef.current = (colorCss: string) => {
      playerRig.teacupLiquid.color.set(colorCss);
      drinkTime = 0;
    };

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const look = createWorldLook({ scene, fog, camera, sunLight, hemiLight, world, precipitation });
    const ambient = createAmbientScene(world, particles);

    // Where the interaction prompts look for things (positions never change).
    const promptWorld: PromptWorld = {
      herbNodes: world.herbNodes,
      storeStallPos: world.storeStallPos,
      kettlePos: world.cabin.kettlePos,
      windowBenchPos: world.cabin.windowBenchPos,
      campfirePos: world.campfire.position,
      cabinDoorPos: world.cabinDoorPos,
      gardenBedPos: world.gardenBedPos,
      gardenExtensions: world.gardenExtensions,
      groveGatePos: world.groveGatePos,
      placementSlotPositions: world.placementSlotPositions,
    };

    function updateAmbientScene(dt: number, elapsedSec: number) {
      ambient.update(dt, elapsedSec, {
        progress: progressRef.current,
        player,
        insideCabin,
        moodInside,
        lampLevel: look.state.lampLevel,
        fireflyWeather: look.state.fireflyWeather,
      });
      decor.update(dt);
      visitor.update(elapsedSec);
      garden.update(dt, elapsedSec);
      particles.update(dt);
    }

    /** The character's face, arms and actions this frame. */
    function updateCharacter(dt: number, elapsedSec: number, horizSpeed: number, wading: boolean) {
      const relaxMode = relaxSpotRef.current;
      if (!modalOpenRef.current) {
        tendingGarden = false;
        dressing = false;
      }
      const progressNow = progressRef.current;
      if (progressNow.outfit !== wornOutfit) {
        wornOutfit = progressNow.outfit;
        applyPlayerOutfit(playerRig, wornOutfit);
      }
      if (progressNow.coins > seenCoins) animator.happy();
      seenCoins = progressNow.coins;
      const milestones = Number(progressNow.milestoneShown) + Number(progressNow.bloomShown);
      if (milestones > seenMilestones) pendingCheer = true;
      seenMilestones = milestones;
      // The milestone screen covers the game: cheer once it is closed.
      if (pendingCheer && !modalOpenRef.current) {
        pendingCheer = false;
        animator.cheer();
        particles.spawnBurst(player.x, player.y + 1.5, player.z, 0xffe597, 16);
      }
      // Sit facing the fire; tend facing the garden bed.
      const faceTarget =
        relaxMode === 'campfire' ? world.campfire.position : tendingGarden ? tendTarget : dressing ? dressCamera : null;
      if (faceTarget) {
        const d = wrapAngle(Math.atan2(faceTarget.x - player.x, faceTarget.z - player.z) - player.yaw);
        player.yaw += d * (1 - Math.exp(-6 * dt));
      }
      if (drinkTime >= 0) {
        drinkTime += dt;
        if (drinkTime >= DRINK_DURATION) drinkTime = -1;
      }
      lastHorizSpeed = THREE.MathUtils.damp(lastHorizSpeed, horizSpeed, 12, dt);
      const pose = animator.update({
        dt,
        elapsed: elapsedSec,
        speed: lastHorizSpeed,
        grounded: player.grounded,
        vy: player.vy,
        wading,
        indoors: insideCabin,
        sitting: relaxMode !== null,
        tending: tendingGarden,
        hasWateringCan: hasUpgrade(progressNow, 'watering_can'),
        rain: look.state.weatherMix.rain,
        night: look.state.night,
        cold: Math.max(look.state.season.snow, look.state.weatherMix.snow),
        drinkTime,
        ...animOverride,
      });
      applyPlayerPose(playerRig, pose, player.squashX, player.squashY);
      if (pose.items.cup && pose.items.cupTip > 0.95 && Math.random() < dt * 6) {
        const p = playerRig.root.position;
        particles.spawnBurst(p.x, p.y + 1.3, p.z, 0xfff2df, 1);
      }
      if (pose.items.can && pose.items.canTip > 0.7) {
        canDripTimer -= dt;
        if (canDripTimer <= 0) {
          canDripTimer = 0.08;
          playerRig.canSpout.getWorldPosition(spoutPos);
          particles.spawnBurst(spoutPos.x, spoutPos.y, spoutPos.z, 0xbfe6f2, 1);
        }
      }
      playerRig.root.position.set(player.x, player.y, player.z);
      playerRig.root.rotation.y = player.yaw;
    }

    function updateGameplay(dt: number, elapsedSec: number) {
      const relaxMode = relaxSpotRef.current;
      const canMove = !modalOpenRef.current && !relaxMode;
      if (canMove) {
        cam.applyKeys(dt, input.keys);
        cam.applyPad(dt, preferencesRef.current);
      }

      const step = stepPlayer(player, stepCycle, {
        dt,
        keys: input.keys,
        canMove,
        camYaw: cam.yaw,
        insideCabin,
        progress: progressRef.current,
        colliders: worldColliders(),
      });
      if (step.footstep) {
        audioRef.current.playFootstep(step.underfoot);
        if (step.underfoot === 'water') particles.spawnBurst(player.x, player.y + 0.12, player.z, 0xd6f1f4, 5);
      }
      if (step.hopped) audioRef.current.playHop();

      updateCharacter(dt, elapsedSec, step.horizSpeed, step.underfoot === 'water' && player.grounded);

      followCameraTarget(
        {
          player,
          cam,
          insideCabin,
          dressing,
          dressCamera,
          relaxSpot: relaxMode,
          aspect: camera.aspect,
          campfirePos: world.campfire.position,
          windowBenchPos: world.cabin.windowBenchPos,
          obstacles: world.cameraObstacles,
        },
        desiredCamPos,
        camLookTarget,
      );
      if (snapCamera) {
        camera.position.copy(desiredCamPos);
        snapCamera = false;
      } else {
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-8.5 * dt));
      }
      camera.lookAt(camLookTarget);
      // Snap to a 2 m grid so shadows do not shimmer while walking.
      if (insideCabin) sunLight.target.position.set(0, 0, 0);
      else sunLight.target.position.set(Math.round(player.x / 2) * 2, 0, Math.round(player.z / 2) * 2);

      // The nearest thing to use, shown as a prompt on the HUD.
      updateHerbRings(world.herbNodes, player.x, player.z, insideCabin, elapsedSec);
      const v = visitor.state;
      currentPrompt = findPrompt(promptWorld, {
        x: player.x,
        z: player.z,
        insideCabin,
        relaxSpot: relaxMode,
        progress: progressRef.current,
        visitor: v.group && v.id ? { id: v.id, position: v.position } : null,
      });
      const nextPromptKey = currentPrompt ? `${currentPrompt.id}:${currentPrompt.action}` : '';
      if (nextPromptKey !== lastPromptId) {
        lastPromptId = nextPromptKey;
        callbacksRef.current.onPromptChange(currentPrompt);
      }

      if (input.takeInteract() && !modalOpenRef.current) {
        executeActiveInteraction();
      }
    }

    // ---- Photo mode ----
    const photoCam = createPhotoCamera(camera);
    let photoWasActive = false;
    let captureRequested = false;
    capturePhotoRef.current = () => {
      captureRequested = true;
    };

    function updatePhotoMode(dt: number) {
      if (!photoWasActive) {
        photoWasActive = true;
        cam.photo = true;
        photoCam.start(player);
        callbacksRef.current.onPromptChange(null);
        lastPromptId = '';
      }
      photoCam.update(dt, cam, input.keys, player, insideCabin, preferencesRef.current);
      playerRig.root.visible = !photoRef.current.hidePlayer;
    }

    function leavePhotoMode() {
      photoWasActive = false;
      cam.leavePhoto();
      playerRig.root.visible = true;
      resetTouchMove();
      input.clear();
    }

    function tick(now: number = performance.now()) {
      if (disposed) return;

      // Skip this display refresh when drawing it would go over the frame cap
      // (cooler phones, longer battery). Software WebGL paces itself below.
      if (
        !isSoftwareGl &&
        !captureRequested &&
        !frameLimiter.shouldDraw(
          now,
          frameCapFor({
            saver: batterySaverRef.current,
            phase: phaseRef.current,
            modalOpen: modalOpenRef.current,
          }),
        )
      ) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const elapsedSec = now / 1000;

      const activePhase = phaseRef.current;

      if (activePhase === 'title') {
        titleOrbitAngle += dt * 0.08;
        const r = 16.5;
        camera.position.set(
          Math.sin(titleOrbitAngle) * r + 2.8,
          5.3 + Math.sin(titleOrbitAngle * 0.6) * 0.45,
          Math.cos(titleOrbitAngle) * r - 1.2,
        );
        camera.lookAt(-2.6, 2.2, -5.8);
        updateAmbientScene(dt, elapsedSec);
      } else if (activePhase === 'playing' && photoRef.current.active) {
        updateAmbientScene(dt, elapsedSec);
        updatePhotoMode(dt);
      } else if (activePhase === 'playing') {
        if (photoWasActive) leavePhotoMode();
        updateAmbientScene(dt, elapsedSec);
        updateGameplay(dt, elapsedSec);
      }

      if (moodInside !== insideCabin) applyInteriorMood(insideCabin);
      world.skyDome.position.copy(camera.position);
      const photo = photoRef.current;
      look.update(dt, elapsedSec, {
        progress: progressRef.current,
        phase: activePhase,
        minuteOverride: photo.active ? photo.minuteOverride : null,
        insideCabin,
        audio: audioRef.current,
        fogDensity: activeEffConfig.fogDensity,
        grassRatio: activeEffConfig.grassRatio,
        pixelRatio: activeEffConfig.pixelRatio,
      });
      sunLight.position.copy(sunLight.target.position).add(look.state.sunOffset);

      renderer.info.reset();
      pipeline.render();
      if (captureRequested) {
        // Read the frame just drawn, before the browser clears it.
        captureRequested = false;
        try {
          renderer.domElement.toBlob((blob) => callbacksRef.current.onPhotoCaptured(blob), 'image/png');
        } catch {
          callbacksRef.current.onPhotoCaptured(null);
        }
      }
      perfStats.drawCalls = renderer.info.render.calls;
      perfStats.triangles = renderer.info.render.triangles;
      if (perfStats.firstFrameMs === 0) perfStats.firstFrameMs = Math.round(performance.now());
      if (fpsMeter.frame(now)) {
        perfStats.fps = fpsMeter.fps;
        perfStats.frameMs = fpsMeter.frameMs;
        perfStats.geometries = renderer.info.memory.geometries;
        perfStats.textures = renderer.info.memory.textures;
        // Only judge the frame rate during play in a visible tab.
        if (autoQuality && activePhase === 'playing' && !modalOpenRef.current && !document.hidden) {
          const next = autoQuality.sample(fpsMeter.fps, fpsMeter.windowSec);
          if (next) callbacksRef.current.onAutoQualityChange(next);
        }
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      tick(performance.now());
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      removeE2EHook();
      delete devSceneHooks.teleport;
      delete devSceneHooks.respawnHerbs;
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      input.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      particles.dispose();
      precipitation.dispose();
      decor.dispose();
      visitor.dispose();
      garden.dispose();
      world.dispose();
      textures.dispose();
      envTex.dispose();
      pipeline.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 h-full w-full" />;
}
