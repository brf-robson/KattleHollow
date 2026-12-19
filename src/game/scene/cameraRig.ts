import * as THREE from 'three';
import type { PlayerMotionState } from '../types';
import {
  cameraMinYNearBridge,
  clampCameraDistanceFromBox,
  floorHeightAt,
  pullCameraInFromObstacles,
  type CameraObstacle,
} from '../worldMath';
import { BEDROOM_CAMERA, INTERIOR, INTERIOR_CAMERA, isInBedroom } from '../interior';
import { dragToCameraDelta, type PlayerPreferences } from '../preferences';
import { PAD_LOOK_PITCH_SPEED, PAD_LOOK_YAW_SPEED, padAnalog } from '../gamepadInput';
import { pinchZoom } from '../touchInput';

export const PLAY_DIST: [number, number] = [4.2, 11.5];
export const PLAY_PITCH: [number, number] = [0.14, 1.05];
export const PHOTO_DIST: [number, number] = [1.6, 22];
export const PHOTO_PITCH: [number, number] = [-0.25, 1.45];
/** How far the photo camera may wander from the character. */
export const PHOTO_RANGE = 18;

const DEFAULT_YAW = 0.38;
const DEFAULT_PITCH = 0.33;
const DEFAULT_DIST = 8.4;

/** Wraps an angle difference into -PI..PI. */
export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * The orbit camera's angles and distance, turned by mouse, fingers, the
 * right stick and the keyboard. Photo mode allows a wider range.
 */
export class CameraControls {
  yaw = DEFAULT_YAW;
  pitch = DEFAULT_PITCH;
  dist = DEFAULT_DIST;
  /** V (R3 on a controller) eases the camera round behind the player. */
  recenterYaw: number | null = null;
  /** Photo mode is on: wider pitch and zoom limits. */
  photo = false;

  private get pitchRange() {
    return this.photo ? PHOTO_PITCH : PLAY_PITCH;
  }
  private get distRange() {
    return this.photo ? PHOTO_DIST : PLAY_DIST;
  }

  reset(): void {
    this.yaw = DEFAULT_YAW;
    this.pitch = DEFAULT_PITCH;
    this.dist = DEFAULT_DIST;
    this.recenterYaw = null;
  }

  save(): { yaw: number; pitch: number; dist: number } {
    return { yaw: this.yaw, pitch: this.pitch, dist: this.dist };
  }

  restore(s: { yaw: number; pitch: number; dist: number }): void {
    this.yaw = s.yaw;
    this.pitch = s.pitch;
    this.dist = s.dist;
  }

  /** A mouse or finger drag of dx, dy pixels. */
  drag(dx: number, dy: number, prefs: PlayerPreferences): void {
    const delta = dragToCameraDelta(dx, dy, prefs);
    this.yaw += delta.yaw;
    const [minP, maxP] = this.pitchRange;
    this.pitch = THREE.MathUtils.clamp(this.pitch + delta.pitch, minP, maxP);
  }

  wheel(deltaY: number): void {
    const [minD, maxD] = this.distRange;
    this.dist = THREE.MathUtils.clamp(this.dist + deltaY * 0.0045, minD, maxD);
  }

  pinch(fromSpan: number, toSpan: number): void {
    const [minD, maxD] = this.distRange;
    this.dist = pinchZoom(this.dist, fromSpan, toSpan, minD, maxD);
  }

  /** Right stick turns the camera, triggers zoom (gameplay and photo mode). */
  applyPad(dt: number, prefs: PlayerPreferences): void {
    if (padAnalog.lookX === 0 && padAnalog.lookY === 0 && padAnalog.zoom === 0) return;
    const s = prefs.cameraSensitivity;
    this.yaw -= padAnalog.lookX * PAD_LOOK_YAW_SPEED * s * dt * (prefs.invertCameraX ? -1 : 1);
    const [minP, maxP] = this.pitchRange;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + padAnalog.lookY * PAD_LOOK_PITCH_SPEED * s * dt * (prefs.invertCameraY ? -1 : 1),
      minP,
      maxP,
    );
    const [minD, maxD] = this.distRange;
    this.dist = THREE.MathUtils.clamp(this.dist + padAnalog.zoom * 5 * dt, minD, maxD);
  }

  /** Q and R turn the camera; a pending recentre eases it behind the player. */
  applyKeys(dt: number, keys: ReadonlySet<string>): void {
    if (keys.has('KeyQ')) this.yaw += 1.65 * dt;
    if (keys.has('KeyR')) this.yaw -= 1.65 * dt;
    if (keys.has('KeyQ') || keys.has('KeyR')) this.recenterYaw = null;
    if (this.recenterYaw !== null) {
      const diff = wrapAngle(this.recenterYaw - this.yaw);
      this.yaw += diff * (1 - Math.exp(-7 * dt));
      if (Math.abs(diff) < 0.01) this.recenterYaw = null;
    }
  }

  /** Back from photo mode: pull the camera into the normal play range. */
  leavePhoto(): void {
    this.photo = false;
    this.pitch = THREE.MathUtils.clamp(this.pitch, PLAY_PITCH[0], PLAY_PITCH[1]);
    this.dist = THREE.MathUtils.clamp(this.dist, PLAY_DIST[0], PLAY_DIST[1]);
  }
}

