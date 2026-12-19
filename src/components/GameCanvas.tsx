import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CozyGradeShader, createExtraEffects } from '../game/postEffects';
import type {
  ActivePrompt,
  CozyProgressState,
  GamePhase,
  GraphicsSettings,
  PlacementSlotId,
  PlayerMotionState,
} from '../game/types';
import {
  clampCameraDistanceFromBox,
  cameraMinYNearBridge,
  pullCameraInFromObstacles,
  floorHeightAt,
  resolvePlayerCollision,
  clampToOpenWorld,
  HERB_GATHER_RADIUS,
  herbRingOpacity,
  DRINK_DURATION,
  upgradeColliders,
  CABIN_BOX,
  WORLD_CIRCLE_COLLIDERS,
  BRIDGE_RAIL_BOXES,
  decorColliders,
  surfaceAt,
} from '../game/worldMath';
import { WADE_SPEED } from '../data/surfaces';
import {
  HERB_DEFINITIONS,
  TEA_RECIPES,
  artifactColor,
  gardenPlotCount,
  isGroveOpen,
  readyPlotCount,
  slotArea,
  isSlotAvailable,
  hasUpgrade,
  SLOT_IDS,
  storeLevel,
} from '../game/cozyLoop';
import { createLightingFrame, sampleLighting, applyWeather, SEASON_LOOKS } from '../game/skyCycle';
import { createPrecipitation, type PrecipKind } from '../game/precipitation';
import { firefliesOut, isHerbSpawnActive, seasonOfDay, weatherAt } from '../game/worldTime';
import { createHerbCluster } from '../game/models';
import { HERB_RESPAWN_SECONDS, VISITOR_SPOT } from '../data/world';
import { slotUpgrade } from '../data/slots';
import {
  INTERIOR,
  INTERIOR_CAMERA,
  INTERIOR_DOOR,
  INTERIOR_WARDROBE,
  INTERIOR_SPAWN,
  BEDROOM_BED_SPOT,
  BEDROOM_DOOR,
  BEDROOM_CAMERA,
  isInBedroom,
  resolveInteriorCollision,
} from '../game/interior';
import { createVisitorMesh } from '../game/visitorModels';
import type { VisitorId } from '../game/types';
import { dragToCameraDelta, type PlayerPreferences } from '../game/preferences';
import {
  captureMouse,
  isMouseCaptured,
  lockedStep,
  noteMouseReleased,
  releaseMouse,
  shouldCaptureMouse,
} from '../game/pointerCapture';
import { createProceduralTextures } from '../game/textures';
import { applyPlayerOutfit, applyPlayerPose, createPlayerRig } from '../game/playerRig';
import { PlayerAnimator, type AnimInput } from '../game/playerAnim';
import { createArtifactMesh } from '../game/artifactModels';
import { CozyParticlePool } from '../game/particles';
import { buildCozyWorld } from '../game/worldBuilder';
import { FpsMeter, perfStats } from '../game/perfStats';
import { resolveGraphicsConfig, tierOf } from '../game/graphics';
import { AutoQualityController, type QualityTier } from '../game/autoQuality';
import { FrameLimiter, autoQualityOptionsFor, frameCapFor, playFpsCap } from '../game/frameBudget';
import type { CozyAudioEngine } from '../game/audio';
import { pinchZoom, resetTouchMove, touchMove, touchMoveSpeed } from '../game/touchInput';
import { PAD_LOOK_PITCH_SPEED, PAD_LOOK_YAW_SPEED, padAnalog, resetPadAnalog } from '../game/gamepadInput';

/** Middle of the doorway between the living room and the bedroom (room-local z). */
const BEDROOM_DOOR_MID_Z = (BEDROOM_DOOR.minZ + BEDROOM_DOOR.maxZ) / 2;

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

/** Decor spots that come with an upgrade: their plinth and marker show once it is bought. */
const UPGRADE_SLOT_IDS = SLOT_IDS.filter((id) => slotUpgrade(id) !== null);
/** The cabin and the footbridge rails. */
const WORLD_BOXES = [CABIN_BOX, ...BRIDGE_RAIL_BOXES];
const PLAY_DIST: [number, number] = [4.2, 11.5];
const PLAY_PITCH: [number, number] = [0.14, 1.05];
const PHOTO_DIST: [number, number] = [1.6, 22];
const PHOTO_PITCH: [number, number] = [-0.25, 1.45];
/** How far the photo camera may wander from the character. */
const PHOTO_RANGE = 18;

