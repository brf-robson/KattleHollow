import * as THREE from 'three';
import type { PlayerMotionState } from '../types';
import { floorHeightAt } from '../worldMath';
import { INTERIOR } from '../interior';
import { touchMove } from '../touchInput';
import { padAnalog } from '../gamepadInput';
import type { PlayerPreferences } from '../preferences';
import { PHOTO_RANGE, cameraGroundAxes, type CameraControls } from './cameraRig';

/**
 * Photo mode: a free camera that orbits a point the player moves around with
 * the movement keys, stick or joystick, up to PHOTO_RANGE from the character.
 */
export function createPhotoCamera(camera: THREE.PerspectiveCamera) {
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();

  /** Photo mode just opened: start looking at the character. */
  const start = (player: PlayerMotionState) => {
    target.set(player.x, player.y + 1.2, player.z);
  };

  const update = (
    dt: number,
    cam: CameraControls,
    keys: ReadonlySet<string>,
    player: PlayerMotionState,
    insideCabin: boolean,
    prefs: PlayerPreferences,
  ) => {
    let ix = 0;
    let iz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    if (ix === 0 && iz === 0 && touchMove.magnitude > 0) {
      ix = touchMove.x;
      iz = touchMove.z;
    } else if (ix === 0 && iz === 0 && padAnalog.moveMagnitude > 0) {
      ix = padAnalog.moveX;
      iz = padAnalog.moveZ;
    }
    touchMove.jumpRequested = false;
    if (keys.has('KeyQ')) cam.yaw += 1.65 * dt;
    cam.applyPad(dt, prefs);
    const len = Math.hypot(ix, iz);
    if (len > 0.01) {
      const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7 : 3.6) * Math.min(1, len);
      const { forward, right } = cameraGroundAxes(cam.yaw);
      target.x += ((forward.x * iz + right.x * ix) / len) * speed * dt;
      target.z += ((forward.z * iz + right.z * ix) / len) * speed * dt;
      const dx = target.x - player.x;
      const dz = target.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d > PHOTO_RANGE) {
        target.x = player.x + (dx / d) * PHOTO_RANGE;
        target.z = player.z + (dz / d) * PHOTO_RANGE;
      }
    }
    const floorY = insideCabin ? INTERIOR.y : floorHeightAt(target.x, target.z);
    target.y = THREE.MathUtils.damp(target.y, floorY + 1.1, 6, dt);
    const horiz = Math.cos(cam.pitch) * cam.dist;
    desired.set(
      target.x + Math.sin(cam.yaw) * horiz,
      target.y + Math.sin(cam.pitch) * cam.dist,
      target.z + Math.cos(cam.yaw) * horiz,
    );
    const minY = (insideCabin ? INTERIOR.y : floorHeightAt(desired.x, desired.z)) + 0.25;
    desired.y = Math.max(minY, desired.y);
    camera.position.lerp(desired, 1 - Math.exp(-10 * dt));
    camera.lookAt(target);
  };

  return { start, update };
}