export interface FollowCameraInput {
  player: PlayerMotionState;
  cam: CameraControls;
  insideCabin: boolean;
  /** At the wardrobe: close up on the character. */
  dressing: boolean;
  /** Where the dressing camera looks from. */
  dressCamera: THREE.Vector3;
  relaxSpot: 'campfire' | 'window' | null;
  aspect: number;
  campfirePos: THREE.Vector3;
  windowBenchPos: THREE.Vector3;
  obstacles: readonly CameraObstacle[];
}

/**
 * Where the camera wants to be (`outPos`) and look (`outLook`) this frame:
 * close up at the wardrobe, the dollhouse views in the cabin, the benches'
 * framed views, or orbiting the player outdoors (kept out of the cabin,
 * trees and ground).
 */
export function followCameraTarget(f: FollowCameraInput, outPos: THREE.Vector3, outLook: THREE.Vector3): void {
  const { player, cam } = f;
  if (f.insideCabin && f.dressing) {
    // Close up on the character while changing clothes, from the dollhouse side.
    // Wide screens: panned right so the character stands left of the panel.
    // Tall screens (phones): further back and aimed low, so the character
    // shows above the panel at the bottom.
    const tall = f.aspect < 1;
    const pan = tall ? 0 : 0.55;
    const back = tall ? 4.2 : 2.5;
    outLook.set(player.x + pan, player.y + (tall ? 0.15 : 0.85), player.z);
    const dx = f.dressCamera.x - player.x;
    const dz = f.dressCamera.z - player.z;
    const d = Math.hypot(dx, dz) || 1;
    outPos.set(player.x + (dx / d) * back + pan, player.y + (tall ? 1.6 : 1.35), player.z + (dz / d) * back);
  } else if (f.insideCabin && isInBedroom(player.x - INTERIOR.x)) {
    // The bedroom has its own dollhouse camera; it glides over through the door.
    outLook.set(
      INTERIOR.x + BEDROOM_CAMERA.x + (player.x - INTERIOR.x - BEDROOM_CAMERA.x) * 0.35,
      INTERIOR.y + 0.8,
      INTERIOR.z + (player.z - INTERIOR.z) * 0.25 - 0.3,
    );
    outPos.set(INTERIOR.x + BEDROOM_CAMERA.x, INTERIOR.y + BEDROOM_CAMERA.y, INTERIOR.z + BEDROOM_CAMERA.z);
  } else if (f.insideCabin) {
    // Fixed dollhouse camera in the room's front corner, gently following the player
    outLook.set(
      INTERIOR.x + (player.x - INTERIOR.x) * 0.35,
      INTERIOR.y + 0.8,
      INTERIOR.z + (player.z - INTERIOR.z) * 0.25 - 0.3,
    );
    outPos.set(INTERIOR.x + INTERIOR_CAMERA.x, INTERIOR.y + INTERIOR_CAMERA.y, INTERIOR.z + INTERIOR_CAMERA.z);
  } else if (f.relaxSpot === 'campfire') {
    const fp = f.campfirePos;
    outLook.set(fp.x - 0.5, 0.9, fp.z + 0.2);
    outPos.set(fp.x - 4.4, 2.35, fp.z + 4.8);
  } else if (f.relaxSpot === 'window') {
    const wp = f.windowBenchPos;
    outLook.set(wp.x - 1.2, 1.4, wp.z);
    outPos.set(wp.x + 4.4, 2.4, wp.z + 4.6);
  } else {
    outLook.set(player.x, player.y + 1.25, player.z);
    const horizDist = Math.cos(cam.pitch) * cam.dist;
    const safeCam = clampCameraDistanceFromBox(
      outLook.x,
      outLook.y,
      outLook.z,
      outLook.x + Math.sin(cam.yaw) * horizDist,
      outLook.y + Math.sin(cam.pitch) * cam.dist,
      outLook.z + Math.cos(cam.yaw) * horizDist,
    );
    // Keep the camera out of tree trunks and crowns too (Phase 4.5).
    const clearCam = pullCameraInFromObstacles(outLook.x, outLook.y, outLook.z, safeCam.x, safeCam.y, safeCam.z, f.obstacles);
    const camGround = Math.max(floorHeightAt(clearCam.x, clearCam.z) + 0.65, cameraMinYNearBridge(clearCam.x, clearCam.z));
    outPos.set(clearCam.x, Math.max(camGround, clearCam.y), clearCam.z);
  }
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

/** Unit vectors along the ground for "forward" and "right" as the camera sees them. */
export function cameraGroundAxes(yaw: number): { forward: THREE.Vector3; right: THREE.Vector3 } {
  _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  _right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  return { forward: _forward, right: _right };
}
