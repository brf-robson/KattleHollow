import * as THREE from 'three';
import type { CozyProgressState, PlayerMotionState } from '../types';
import {
  BRIDGE_RAIL_BOXES,
  CABIN_BOX,
  clampToOpenWorld,
  floorHeightAt,
  resolvePlayerCollision,
  surfaceAt,
} from '../worldMath';
import type { CircleCollider } from '../types';
import { INTERIOR, resolveInteriorCollision } from '../interior';
import { hasUpgrade, isGroveOpen } from '../cozyLoop';
import { WADE_SPEED } from '../../data/surfaces';
import { devTuning } from '../devTuning';
import { touchMove, touchMoveSpeed } from '../touchInput';
import { padAnalog } from '../gamepadInput';
import { cameraGroundAxes, wrapAngle } from './cameraRig';

/** The cabin and the footbridge rails. */
const WORLD_BOXES = [CABIN_BOX, ...BRIDGE_RAIL_BOXES];
const WALK_SPEED = 3.9;
const JOG_SPEED = 5.6;
const PLAYER_RADIUS = 0.42;
const JUMP_SPEED = 5.4;
const GRAVITY = 16.5;
/** Metres walked between footstep sounds. */
const STEP_LENGTH = 1.15;

export interface PlayerStepInput {
  dt: number;
  keys: ReadonlySet<string>;
  /** False in menus and while sitting: the player stands still. */
  canMove: boolean;
  camYaw: number;
  insideCabin: boolean;
  progress: CozyProgressState;
  colliders: CircleCollider[];
}

export interface PlayerStepResult {
  /** Ground speed this frame, metres per second. */
  horizSpeed: number;
  underfoot: ReturnType<typeof surfaceAt>;
  /** A footstep landed this frame. */
  footstep: boolean;
  /** The player hopped this frame. */
  hopped: boolean;
}

/**
 * Moves the player one frame: walking or jogging from the keyboard, the
 * on-screen joystick or the left stick (in that order), collisions, turning
 * to face the way they go, hop with coyote time and a jump buffer, gravity
 * and the squash and stretch that goes with them.
 */
export function stepPlayer(player: PlayerMotionState, stepCycle: { distance: number }, s: PlayerStepInput): PlayerStepResult {
  const { dt, keys, canMove } = s;
  let inputX = 0;
  let inputZ = 0;
  if (canMove) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
  }

  const keyboardMoving = inputX !== 0 || inputZ !== 0;
  const isJog = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let moveSpeed = isJog ? JOG_SPEED : WALK_SPEED;
  // On-screen joystick, when the keyboard is not already steering.
  if (!keyboardMoving && touchMove.magnitude > 0 && canMove) {
    inputX = touchMove.x;
    inputZ = touchMove.z;
    moveSpeed = touchMoveSpeed(touchMove.magnitude, WALK_SPEED, JOG_SPEED);
  } else if (!keyboardMoving && padAnalog.moveMagnitude > 0 && canMove) {
    // Gamepad left stick: same walk-to-jog curve as the on-screen stick.
    inputX = padAnalog.moveX;
    inputZ = padAnalog.moveZ;
    moveSpeed = touchMoveSpeed(padAnalog.moveMagnitude, WALK_SPEED, JOG_SPEED);
  }
  if (touchMove.jumpRequested) {
    touchMove.jumpRequested = false;
    if (canMove) player.jumpBufferTimer = 0.12;
  }

  // Wading through the creek is slower (Phase 4.5)
  const underfoot = surfaceAt(player.x, player.z, s.insideCabin);
  const result: PlayerStepResult = { horizSpeed: 0, underfoot, footstep: false, hopped: false };
  if (underfoot === 'water' && player.grounded) moveSpeed *= WADE_SPEED;
  moveSpeed *= devTuning.speed;

  const len = Math.hypot(inputX, inputZ);
  if (len > 0.01) {
    inputX /= len;
    inputZ /= len;
    const { forward, right } = cameraGroundAxes(s.camYaw);
    const worldMoveX = forward.x * inputZ + right.x * inputX;
    const worldMoveZ = forward.z * inputZ + right.z * inputX;
    const nextX = player.x + worldMoveX * moveSpeed * dt;
    const nextZ = player.z + worldMoveZ * moveSpeed * dt;

    let resolved: { x: number; z: number };
    if (s.insideCabin) {
      const local = resolveInteriorCollision(nextX - INTERIOR.x, nextZ - INTERIOR.z, PLAYER_RADIUS, {
        sideboard: hasUpgrade(s.progress, 'cabin_shelf'),
        bedroom: hasUpgrade(s.progress, 'cabin_bedroom'),
      });
      resolved = { x: local.x + INTERIOR.x, z: local.z + INTERIOR.z };
    } else {
      const pushed = resolvePlayerCollision(nextX, nextZ, PLAYER_RADIUS, WORLD_BOXES, s.colliders);
      resolved = clampToOpenWorld(player.x, player.z, pushed.x, pushed.z, isGroveOpen(s.progress));
    }
    const movedDist = Math.hypot(resolved.x - player.x, resolved.z - player.z);
    result.horizSpeed = dt > 0 ? movedDist / dt : 0;
    player.x = resolved.x;
    player.z = resolved.z;
    player.walkDistance += movedDist;

    const yawDiff = wrapAngle(Math.atan2(worldMoveX, worldMoveZ) - player.yaw);
    player.yaw += yawDiff * (1 - Math.exp(-12 * dt));

    stepCycle.distance += movedDist;
    if (stepCycle.distance >= STEP_LENGTH && player.grounded) {
      stepCycle.distance = 0;
      result.footstep = true;
    }
  }

  player.coyoteTimer = player.grounded ? 0.1 : Math.max(0, player.coyoteTimer - dt);
  if (player.jumpBufferTimer > 0) player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0 && canMove) {
    player.vy = JUMP_SPEED;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashX = 0.86;
    player.squashY = 1.16;
    result.hopped = true;
  }

  const groundY = s.insideCabin ? INTERIOR.y : floorHeightAt(player.x, player.z);
  if (!player.grounded || player.y > groundY + 0.01) {
    player.vy -= GRAVITY * dt;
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
  return result;
}