const _camLookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();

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
    const SUN_OFFSET = new THREE.Vector3(-18, 22, 16);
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
    const _spoutPos = new THREE.Vector3();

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
      camYaw = 0.38;
      camPitch = 0.33;
      camDist = 8.4;
      for (const node of world.herbNodes) {
        node.collected = false;
        node.respawnTimer = 0;
        node.mesh.visible = true;
      }
    };

    // Sync placed porch & yard artifact meshes cleanly
    const placedMeshes: Partial<Record<PlacementSlotId, THREE.Group>> = {};
    const spinningRotors: THREE.Object3D[] = [];

    syncArtifactsRef.current = () => {
      spinningRotors.length = 0;
      const slots = progressRef.current.placedArtifacts;
      (Object.keys(slots) as PlacementSlotId[]).forEach((slotId) => {
        const existing = placedMeshes[slotId];
        if (existing) {
          world.placementSlots[slotId].remove(existing);
          delete placedMeshes[slotId];
        }
        const artifactId = slots[slotId];
        if (artifactId) {
          const mesh = createArtifactMesh(artifactId, textures, artifactColor(progressRef.current, artifactId));
          world.placementSlots[slotId].add(mesh);
          placedMeshes[slotId] = mesh;
          world.placementMarkers[slotId].visible = false;
          const rotor = mesh.getObjectByName('pinwheelRotor');
          if (rotor) {
            spinningRotors.push(rotor);
          }
        } else {
          world.placementMarkers[slotId].visible = true;
        }
      });
    };
    syncArtifactsRef.current();

    // The visitor waiting by the path, with their tea floating above them
    let visitorGroup: THREE.Group | null = null;
    let visitorId: VisitorId | null = null;
    const visitorPos = new THREE.Vector3(VISITOR_SPOT.x, floorHeightAt(VISITOR_SPOT.x, VISITOR_SPOT.z), VISITOR_SPOT.z);
    const cupGeo = new THREE.CylinderGeometry(0.11, 0.08, 0.14, 12);
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xf0e4cf, roughness: 0.3 });
    const teaMat = new THREE.MeshStandardMaterial({ color: 0xe6a845, emissive: 0xe6a845, emissiveIntensity: 0.6 });
    const teaGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12);
    syncVisitorRef.current = () => {
      const v = progressRef.current.visitor;
      if (visitorGroup && (!v || v.id !== visitorId)) {
        scene.remove(visitorGroup);
        particles.spawnBurst(visitorPos.x, visitorPos.y + 0.5, visitorPos.z, 0xfff2df, 14);
        visitorGroup = null;
        visitorId = null;
      }
      if (v && !visitorGroup) {
        visitorGroup = createVisitorMesh(v.id);
        visitorGroup.position.copy(visitorPos);
        visitorGroup.rotation.y = Math.PI * 0.85;
        const cup = new THREE.Group();
        cup.name = 'cup';
        cup.add(new THREE.Mesh(cupGeo, cupMat));
        const tea = new THREE.Mesh(teaGeo, teaMat);
        tea.position.y = 0.06;
        cup.add(tea);
        cup.position.y = 1.25;
        visitorGroup.add(cup);
        scene.add(visitorGroup);
        visitorId = v.id;
        particles.spawnBurst(visitorPos.x, visitorPos.y + 0.5, visitorPos.z, 0xffe493, 14);
      }
      if (v) teaMat.color.set(TEA_RECIPES.find((r) => r.id === v.tea)?.cupColorCss ?? '#e6a845');
      if (v) teaMat.emissive.copy(teaMat.color);
    };
    syncVisitorRef.current();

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

    // The garden bed: one plant per plot, small while growing, full and bobbing when ready.
    const gardenMeshes: (THREE.Group | null)[] = world.gardenPlots.map(() => null);
    const gardenKeys: string[] = world.gardenPlots.map(() => '');
    const disposeGroup = (g: THREE.Object3D) =>
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => mt.dispose());
        }
      });
    syncGardenRef.current = () => {
      const plots = progressRef.current.garden;
      world.gardenPlots.forEach((pos, i) => {
        const plot = plots[i] ?? null;
        const stage = plot ? (plot.growth >= 1 ? 2 : plot.growth >= 0.34 ? 1 : 0) : -1;
        const key = plot ? `${plot.herb}:${stage}` : '';
        if (key === gardenKeys[i]) return;
        const old = gardenMeshes[i];
        if (old) {
          scene.remove(old);
          disposeGroup(old);
          gardenMeshes[i] = null;
        }
        gardenKeys[i] = key;
        if (!plot) return;
        const g = createHerbCluster(plot.herb);
        g.position.copy(pos);
        g.rotation.y = i * 1.7;
        g.scale.setScalar(stage === 0 ? 0.32 : stage === 1 ? 0.55 : 0.8);
        g.userData.ready = stage === 2;
        if (stage < 2) {
          // Still growing: green buds only, no blossom colour yet.
          g.traverse((o) => {
            const m = o as THREE.Mesh;
            if (m.isMesh) {
              const mat = m.material as THREE.MeshStandardMaterial;
              if (mat.emissiveIntensity > 0) {
                mat.color.setHex(stage === 0 ? 0x7fae5e : 0x6f9c52);
                mat.emissiveIntensity = 0;
              }
            }
          });
        } else {
          particles.spawnBurst(pos.x, pos.y + 0.3, pos.z, HERB_DEFINITIONS[plot.herb].colorHex, 8);
        }
        scene.add(g);
        gardenMeshes[i] = g;
      });
    };
    syncGardenRef.current();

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
    let savedCam = { yaw: 0.38, pitch: 0.33, dist: 8.4 };
    const enterCabin = () => {
      savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist };
      insideCabin = true;
      player.x = INTERIOR.x + INTERIOR_SPAWN.x;
      player.z = INTERIOR.z + INTERIOR_SPAWN.z;
      player.y = INTERIOR.y;
      player.vy = 0;
      player.yaw = Math.PI / 2;
      camYaw = 0;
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
      camYaw = savedCam.yaw;
      camPitch = savedCam.pitch;
      camDist = savedCam.dist;
      snapCamera = true;
      audioRef.current.playPlaceDecor();
    };

    // Dev-only helpers for checking scenes from a script (stripped from builds).
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__kattlehollowDebug = {
        teleport: (x: number, z: number, yaw = camYaw) => {
          insideCabin = false;
          player.x = x;
          player.z = z;
          player.y = floorHeightAt(x, z);
          camYaw = yaw;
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

    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(initWidth / 2)), Math.max(1, Math.floor(initHeight / 2))),
      0.2,
      0.4,
      0.92,
    );
    const outputPass = new OutputPass();
    const gradePass = new ShaderPass(CozyGradeShader);
    const extraEffects = createExtraEffects(scene, camera, initWidth, initHeight);
    composer.addPass(renderPass);
    composer.addPass(extraEffects.ao);
    composer.addPass(extraEffects.outline);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composer.addPass(gradePass);

    let activeEffConfig = resolveGraphicsConfig(
      graphicsRef.current,
      isSoftwareGl,
      window.devicePixelRatio || 1,
      batterySaverRef.current,
    );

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
      activeEffConfig = resolveGraphicsConfig(
        graphicsRef.current,
        isSoftwareGl,
        window.devicePixelRatio || 1,
        batterySaverRef.current,
      );

      renderer.setPixelRatio(activeEffConfig.pixelRatio);
      renderer.setSize(w, h);
      composer.setPixelRatio(activeEffConfig.pixelRatio);
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
      extraEffects.setEnabled(activeEffConfig.extraEffectsEnabled);
      extraEffects.setSize(w, h, activeEffConfig.pixelRatio);

      camera.far = activeEffConfig.farPlane;
      camera.updateProjectionMatrix();
      extraEffects.outline.uniforms.cameraNear.value = camera.near;
      extraEffects.outline.uniforms.cameraFar.value = camera.far;
      world.setSkyRadius(activeEffConfig.farPlane * 0.9);
      world.grass.count = Math.round(world.totalGrassCount * activeEffConfig.grassRatio);
      precipitation.setBudget(activeEffConfig.grassRatio);
      fog.density = activeEffConfig.fogDensity;

      const visibleTrees = Math.max(18, Math.round(world.totalTreeCount * activeEffConfig.instancedFoliageRatio));
      world.treeTrunks.count = visibleTrees;
      world.treeCrownsLower.count = visibleTrees;
      world.treeCrownsMid.count = visibleTrees;
      world.treeCrownsUpper.count = visibleTrees;

      const visibleBirch = Math.max(6, Math.round(world.totalBirchCount * activeEffConfig.instancedFoliageRatio));
      world.birchTrunks.count = visibleBirch;
      world.birchCanopies.count = visibleBirch;

      renderer.shadowMap.enabled = activeEffConfig.shadowsEnabled;
      sunLight.castShadow = activeEffConfig.shadowsEnabled;
      if (activeEffConfig.shadowsEnabled) {
        const size = activeEffConfig.shadowMapSize;
        if (sunLight.shadow.mapSize.width !== size) {
          sunLight.shadow.mapSize.set(size, size);
          sunLight.shadow.map?.dispose();
          sunLight.shadow.map = null;
        }
      }
      renderer.shadowMap.needsUpdate = true;
    };

    applyGraphicsRef.current = applyGraphics;
    applyGraphics();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let camYaw = 0.38;
    /** V (R3 on a controller) eases the camera round behind the player. */
    let recenterYaw: number | null = null;
    let camPitch = 0.33;
    let camDist = 8.4;
    /** Pointers that went down on the canvas: one drags the camera, two pinch-zoom. */
    const canvasPointers = new Map<number, { x: number; y: number }>();
    let pinchSpan = 0;
    let titleOrbitAngle = 0.55;

    camera.position.set(12.8, 5.2, 7.6);
    camera.lookAt(-2.6, 2.2, -5.8);

    const keysHeld = new Set<string>();
    let interactJustPressed = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      keysHeld.add(e.code);
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        interactJustPressed = true;
      }
      if (e.code === 'Space') {
        player.jumpBufferTimer = 0.12;
      }
      if (e.code === 'KeyV' && !modalOpenRef.current && !insideCabin) {
        recenterYaw = player.yaw + Math.PI;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
      if (e.code === 'Space' && player.vy > 0) {
        player.vy *= 0.45;
      }
    };

    const clearHeldInputs = () => {
      keysHeld.clear();
      canvasPointers.clear();
      resetTouchMove();
      resetPadAnalog();
    };

    /** Right stick turns the camera, triggers zoom (gameplay and photo mode). */
    const applyPadCamera = (dt: number) => {
      if (padAnalog.lookX === 0 && padAnalog.lookY === 0 && padAnalog.zoom === 0) return;
      const prefs = preferencesRef.current;
      const s = prefs.cameraSensitivity;
      camYaw -= padAnalog.lookX * PAD_LOOK_YAW_SPEED * s * dt * (prefs.invertCameraX ? -1 : 1);
      const [minP, maxP] = photoRef.current.active ? PHOTO_PITCH : PLAY_PITCH;
      camPitch = THREE.MathUtils.clamp(
        camPitch + padAnalog.lookY * PAD_LOOK_PITCH_SPEED * s * dt * (prefs.invertCameraY ? -1 : 1),
        minP,
        maxP,
      );
      const [minD, maxD] = photoRef.current.active ? PHOTO_DIST : PLAY_DIST;
      camDist = THREE.MathUtils.clamp(camDist + padAnalog.zoom * 5 * dt, minD, maxD);
    };

    const currentPinchSpan = () => {
      const [a, b] = [...canvasPointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing' || modalOpenRef.current) return;
      audioRef.current.unlockAndStartAmbience();
      if (isMouseCaptured(renderer.domElement)) return;
      if (
        shouldCaptureMouse({
          enabled: preferencesRef.current.mouseCapture,
          pointerType: e.pointerType,
          button: e.button,
          playing: true,
          modalOpen: false,
          photoActive: photoRef.current.active,
        })
      ) {
        captureMouse(renderer.domElement);
        return;
      }
      if (canvasPointers.size >= 2) return;
      canvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pinchSpan = currentPinchSpan();
    };

    const turnCamera = (dx: number, dy: number) => {
      const delta = dragToCameraDelta(dx, dy, preferencesRef.current);
      camYaw += delta.yaw;
      const [minP, maxP] = photoRef.current.active ? PHOTO_PITCH : PLAY_PITCH;
      camPitch = THREE.MathUtils.clamp(camPitch + delta.pitch, minP, maxP);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isMouseCaptured(renderer.domElement)) {
        if (phaseRef.current !== 'playing' || modalOpenRef.current) return;
        const step = lockedStep(e.movementX, e.movementY);
        turnCamera(step.dx, step.dy);
        return;
      }
      // Only fingers that started on the canvas move the camera, so the joystick
      // thumb never turns it.
      const last = canvasPointers.get(e.pointerId);
      if (!last || phaseRef.current !== 'playing' || modalOpenRef.current) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last.x = e.clientX;
      last.y = e.clientY;
      if (canvasPointers.size >= 2) {
        const span = currentPinchSpan();
        const [minD, maxD] = photoRef.current.active ? PHOTO_DIST : PLAY_DIST;
        camDist = pinchZoom(camDist, pinchSpan, span, minD, maxD);
        pinchSpan = span;
        return;
      }
      // Fingers cover more pixels than a mouse for the same intent; soften them a little.
      const scale = e.pointerType === 'touch' ? 0.8 : 1;
      turnCamera(dx * scale, dy * scale);
    };

    let mouseCaptured = false;
    const onPointerLockChange = () => {
      const now = isMouseCaptured(renderer.domElement);
      if (now === mouseCaptured) return;
      mouseCaptured = now;
      if (!now) noteMouseReleased();
      canvasPointers.clear();
      callbacksRef.current.onMouseCaptureChange(now);
    };

    const onPointerUp = (e: PointerEvent) => {
      canvasPointers.delete(e.pointerId);
      pinchSpan = currentPinchSpan();
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'playing' || modalOpenRef.current) return;
      const [minD, maxD] = photoRef.current.active ? PHOTO_DIST : PLAY_DIST;
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.0045, minD, maxD);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyGraphics();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeldInputs);
    document.addEventListener('visibilitychange', clearHeldInputs);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('resize', onResize);

    let currentPrompt: ActivePrompt | null = null;
    let lastPromptId = '';

    const executeActiveInteraction = () => {
      if (!currentPrompt || phaseRef.current !== 'playing') return;
      audioRef.current.unlockAndStartAmbience();

      if (currentPrompt.kind === 'herb' && currentPrompt.herbId) {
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
          callbacksRef.current.onGatherHerb(node.herbId);
        }
      } else if (currentPrompt.kind === 'kettle') {
        callbacksRef.current.onOpenKettle();
      } else if (currentPrompt.kind === 'store_stall') {
        callbacksRef.current.onOpenStore();
      } else if (currentPrompt.kind === 'placement_slot' && currentPrompt.slotId) {
        callbacksRef.current.onOpenPlacementSlot(currentPrompt.slotId);
      } else if (currentPrompt.kind === 'campfire') {
        audioRef.current.playRelaxSwell();
        callbacksRef.current.onToggleRelax('campfire');
      } else if (currentPrompt.kind === 'window_bench') {
        audioRef.current.playRelaxSwell();
        callbacksRef.current.onToggleRelax('window');
      } else if (currentPrompt.kind === 'cabin_door') {
        if (currentPrompt.action === 'enter_cabin') enterCabin();
        else leaveCabin();
      } else if (currentPrompt.kind === 'wardrobe') {
        dressing = true;
        callbacksRef.current.onOpenWardrobe();
      } else if (currentPrompt.kind === 'bed') {
        callbacksRef.current.onSleep(currentPrompt.action === 'nap' ? 'nap' : 'sleep');
      } else if (currentPrompt.kind === 'visitor') {
        callbacksRef.current.onOpenVisitor();
      } else if (currentPrompt.kind === 'bedroom_door') {
        callbacksRef.current.onBedroomLocked();
      } else if (currentPrompt.kind === 'grove_gate') {
        callbacksRef.current.onBrambles();
      } else if (currentPrompt.kind === 'garden') {
        if (currentPrompt.action === 'harvest_garden') {
          for (const g of gardenMeshes) {
            if (g?.userData.ready) particles.spawnBurst(g.position.x, g.position.y + 0.3, g.position.z, 0xfff2c0, 10);
          }
          audioRef.current.playGatherChime();
          player.squashX = 1.18;
          player.squashY = 0.84;
          animator.harvest();
          callbacksRef.current.onHarvestGarden();
        } else {
          tendingGarden = true;
          // Face the nearest stretch of the bed while tending it.
          let best = world.gardenBedPos as THREE.Vector3;
          for (const ext of world.gardenExtensions) {
            if (ext.visible && ext.position.distanceToSquared(playerRig.root.position) < best.distanceToSquared(playerRig.root.position)) best = ext.position;
          }
          tendTarget.set(best.x, 0, best.z);
          callbacksRef.current.onOpenGarden();
        }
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
    let smokeTimer = 0;
    let emberTimer = 0;
    let fireflyTimer = 0;
    let stepCycleAccum = 0;

    for (let i = 0; i < 14; i++) {
      particles.spawn(
        'firefly',
        (Math.random() - 0.5) * 18,
        0.9 + Math.random() * 1.8,
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 0.25,
        0.04,
        (Math.random() - 0.5) * 0.25,
        5 + Math.random() * 4,
        0.35,
        0.1,
        0xffe493,
      );
    }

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

    // ---- Day and night, weather and seasons -------------------------------
    const light = createLightingFrame();
    let displayMinute = -1;
    const weatherMix = { rain: 0, mist: 0, snow: 0, drift: 0 };
    let driftKind: PrecipKind = 'leaves';
    const seasonNow = {
      ground: new THREE.Vector3(1, 1, 1),
      grass: new THREE.Vector3(1, 1, 1),
      pines: new THREE.Vector3(1, 1, 1),
      birches: new THREE.Vector3(1, 1, 1),
      snow: 0,
    };
    let seasonSnapped = false;
    const _seasonTarget = new THREE.Vector3();
    const GOLDEN_MINUTE = 17.5 * 60;
    const INTERIOR_SUN = new THREE.Color(0xffcc88);
    let lampLevel = 1;
    let fireflyWeather = true;
    /** 0..1, read by the character (lantern, yawns). */
    let lookNight = 0;

    function updateWorldLook(dt: number, elapsedSec: number) {
      const clock = progressRef.current.clock;
      const onTitle = phaseRef.current === 'title';
      const ph = photoRef.current;
      let targetMinute = onTitle ? GOLDEN_MINUTE : clock.minute;
      if (ph.active && ph.minuteOverride !== null) targetMinute = ph.minuteOverride;
      const weather = onTitle ? 'clear' : weatherAt(clock);
      const season = seasonOfDay(clock.day);

      // Follow the clock smoothly (it ticks once a second), the short way round midnight.
      if (displayMinute < 0) displayMinute = targetMinute;
      const diff = ((targetMinute - displayMinute + 2160) % 1440) - 720;
      displayMinute = (displayMinute + diff * (1 - Math.exp(-dt * 2.5)) + 1440) % 1440;
      sampleLighting(displayMinute, light);
      const nightness = light.stars;
      lookNight = onTitle ? 0 : nightness;

      // Weather fades in over a few seconds, except on the very first frame.
      const ease = seasonSnapped ? 1 - Math.exp(-dt * 0.45) : 1;
      weatherMix.rain += ((weather === 'rain' ? 1 : 0) - weatherMix.rain) * ease;
      weatherMix.mist += ((weather === 'fog' ? 1 : 0) - weatherMix.mist) * ease;
      weatherMix.snow += ((weather === 'snow' ? 1 : 0) - weatherMix.snow) * ease;
      const nextDrift: PrecipKind | null =
        weather === 'clear' && season === 'autumn' ? 'leaves' : weather === 'clear' && season === 'spring' ? 'petals' : null;
      if (nextDrift) driftKind = nextDrift;
      weatherMix.drift += ((nextDrift ? 0.7 : 0) - weatherMix.drift) * ease;
      const fogMul = applyWeather(light, weatherMix.rain, weatherMix.mist, weatherMix.snow);
      fireflyWeather = onTitle || firefliesOut({ day: clock.day, minute: displayMinute }, weather);

      // Snow and sun on a white world would glare: winter light is a little softer.
      const seasonLight = 1 - 0.28 * seasonNow.snow;
      light.sunIntensity *= seasonLight;
      light.hemiIntensity *= seasonLight;
      if (insideCabin) {
        // The room keeps its own warm firelit mood whatever the hour.
        sunLight.color.copy(INTERIOR_SUN);
        sunLight.intensity = 0.9;
        hemiLight.intensity = 0.38;
      } else {
        sunLight.color.copy(light.sunColor);
        sunLight.intensity = light.sunIntensity;
        hemiLight.color.copy(light.hemiSky);
        hemiLight.groundColor.copy(light.hemiGround);
        hemiLight.intensity = light.hemiIntensity;
      }
      sunLight.shadow.intensity = light.shadow;
      SUN_OFFSET.copy(light.sunOffset);
      (scene.background as THREE.Color).copy(light.fog);
      fog.color.copy(light.fog);
      fog.density = activeEffConfig.fogDensity * fogMul;
      scene.environmentIntensity = light.envIntensity;

      const sky = world.skyUniforms;
      sky.uHorizon.value.copy(light.horizon);
      sky.uMid.value.copy(light.mid);
      sky.uZenith.value.copy(light.zenith);
      sky.uSunColor.value.copy(light.glow);
      sky.uSunDir.value.copy(light.skyDir);
      sky.uStars.value = light.stars;
      const discDist = world.skyDome.scale.x * 0.8;
      world.sunSprite.position.copy(camera.position).addScaledVector(light.skyDir, discDist);
      world.sunSprite.scale.setScalar(light.discScale * (discDist / 76));
      world.sunSprite.material.color.copy(light.discColor);
      world.sunSprite.material.opacity = light.discOpacity;
      world.cloudMat.color.copy(light.cloud);
      world.cloudMat.emissive.copy(light.cloudEmissive);
      world.cloudMat.emissiveIntensity = light.cloudEmissiveIntensity;

      lampLevel = light.lamps;
      world.lanternGlowMat.emissiveIntensity = 0.25 + 1.1 * lampLevel;
      world.cabin.glowMat.emissiveIntensity = 0.35 + 1.1 * lampLevel;

      // Seasons ease in over a few seconds (the title shows the save's season straight away).
      const look = SEASON_LOOKS[season];
      const sEase = seasonSnapped ? 1 - Math.exp(-dt * 0.6) : 1;
      seasonSnapped = true;
      for (const key of ['ground', 'grass', 'pines', 'birches'] as const) {
        seasonNow[key].lerp(_seasonTarget.set(...look[key]), sEase);
        world.seasonTints[key].tint.value.copy(seasonNow[key]);
      }
      seasonNow.snow += (look.snow - seasonNow.snow) * sEase;
      for (const key of ['ground', 'grass', 'pines', 'birches'] as const) world.seasonTints[key].snow.value = seasonNow.snow;
      world.flowers.count = Math.round(world.totalFlowerCount * look.flowers);
      // Under snow only the tallest tufts poke through.
      world.grass.count = Math.round(world.totalGrassCount * activeEffConfig.grassRatio * (1 - 0.8 * seasonNow.snow));

      let kind: PrecipKind = driftKind;
      let amount = weatherMix.drift;
      if (weatherMix.rain > 0.02) {
        kind = 'rain';
        amount = weatherMix.rain;
      } else if (weatherMix.snow > 0.02) {
        kind = 'snow';
        amount = weatherMix.snow;
      }
      if (insideCabin) amount = 0;
      precipitation.update(elapsedSec, camera, kind, amount, activeEffConfig.pixelRatio);
      audioRef.current.setSoundscape({
        rain: weatherMix.rain,
        snow: weatherMix.snow,
        night: nightness,
        season,
        indoors: insideCabin,
        onTitle,
      });
    }

    function updateAmbientScene(dt: number, elapsedSec: number) {
      world.creekUniforms.uTime.value = elapsedSec;
      world.clouds.rotation.y = elapsedSec * 0.008;

      for (const rotor of spinningRotors) {
        rotor.rotation.z -= dt * 2.4;
      }

      const flicker =
        Math.sin(elapsedSec * 7.2) * 0.22 + Math.sin(elapsedSec * 12.6) * 0.14;
      world.campfire.fireLight.intensity = (3.1 + flicker) * (moodInside ? 0.75 : 1);
      world.campfire.flameGroup.scale.set(
        1 + flicker * 0.14,
        1 + flicker * 0.24,
        1 + flicker * 0.14,
      );
      world.cabin.porchLight.intensity =
        (2.35 + Math.sin(elapsedSec * 2.1) * 0.1) * (moodInside ? 0.7 : Math.min(1.3, Math.max(0.12, lampLevel)));

      const groveOpen = isGroveOpen(progressRef.current);
      world.groveGate.visible = !groveOpen;
      // Upgrades bought at the store show up in the world (Phase 4.5).
      const extraStretches = (gardenPlotCount(progressRef.current.upgrades) - 4) / 2;
      world.gardenExtensions.forEach((g, i) => (g.visible = i < extraStretches));
      const level = storeLevel(progressRef.current);
      world.stallLevel2.visible = level >= 2;
      world.stallLevel3.visible = level >= 3;
      world.pond.visible = hasUpgrade(progressRef.current, 'pond');
      world.interior.sideboard.visible = hasUpgrade(progressRef.current, 'cabin_shelf');
      const bedroomOpen = hasUpgrade(progressRef.current, 'cabin_bedroom');
      world.interior.bedroom.visible = bedroomOpen;
      world.interior.bedroomDoor.visible = !bedroomOpen;
      if (moodInside) {
        // The hanging lamp's light follows the player into the bedroom.
        world.cabin.porchLight.position.copy(
          isInBedroom(player.x - INTERIOR.x) ? world.interior.bedroomLampLocal : world.interior.lampLightLocal,
        );
      }
      for (const slotId of UPGRADE_SLOT_IDS) {
        const open = isSlotAvailable(progressRef.current, slotId);
        const plinth = world.upgradeSlotPlinths[slotId];
        if (plinth) plinth.visible = open;
        world.placementMarkers[slotId].visible = open && !progressRef.current.placedArtifacts[slotId];
      }
      if (visitorGroup) {
        const bob = visitorGroup.getObjectByName('bob');
        if (bob) bob.position.y = Math.abs(Math.sin(elapsedSec * 2.6)) * 0.06;
        const cup = visitorGroup.getObjectByName('cup');
        if (cup) {
          cup.position.y = 1.25 + Math.sin(elapsedSec * 1.8) * 0.05;
          cup.rotation.y = elapsedSec * 0.8;
        }
      }

      const clockNow = progressRef.current.clock;
      for (let i = 0; i < world.herbNodes.length; i++) {
        const node = world.herbNodes[i];
        const active =
          (node.area !== 'grove' || groveOpen) &&
          (node.area !== 'pond' || hasUpgrade(progressRef.current, 'pond')) &&
          isHerbSpawnActive(node.herbId, node.indexOfHerb, clockNow);
        node.active = active;
        if (node.collected) {
          node.respawnTimer -= dt;
          if (node.respawnTimer <= 0) node.collected = false;
        } else if (active) {
          node.mesh.rotation.z = Math.sin(elapsedSec * 1.6 + i) * 0.05;
        }
        node.mesh.visible = active && !node.collected;
      }

      // Grown garden plants bob gently and sparkle now and then.
      for (const g of gardenMeshes) {
        if (!g?.userData.ready) continue;
        g.rotation.z = Math.sin(elapsedSec * 2 + g.position.x * 3) * 0.06;
        if (Math.random() < dt * 0.8) particles.spawnBurst(g.position.x, g.position.y + 0.45, g.position.z, 0xfff2c0, 1);
      }

      smokeTimer += dt;
      if (smokeTimer >= 0.36) {
        smokeTimer = 0;
        const cTop = world.cabin.chimneyTop;
        particles.spawn(
          'smoke',
          cTop.x + (Math.random() - 0.5) * 0.25,
          cTop.y,
          cTop.z + (Math.random() - 0.5) * 0.25,
          0.18 + Math.random() * 0.12,
          0.85 + Math.random() * 0.25,
          -0.08,
          3.4,
          0.7,
          2.2,
          0xf2e4d5,
        );
      }

      emberTimer += dt;
      if (emberTimer >= 0.22) {
        emberTimer = 0;
        const fp = world.campfire.position;
        particles.spawn(
          'ember',
          fp.x + (Math.random() - 0.5) * 0.45,
          0.45,
          fp.z + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.35,
          1.1 + Math.random() * 0.6,
          (Math.random() - 0.5) * 0.35,
          1.4,
          0.32,
          0.03,
          0xffaa4c,
        );
      }

      fireflyTimer += dt;
      if (fireflyTimer >= 0.45 && fireflyWeather) {
        fireflyTimer = 0;
        // Around the player, so the wider meadow has fireflies too (none indoors)
        const fx = insideCabin ? 0 : player.x;
        const fz = insideCabin ? 0 : player.z;
        particles.spawn(
          'firefly',
          fx + (Math.random() - 0.5) * 22,
          0.7 + Math.random() * 1.9 + floorHeightAt(fx, fz),
          fz + (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 0.28,
          0.05,
          (Math.random() - 0.5) * 0.28,
          5.2,
          0.32,
          0.05,
          0xffe597,
        );
      }

      particles.update(dt);
    }

    function updateGameplay(dt: number, elapsedSec: number) {
      const relaxMode = relaxSpotRef.current;

      if (!modalOpenRef.current && !relaxMode) {
        if (keysHeld.has('KeyQ')) camYaw += 1.65 * dt;
        if (keysHeld.has('KeyR')) camYaw -= 1.65 * dt;
        if (keysHeld.has('KeyQ') || keysHeld.has('KeyR')) recenterYaw = null;
        if (recenterYaw !== null) {
          let diff = recenterYaw - camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          camYaw += diff * (1 - Math.exp(-7 * dt));
          if (Math.abs(diff) < 0.01) recenterYaw = null;
        }
        applyPadCamera(dt);
      }

      let inputX = 0;
      let inputZ = 0;
      if (!modalOpenRef.current && !relaxMode) {
        if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) inputZ += 1;
        if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) inputZ -= 1;
        if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) inputX -= 1;
        if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) inputX += 1;
      }

      const keyboardMoving = inputX !== 0 || inputZ !== 0;
      const isJog = keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight');
      let moveSpeed = isJog ? 5.6 : 3.9;
      // On-screen joystick, when the keyboard is not already steering.
      if (!keyboardMoving && touchMove.magnitude > 0 && !modalOpenRef.current && !relaxMode) {
        inputX = touchMove.x;
        inputZ = touchMove.z;
        moveSpeed = touchMoveSpeed(touchMove.magnitude, 3.9, 5.6);
      } else if (!keyboardMoving && padAnalog.moveMagnitude > 0 && !modalOpenRef.current && !relaxMode) {
        // Gamepad left stick: same walk-to-jog curve as the on-screen stick.
        inputX = padAnalog.moveX;
        inputZ = padAnalog.moveZ;
        moveSpeed = touchMoveSpeed(padAnalog.moveMagnitude, 3.9, 5.6);
      }
      if (touchMove.jumpRequested) {
        touchMove.jumpRequested = false;
        if (!modalOpenRef.current && !relaxMode) player.jumpBufferTimer = 0.12;
      }

      const len = Math.hypot(inputX, inputZ);
      let horizSpeed = 0;
      // Wading through the creek is slower (Phase 4.5)
      const underfoot = surfaceAt(player.x, player.z, insideCabin);
      if (underfoot === 'water' && player.grounded) moveSpeed *= WADE_SPEED;

      if (len > 0.01) {
        inputX /= len;
        inputZ /= len;

        _forwardVec.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _rightVec.set(Math.cos(camYaw), 0, -Math.sin(camYaw));

        const worldMoveX = _forwardVec.x * inputZ + _rightVec.x * inputX;
        const worldMoveZ = _forwardVec.z * inputZ + _rightVec.z * inputX;

        const nextX = player.x + worldMoveX * moveSpeed * dt;
        const nextZ = player.z + worldMoveZ * moveSpeed * dt;

        let resolved: { x: number; z: number };
        if (insideCabin) {
          const local = resolveInteriorCollision(
            nextX - INTERIOR.x,
            nextZ - INTERIOR.z,
            0.42,
            {
              sideboard: hasUpgrade(progressRef.current, 'cabin_shelf'),
              bedroom: hasUpgrade(progressRef.current, 'cabin_bedroom'),
            },
          );
          resolved = { x: local.x + INTERIOR.x, z: local.z + INTERIOR.z };
        } else {
          const pushed = resolvePlayerCollision(nextX, nextZ, 0.42, WORLD_BOXES, worldColliders());
          resolved = clampToOpenWorld(player.x, player.z, pushed.x, pushed.z, isGroveOpen(progressRef.current));
        }
        const movedDist = Math.hypot(resolved.x - player.x, resolved.z - player.z);
        horizSpeed = dt > 0 ? movedDist / dt : 0;
        player.x = resolved.x;
        player.z = resolved.z;
        player.walkDistance += movedDist;

        const targetYaw = Math.atan2(worldMoveX, worldMoveZ);
        let yawDiff = targetYaw - player.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        player.yaw += yawDiff * (1 - Math.exp(-12 * dt));

        stepCycleAccum += movedDist;
        if (stepCycleAccum >= 1.15 && player.grounded) {
          stepCycleAccum = 0;
          audioRef.current.playFootstep(underfoot);
          if (underfoot === 'water') {
            particles.spawnBurst(player.x, player.y + 0.12, player.z, 0xd6f1f4, 5);
          }
        }
      }

      if (player.grounded) {
        player.coyoteTimer = 0.1;
      } else {
        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
      }
      if (player.jumpBufferTimer > 0) {
        player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
      }

      if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0 && !modalOpenRef.current && !relaxMode) {
        player.vy = 5.4;
        player.grounded = false;
        player.coyoteTimer = 0;
        player.jumpBufferTimer = 0;
        player.squashX = 0.86;
        player.squashY = 1.16;
        audioRef.current.playHop();
      }

      const groundY = insideCabin ? INTERIOR.y : floorHeightAt(player.x, player.z);
      if (!player.grounded || player.y > groundY + 0.01) {
        player.vy -= 16.5 * dt;
        player.y += player.vy * dt;
        if (player.y <= groundY) {
          player.y = groundY;
          player.vy = 0;
          player.grounded = true;
          player.squashX = 1.18;
          player.squashY = 0.84;
        }
      } else {
        player.y = THREE.MathUtils.damp(player.y, groundY, 16, dt);
      }

      player.squashX = THREE.MathUtils.damp(player.squashX, 1, 14, dt);
      player.squashY = THREE.MathUtils.damp(player.squashY, 1, 14, dt);

      // ---- The character's pose (face, arms, actions) ---------------------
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
        const toTarget = Math.atan2(faceTarget.x - player.x, faceTarget.z - player.z);
        let d = toTarget - player.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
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
        wading: underfoot === 'water' && player.grounded,
        indoors: insideCabin,
        sitting: relaxMode !== null,
        tending: tendingGarden,
        hasWateringCan: hasUpgrade(progressNow, 'watering_can'),
        rain: weatherMix.rain,
        night: lookNight,
        cold: Math.max(seasonNow.snow, weatherMix.snow),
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
          playerRig.canSpout.getWorldPosition(_spoutPos);
          particles.spawnBurst(_spoutPos.x, _spoutPos.y, _spoutPos.z, 0xbfe6f2, 1);
        }
      }

      playerRig.root.position.set(player.x, player.y, player.z);
      playerRig.root.rotation.y = player.yaw;

      if (insideCabin && dressing) {
        // Close up on the character while changing clothes, from the dollhouse side.
        // Wide screens: panned right so the character stands left of the panel.
        // Tall screens (phones): further back and aimed low, so the character
        // shows above the panel at the bottom.
        const tall = camera.aspect < 1;
        const pan = tall ? 0 : 0.55;
        const back = tall ? 4.2 : 2.5;
        _camLookTarget.set(player.x + pan, player.y + (tall ? 0.15 : 0.85), player.z);
        const dx = dressCamera.x - player.x;
        const dz = dressCamera.z - player.z;
        const d = Math.hypot(dx, dz) || 1;
        _desiredCamPos.set(player.x + (dx / d) * back + pan, player.y + (tall ? 1.6 : 1.35), player.z + (dz / d) * back);
      } else if (insideCabin && isInBedroom(player.x - INTERIOR.x)) {
        // The bedroom has its own dollhouse camera; it glides over through the door.
        _camLookTarget.set(
          INTERIOR.x + BEDROOM_CAMERA.x + (player.x - INTERIOR.x - BEDROOM_CAMERA.x) * 0.35,
          INTERIOR.y + 0.8,
          INTERIOR.z + (player.z - INTERIOR.z) * 0.25 - 0.3,
        );
        _desiredCamPos.set(INTERIOR.x + BEDROOM_CAMERA.x, INTERIOR.y + BEDROOM_CAMERA.y, INTERIOR.z + BEDROOM_CAMERA.z);
      } else if (insideCabin) {
        // Fixed dollhouse camera in the room's front corner, gently following the player
        _camLookTarget.set(
          INTERIOR.x + (player.x - INTERIOR.x) * 0.35,
          INTERIOR.y + 0.8,
          INTERIOR.z + (player.z - INTERIOR.z) * 0.25 - 0.3,
        );
        _desiredCamPos.set(INTERIOR.x + INTERIOR_CAMERA.x, INTERIOR.y + INTERIOR_CAMERA.y, INTERIOR.z + INTERIOR_CAMERA.z);
      } else if (relaxMode === 'campfire') {
        const fp = world.campfire.position;
        _camLookTarget.set(fp.x - 0.5, 0.9, fp.z + 0.2);
        _desiredCamPos.set(fp.x - 4.4, 2.35, fp.z + 4.8);
      } else if (relaxMode === 'window') {
        const wp = world.cabin.windowBenchPos;
        _camLookTarget.set(wp.x - 1.2, 1.4, wp.z);
        _desiredCamPos.set(wp.x + 4.4, 2.4, wp.z + 4.6);
      } else {
        _camLookTarget.set(player.x, player.y + 1.25, player.z);
        const horizDist = Math.cos(camPitch) * camDist;
        const rawCamX = _camLookTarget.x + Math.sin(camYaw) * horizDist;
        const rawCamY = _camLookTarget.y + Math.sin(camPitch) * camDist;
        const rawCamZ = _camLookTarget.z + Math.cos(camYaw) * horizDist;

        const safeCam = clampCameraDistanceFromBox(
          _camLookTarget.x,
          _camLookTarget.y,
          _camLookTarget.z,
          rawCamX,
          rawCamY,
          rawCamZ,
        );
        // Keep the camera out of tree trunks and crowns too (Phase 4.5).
        const clearCam = pullCameraInFromObstacles(
          _camLookTarget.x,
          _camLookTarget.y,
          _camLookTarget.z,
          safeCam.x,
          safeCam.y,
          safeCam.z,
          world.cameraObstacles,
        );
        const camGround = Math.max(
          floorHeightAt(clearCam.x, clearCam.z) + 0.65,
          cameraMinYNearBridge(clearCam.x, clearCam.z),
        );
        _desiredCamPos.set(clearCam.x, Math.max(camGround, clearCam.y), clearCam.z);
      }

      const dampFactor = 1 - Math.exp(-8.5 * dt);
      if (snapCamera) {
        camera.position.copy(_desiredCamPos);
        snapCamera = false;
      } else {
        camera.position.lerp(_desiredCamPos, dampFactor);
      }
      camera.lookAt(_camLookTarget);
      // Snap to a 2 m grid so shadows do not shimmer while walking.
      if (insideCabin) sunLight.target.position.set(0, 0, 0);
      else sunLight.target.position.set(Math.round(player.x / 2) * 2, 0, Math.round(player.z / 2) * 2);
      sunLight.position.copy(sunLight.target.position).add(SUN_OFFSET);

      // Proximity evaluation for cozy interactions
      let bestPrompt: ActivePrompt | null = null;
      let bestDist = Infinity;

      const consider = (d: number, radius: number, prompt: ActivePrompt) => {
        if (d < radius && d < bestDist) {
          bestDist = d;
          bestPrompt = prompt;
        }
      };
      const placedMap = progressRef.current.placedArtifacts;
      const groveOpenNow = isGroveOpen(progressRef.current);

      if (insideCabin) {
        for (const node of world.herbNodes) node.ring.visible = false;
        consider(
          Math.hypot(player.x - (INTERIOR.x + INTERIOR_DOOR.x), player.z - (INTERIOR.z + INTERIOR_DOOR.z)),
          1.3,
          { id: 'cabin_exit', kind: 'cabin_door', action: 'leave_cabin' },
        );
        consider(
          Math.hypot(player.x - (INTERIOR.x + INTERIOR_WARDROBE.x), player.z - (INTERIOR.z + INTERIOR_WARDROBE.z + 0.55)),
          1.0,
          { id: 'wardrobe', kind: 'wardrobe', action: 'open_wardrobe' },
        );
        if (hasUpgrade(progressRef.current, 'cabin_bedroom')) {
          const minute = progressRef.current.clock.minute;
          // Evening and night: sleep until morning. Daytime: nap until evening.
          const sleepy = minute >= 18 * 60 || minute < 5 * 60;
          consider(
            Math.hypot(player.x - (INTERIOR.x + BEDROOM_BED_SPOT.x), player.z - (INTERIOR.z + BEDROOM_BED_SPOT.z)),
            1.1,
            { id: 'bed', kind: 'bed', action: sleepy ? 'sleep' : 'nap' },
          );
        } else {
          // The closed door in the east wall: say how to open the bedroom.
          consider(
            Math.hypot(player.x - (INTERIOR.x + INTERIOR.halfW), player.z - (INTERIOR.z + BEDROOM_DOOR_MID_Z)),
            1.2,
            { id: 'bedroom_door', kind: 'bedroom_door', action: 'inspect' },
          );
        }
        (Object.keys(world.placementSlotPositions) as PlacementSlotId[]).forEach((slotId) => {
          if (slotArea(slotId) !== 'cabin' || !isSlotAvailable(progressRef.current, slotId)) return;
          const sp = world.placementSlotPositions[slotId];
          consider(Math.hypot(player.x - sp.x, player.z - sp.z), 1.3, {
            id: slotId,
            kind: 'placement_slot',
            slotId,
            action: placedMap[slotId] ? 'swap' : 'place',
          });
        });
      } else {
      // 1. Nearby herbs
        for (const node of world.herbNodes) {
          if (node.collected || !node.active) {
            node.ring.visible = false;
            continue;
          }
          const d = Math.hypot(player.x - node.position.x, player.z - node.position.z);
          const mat = node.ring.material as THREE.MeshBasicMaterial;
          const opacity = herbRingOpacity(d, elapsedSec);
          node.ring.visible = opacity > 0;
          mat.opacity = opacity;
          if (d < HERB_GATHER_RADIUS) {
            if (d < bestDist) {
              bestDist = d;
              bestPrompt = {
                id: node.id,
                kind: 'herb',
                herbId: node.herbId,
                action: 'gather',
              };
            }
          }
        }

        // 2. Woodland Trading Stall
        const dStore = Math.hypot(
          player.x - world.storeStallPos.x,
          player.z - world.storeStallPos.z,
        );
        if (dStore < 2.6 && dStore < bestDist) {
          bestDist = dStore;
          bestPrompt = {
            id: 'store_stall',
            kind: 'store_stall',
            action: 'open_store',
          };
        }

        // 3. Porch Kettle
        const dKettle = Math.hypot(
          player.x - world.cabin.kettlePos.x,
          player.z - world.cabin.kettlePos.z,
        );
        if (dKettle < 2.0 && dKettle < bestDist) {
          bestDist = dKettle;
          bestPrompt = {
            id: 'kettle',
            kind: 'kettle',
            action: 'brew',
          };
        }

        // 4. Decor spots outdoors (grove spots once the grove is open)
        (Object.keys(world.placementSlotPositions) as PlacementSlotId[]).forEach((slotId) => {
          const area = slotArea(slotId);
          if (area === 'cabin' || !isSlotAvailable(progressRef.current, slotId)) return;
          const sp = world.placementSlotPositions[slotId];
          const dSlot = Math.hypot(player.x - sp.x, player.z - sp.z);
          if (dSlot < 1.85 && dSlot < bestDist) {
            bestDist = dSlot;
            bestPrompt = {
              id: slotId,
              kind: 'placement_slot',
              slotId,
              action: placedMap[slotId] ? 'swap' : 'place',
            };
          }
        });

        // 5. Campfire Bench
        const dFire = Math.hypot(
          player.x - (world.campfire.position.x - 1.2),
          player.z - (world.campfire.position.z + 1.3),
        );
        if (dFire < 2.35 && dFire < bestDist) {
          bestDist = dFire;
          bestPrompt = {
            id: 'campfire_rest',
            kind: 'campfire',
            action: relaxMode === 'campfire' ? 'stand_up' : 'relax_fire',
          };
        }

        // 6. Window Bench
        const dWin = Math.hypot(
          player.x - world.cabin.windowBenchPos.x,
          player.z - world.cabin.windowBenchPos.z,
        );
        if (dWin < 2.1 && dWin < bestDist) {
          bestDist = dWin;
          bestPrompt = {
            id: 'window_rest',
            kind: 'window_bench',
            action: relaxMode === 'window' ? 'stand_up' : 'rest_window',
          };
        }


        // 7. Cabin door
        consider(Math.hypot(player.x - world.cabinDoorPos.x, player.z - world.cabinDoorPos.z), 1.25, {
          id: 'cabin_door',
          kind: 'cabin_door',
          action: 'enter_cabin',
        });

        // 8. Visitor waiting by the path
        if (visitorGroup && visitorId) {
          consider(Math.hypot(player.x - visitorPos.x, player.z - visitorPos.z), 2.0, {
            id: `visitor_${visitorId}`,
            kind: 'visitor',
            visitorId,
            action: 'greet_visitor',
          });
        }

        // 9. Garden bed (and its extra stretches): harvest what is ready, otherwise tend it
        let dGarden = Math.hypot(player.x - world.gardenBedPos.x, player.z - world.gardenBedPos.z);
        for (const ext of world.gardenExtensions) {
          if (ext.visible) dGarden = Math.min(dGarden, Math.hypot(player.x - ext.position.x, player.z - ext.position.z) + 0.4);
        }
        consider(dGarden, 2.0, {
          id: 'garden',
          kind: 'garden',
          action: readyPlotCount(progressRef.current) > 0 ? 'harvest_garden' : 'tend_garden',
        });

        // 10. Brambles on the far side of the footbridge
        if (!groveOpenNow) {
          consider(Math.hypot(player.x - world.groveGatePos.x, player.z - world.groveGatePos.z), 2.6, {
            id: 'grove_gate',
            kind: 'grove_gate',
            action: 'inspect',
          });
        }
      }

      currentPrompt = bestPrompt;
      const nextPromptKey = bestPrompt ? `${bestPrompt.id}:${bestPrompt.action}` : '';
      if (nextPromptKey !== lastPromptId) {
        lastPromptId = nextPromptKey;
        callbacksRef.current.onPromptChange(bestPrompt);
      }

      if (interactJustPressed && !modalOpenRef.current) {
        executeActiveInteraction();
      }
      interactJustPressed = false;
    }

    // ---- Photo mode: a free camera that orbits a point the player moves around ----
    const photoTarget = new THREE.Vector3();
    let photoWasActive = false;
    let captureRequested = false;
    capturePhotoRef.current = () => {
      captureRequested = true;
    };

    function updatePhotoCamera(dt: number) {
      if (!photoWasActive) {
        photoWasActive = true;
        photoTarget.set(player.x, player.y + 1.2, player.z);
        callbacksRef.current.onPromptChange(null);
        lastPromptId = '';
      }
      let ix = 0;
      let iz = 0;
      if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) iz += 1;
      if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) iz -= 1;
      if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) ix -= 1;
      if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) ix += 1;
      if (ix === 0 && iz === 0 && touchMove.magnitude > 0) {
        ix = touchMove.x;
        iz = touchMove.z;
      } else if (ix === 0 && iz === 0 && padAnalog.moveMagnitude > 0) {
        ix = padAnalog.moveX;
        iz = padAnalog.moveZ;
      }
      touchMove.jumpRequested = false;
      if (keysHeld.has('KeyQ')) camYaw += 1.65 * dt;
      applyPadCamera(dt);
      const len = Math.hypot(ix, iz);
      if (len > 0.01) {
        const speed = (keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight') ? 7 : 3.6) * Math.min(1, len);
        _forwardVec.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _rightVec.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
        photoTarget.x += (_forwardVec.x * iz + _rightVec.x * ix) / len * speed * dt;
        photoTarget.z += (_forwardVec.z * iz + _rightVec.z * ix) / len * speed * dt;
        const dx = photoTarget.x - player.x;
        const dz = photoTarget.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d > PHOTO_RANGE) {
          photoTarget.x = player.x + (dx / d) * PHOTO_RANGE;
          photoTarget.z = player.z + (dz / d) * PHOTO_RANGE;
        }
      }
      const floorY = insideCabin ? INTERIOR.y : floorHeightAt(photoTarget.x, photoTarget.z);
      photoTarget.y = THREE.MathUtils.damp(photoTarget.y, floorY + 1.1, 6, dt);
      const horiz = Math.cos(camPitch) * camDist;
      _desiredCamPos.set(
        photoTarget.x + Math.sin(camYaw) * horiz,
        photoTarget.y + Math.sin(camPitch) * camDist,
        photoTarget.z + Math.cos(camYaw) * horiz,
      );
      const minY = (insideCabin ? INTERIOR.y : floorHeightAt(_desiredCamPos.x, _desiredCamPos.z)) + 0.25;
      _desiredCamPos.y = Math.max(minY, _desiredCamPos.y);
      camera.position.lerp(_desiredCamPos, 1 - Math.exp(-10 * dt));
      camera.lookAt(photoTarget);
      playerRig.root.visible = !photoRef.current.hidePlayer;
    }

    function leavePhotoMode() {
      photoWasActive = false;
      camPitch = THREE.MathUtils.clamp(camPitch, PLAY_PITCH[0], PLAY_PITCH[1]);
      camDist = THREE.MathUtils.clamp(camDist, PLAY_DIST[0], PLAY_DIST[1]);
      playerRig.root.visible = true;
      resetTouchMove();
      keysHeld.clear();
      interactJustPressed = false;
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
        updatePhotoCamera(dt);
      } else if (activePhase === 'playing') {
        if (photoWasActive) leavePhotoMode();
        updateAmbientScene(dt, elapsedSec);
        updateGameplay(dt, elapsedSec);
      }

      if (moodInside !== insideCabin) applyInteriorMood(insideCabin);
      world.skyDome.position.copy(camera.position);
      updateWorldLook(dt, elapsedSec);
      sunLight.position.copy(sunLight.target.position).add(SUN_OFFSET);

      renderer.info.reset();
      if (activeEffConfig.postProcessingEnabled && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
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
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeldInputs);
      document.removeEventListener('visibilitychange', clearHeldInputs);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      releaseMouse();
      window.removeEventListener('resize', onResize);

      particles.dispose();
      precipitation.dispose();
      for (const gm of gardenMeshes) if (gm) disposeGroup(gm);
      cupGeo.dispose();
      cupMat.dispose();
      teaGeo.dispose();
      teaMat.dispose();
      world.dispose();
      textures.dispose();
      envTex.dispose();
      composer.dispose();
      extraEffects.dispose();
      gradePass.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 h-full w-full" />;
}
