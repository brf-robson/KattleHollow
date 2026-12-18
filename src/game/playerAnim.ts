/**
 * The main character's animation (character pass, after v0.4.0).
 *
 * PlayerAnimator turns what the character is doing (walking, running, in the
 * air, gathering, drinking, sitting by the fire...) into a PlayerPose: angles
 * for the arms, boots, head and body, which face to show and which item is in
 * hand. It has no three.js in it, so the poses can be tested; playerRig.ts
 * applies a pose to the meshes.
 */
import { drinkPose, smoothstep } from './worldMath';

/** One arm, angles in radians. Mirrored for the left and right side by the rig. */
export interface ArmPose {
  /** Raises the arm forward (negative) or back (positive) at the shoulder. */
  pitch: number;
  /** Lifts the arm out to the side. */
  spread: number;
  /** Turns a raised arm in towards the middle of the body. */
  inward: number;
  /** Bends the elbow (negative brings the forearm forward and up). */
  elbow: number;
}

export interface BootPose {
  pitch: number;
  /** Extra offset from the boot's rest position (sitting moves them forward). */
  y: number;
  z: number;
}

export type EyeShape = 'open' | 'happy' | 'closed';
export type MouthShape = 'smile' | 'grin' | 'o';

export interface PlayerPose {
  bodyY: number;
  /** Forward lean of the whole body (positive leans forward). */
  lean: number;
  /** Small sideways shake (shivering). */
  roll: number;
  /** Breathing: vertical scale of the torso. */
  breathe: number;
  headYaw: number;
  /** Positive nods down, negative tips the head back. */
  headPitch: number;
  armL: ArmPose;
  armR: ArmPose;
  bootL: BootPose;
  bootR: BootPose;
  eyes: EyeShape;
  /** 0 = shut for a blink, 1 = open. Only used with 'open' eyes. */
  eyeOpen: number;
  mouth: MouthShape;
  /** 0..1, how pink the cheeks are. */
  blush: number;
  /** Swing of the scarf ends (radians back from hanging). */
  scarfSwing: number;
  /** Scarf size: 1, or bigger in winter. */
  scarfScale: number;
  items: {
    cup: boolean;
    /** How far the cup is tipped towards the mouth, 0..1. */
    cupTip: number;
    basket: boolean;
    can: boolean;
    /** How far the watering can is tipped to pour, 0..1. */
    canTip: number;
    umbrella: boolean;
  };
  /** 0..1, how bright the lantern on the backpack glows. */
  lanternGlow: number;
}

/** What the game tells the animator each frame. */
export interface AnimInput {
  dt: number;
  elapsed: number;
  /** Horizontal speed in m/s. */
  speed: number;
  grounded: boolean;
  /** Vertical speed, positive going up. */
  vy: number;
  wading: boolean;
  indoors: boolean;
  /** Sitting by the campfire or on the window bench. */
  sitting: boolean;
  /** The garden screen is open: the character tends the bed. */
  tending: boolean;
  /** The watering can upgrade is bought, so tending uses it. */
  hasWateringCan: boolean;
  /** 0..1 */
  rain: number;
  /** 0..1, 1 = deep night. */
  night: number;
  /** 0..1, how wintry it is (snow on the ground). */
  cold: number;
  /** Seconds into the drink animation, or -1. */
  drinkTime: number;
}

/** Running starts a little above the walking speed (walk 3.9 m/s, jog 5.6 m/s). */
export const RUN_SPEED = 4.6;
export const GATHER_DURATION = 0.95;
export const BASKET_DURATION = 1.7;
export const HAPPY_DURATION = 1.8;
export const CHEER_DURATION = 1.5;
export const YAWN_DURATION = 2.2;

const REST_ARM: ArmPose = { pitch: 0.05, spread: 0.12, inward: 0, elbow: -0.12 };
const REST_BOOT: BootPose = { pitch: 0, y: 0, z: 0 };

export function restPose(): PlayerPose {
  return {
    bodyY: 0,
    lean: 0,
    roll: 0,
    breathe: 1,
    headYaw: 0,
    headPitch: 0,
    armL: { ...REST_ARM },
    armR: { ...REST_ARM },
    bootL: { ...REST_BOOT },
    bootR: { ...REST_BOOT },
    eyes: 'open',
    eyeOpen: 1,
    mouth: 'smile',
    blush: 0.35,
    scarfSwing: 0,
    scarfScale: 1,
    items: { cup: false, cupTip: 0, basket: false, can: false, canTip: 0, umbrella: false },
    lanternGlow: 0,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpArm(out: ArmPose, to: ArmPose, t: number): void {
  out.pitch = lerp(out.pitch, to.pitch, t);
  out.spread = lerp(out.spread, to.spread, t);
  out.inward = lerp(out.inward, to.inward, t);
  out.elbow = lerp(out.elbow, to.elbow, t);
}

/** Cup at the chest (lift 0) to cup at the mouth (lift 1), for the right arm. */
export function cupArm(lift: number): ArmPose {
  return {
    pitch: lerp(-0.6, -1.3, lift),
    spread: 0,
    inward: lerp(0.45, 0.75, lift),
    elbow: lerp(-1.3, -1.75, lift),
  };
}

/**
 * Gathering a herb, `t` seconds in: crouch, reach down with the right hand,
 * stand up again. Returns 0..1 for how deep the crouch is.
 */
export function gatherDepth(t: number): number {
  if (t < 0 || t >= GATHER_DURATION) return 0;
  const down = smoothstep(0, 0.3, t);
  const up = 1 - smoothstep(0.55, GATHER_DURATION, t);
  return Math.min(down, up);
}

/** Arms up and a little bounce, `t` seconds into a cheer. Returns 0..1. */
export function cheerAmount(t: number): number {
  if (t < 0 || t >= CHEER_DURATION) return 0;
  return Math.min(smoothstep(0, 0.2, t), 1 - smoothstep(CHEER_DURATION - 0.35, CHEER_DURATION, t));
}

/** Hand at the mouth during a yawn, `t` seconds in. Returns 0..1. */
export function yawnAmount(t: number): number {
  if (t < 0 || t >= YAWN_DURATION) return 0;
  return Math.min(smoothstep(0, 0.45, t), 1 - smoothstep(YAWN_DURATION - 0.5, YAWN_DURATION, t));
}

/** Holds the timers between frames (blinks, looking round, actions). */
export class PlayerAnimator {
  private readonly pose = restPose();
  private readonly rand: () => number;
  private walkPhase = 0;
  private moveBlend = 0;
  private runBlend = 0;
  private sitBlend = 0;
  private tendBlend = 0;
  private umbrellaBlend = 0;
  private coldBlend = 0;
  private idleTime = 0;
  private blinkIn: number;
  private blinkTime = -1;
  private lookIn: number;
  private lookTime = -1;
  private lookTarget = 0;
  private headYaw = 0;
  private gatherTime = -1;
  private basketTime = -1;
  private happyTime = -1;
  private cheerTime = -1;
  private yawnTime = -1;
  private yawnIn: number;
  private glow = 0;

  constructor(rand: () => number = Math.random) {
    this.rand = rand;
    this.blinkIn = 2 + rand() * 2;
    this.lookIn = 4 + rand() * 3;
    this.yawnIn = 6 + rand() * 6;
  }

  /** Bent down to pick a herb, basket in the other hand. */
  gather(): void {
    this.gatherTime = 0;
    this.basketTime = 0;
    this.happy();
  }

  /** Picked the garden: basket and a smile, no crouch (the bed is waist high). */
  harvest(): void {
    this.basketTime = 0;
    this.happy();
  }

  /** A short happy face (sold something, finished a task). */
  happy(): void {
    this.happyTime = 0;
  }

  /** Both arms up: a milestone was reached. */
  cheer(): void {
    this.cheerTime = 0;
    this.happyTime = 0;
  }

  /** True while an action plays that should not be cut by walking off. */
  get busy(): boolean {
    return this.gatherTime >= 0;
  }

  update(input: AnimInput): PlayerPose {
    const { dt, elapsed } = input;
    const p = this.pose;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);

    // ---- Timers ----------------------------------------------------------
    const advance = (t: number, end: number) => (t < 0 ? -1 : t + dt >= end ? -1 : t + dt);
    this.gatherTime = advance(this.gatherTime, GATHER_DURATION);
    this.basketTime = advance(this.basketTime, BASKET_DURATION);
    this.happyTime = advance(this.happyTime, HAPPY_DURATION);
    this.cheerTime = advance(this.cheerTime, CHEER_DURATION);
    this.yawnTime = advance(this.yawnTime, YAWN_DURATION);

    const moving = input.speed > 0.4 && input.grounded;
    const drinking = input.drinkTime >= 0;
    const acting = drinking || this.gatherTime >= 0 || this.cheerTime >= 0;
    if (moving || !input.grounded || acting || input.sitting || input.tending) this.idleTime = 0;
    else this.idleTime += dt;

    this.moveBlend = lerp(this.moveBlend, moving ? 1 : 0, ease(10));
    const runTarget = moving ? smoothstep(RUN_SPEED - 0.3, RUN_SPEED + 0.5, input.speed) : 0;
    this.runBlend = lerp(this.runBlend, runTarget, ease(6));
    this.sitBlend = lerp(this.sitBlend, input.sitting ? 1 : 0, ease(5));
    this.tendBlend = lerp(this.tendBlend, input.tending && !input.sitting ? 1 : 0, ease(6));
    const umbrellaUp = input.rain > 0.45 && !input.indoors && !input.sitting && !input.tending && this.cheerTime < 0;
    this.umbrellaBlend = lerp(this.umbrellaBlend, umbrellaUp ? 1 : 0, ease(4));
    this.coldBlend = lerp(this.coldBlend, input.indoors ? 0 : input.cold, ease(1.5));
    this.glow = lerp(this.glow, input.indoors ? 0 : smoothstep(0.25, 0.75, input.night), ease(2));

    // Steps: the phase follows the speed so the feet keep up with the ground.
    this.walkPhase += input.speed * dt * lerp(3.4, 2.9, this.runBlend);

    // ---- Body and legs ---------------------------------------------------
    const swingAmp = lerp(0.38, 0.72, this.runBlend) * this.moveBlend;
    const step = Math.sin(this.walkPhase);
    p.bodyY = Math.abs(step) * lerp(0.05, 0.085, this.runBlend) * this.moveBlend;
    p.lean = 0.14 * this.runBlend * this.moveBlend;
    p.roll = 0;
    p.breathe = 1 + Math.sin(elapsed * 2.1) * 0.018 * (1 - this.moveBlend);
    p.bootL.pitch = step * swingAmp;
    p.bootR.pitch = -step * swingAmp;
    p.bootL.y = p.bootR.y = 0;
    p.bootL.z = p.bootR.z = 0;

    // Arms swing against the legs; running bends the elbows.
    const armAmp = lerp(0.5, 0.95, this.runBlend) * this.moveBlend;
    const elbow = lerp(-0.18, -1.15, this.runBlend * this.moveBlend);
    const spread = input.wading ? 0.45 : 0.12;
    p.armL.pitch = step * armAmp + 0.05;
    p.armR.pitch = -step * armAmp + 0.05;
    p.armL.spread = p.armR.spread = spread;
    p.armL.inward = p.armR.inward = 0.1 * this.runBlend;
    p.armL.elbow = p.armR.elbow = elbow;
    // Idle: arms sway a touch with the breath.
    const sway = Math.sin(elapsed * 2.1) * 0.03 * (1 - this.moveBlend);
    p.armL.spread += sway;
    p.armR.spread += sway;

    // In the air: arms out, boots tucked.
    if (!input.grounded) {
      const air = input.vy > 0 ? 1 : 0.75;
      p.armL.spread = p.armR.spread = 0.75 * air;
      p.armL.pitch = p.armR.pitch = -0.45 * air;
      p.armL.elbow = p.armR.elbow = -0.5;
      p.bootL.pitch = 0.35;
      p.bootR.pitch = -0.25;
    }

    // ---- Face ------------------------------------------------------------
    p.eyes = 'open';
    p.mouth = 'smile';
    p.blush = 0.35;
    p.headPitch = 0;

    // Blinking
    if (this.blinkTime >= 0) {
      this.blinkTime += dt;
      if (this.blinkTime > 0.14) this.blinkTime = -1;
    } else {
      this.blinkIn -= dt;
      if (this.blinkIn <= 0) {
        this.blinkTime = 0;
        this.blinkIn = 2.2 + this.rand() * 3;
      }
    }
    p.eyeOpen = this.blinkTime >= 0 ? Math.abs(1 - this.blinkTime / 0.07) : 1;

    // Looking round when standing still for a while
    if (this.idleTime > 2) {
      if (this.lookTime >= 0) {
        this.lookTime += dt;
        if (this.lookTime > 1.8) {
          this.lookTime = -1;
          this.lookTarget = 0;
          this.lookIn = 4 + this.rand() * 4;
        }
      } else {
        this.lookIn -= dt;
        if (this.lookIn <= 0) {
          this.lookTime = 0;
          this.lookTarget = (this.rand() < 0.5 ? -1 : 1) * (0.45 + this.rand() * 0.3);
        }
      }
    } else {
      this.lookTime = -1;
      this.lookTarget = 0;
    }
    this.headYaw = lerp(this.headYaw, this.lookTarget, ease(4));
    p.headYaw = this.headYaw;

    // Yawning late at night when standing about
    if (this.yawnTime < 0 && input.night > 0.7 && this.idleTime > 3 && !input.indoors) {
      this.yawnIn -= dt;
      if (this.yawnIn <= 0) {
        this.yawnTime = 0;
        this.yawnIn = 14 + this.rand() * 10;
      }
    }

    // ---- Items -----------------------------------------------------------
    p.items.cup = false;
    p.items.cupTip = 0;
    p.items.basket = this.basketTime >= 0;
    p.items.can = false;
    p.items.canTip = 0;
    p.items.umbrella = this.umbrellaBlend > 0.5;
    p.lanternGlow = this.glow;
    p.scarfScale = 1 + 0.35 * this.coldBlend;
    p.scarfSwing = 0.15 + this.moveBlend * lerp(0.25, 0.7, this.runBlend) + Math.sin(elapsed * 7 + this.walkPhase) * 0.08 * this.moveBlend;
    if (!input.grounded) p.scarfSwing += 0.3;

    // Basket hangs from the left hand.
    if (p.items.basket) {
      lerpArm(p.armL, { pitch: -0.35, spread: 0.18, inward: 0.1, elbow: -0.7 }, 0.85);
    }

    // Umbrella held up in the left hand.
    if (this.umbrellaBlend > 0.02 && !p.items.basket) {
      lerpArm(p.armL, { pitch: -2.25, spread: 0.12, inward: 0.35, elbow: -0.6 }, this.umbrellaBlend);
    }

    // Shivering in the cold when standing still (arms hug the body).
    const shiver = this.coldBlend * (1 - this.moveBlend) * (input.grounded ? 1 : 0);
    if (shiver > 0.05 && !input.sitting && !input.tending) {
      p.roll = Math.sin(elapsed * 38) * 0.018 * shiver;
      lerpArm(p.armR, { pitch: -0.85, spread: 0, inward: 0.95, elbow: -1.4 }, shiver * 0.9);
      if (this.umbrellaBlend < 0.5 && !p.items.basket) {
        lerpArm(p.armL, { pitch: -0.85, spread: 0, inward: 0.95, elbow: -1.4 }, shiver * 0.9);
      }
    }

    // ---- Actions (strongest last) ----------------------------------------
    // Tending the garden bed: kneel, or water it with the can.
    if (this.tendBlend > 0.01) {
      const k = this.tendBlend;
      if (input.hasWateringCan) {
        p.items.can = k > 0.5;
        p.items.canTip = 0.5 + 0.5 * Math.sin(elapsed * 2.4);
        lerpArm(p.armR, { pitch: -0.95, spread: 0.05, inward: 0.2, elbow: -0.35 }, k);
        p.lean = lerp(p.lean, 0.12, k);
      } else {
        // Patting the soil with both hands.
        const pat = Math.sin(elapsed * 5) * 0.15;
        p.bodyY = lerp(p.bodyY, -0.16, k);
        p.lean = lerp(p.lean, 0.38, k);
        lerpArm(p.armL, { pitch: -1.0 + pat, spread: 0.1, inward: 0.25, elbow: -0.3 }, k);
        lerpArm(p.armR, { pitch: -1.0 - pat, spread: 0.1, inward: 0.25, elbow: -0.3 }, k);
      }
      p.headPitch = lerp(p.headPitch, 0.25, k);
    }

    // Sitting by the fire or on the window bench.
    if (this.sitBlend > 0.01) {
      const s = this.sitBlend;
      p.bodyY = lerp(p.bodyY, -0.27, s);
      p.lean = lerp(p.lean, -0.05, s);
      for (const boot of [p.bootL, p.bootR]) {
        boot.pitch = lerp(boot.pitch, -1.25, s);
        boot.y = lerp(boot.y, 0.03, s);
        boot.z = lerp(boot.z, 0.3, s);
      }
      // Hands resting on the knees
      lerpArm(p.armL, { pitch: -0.75, spread: 0.05, inward: 0.15, elbow: -0.35 }, s);
      lerpArm(p.armR, { pitch: -0.75, spread: 0.05, inward: 0.15, elbow: -0.35 }, s);
      p.eyes = this.idleTime > 6 && Math.sin(elapsed * 0.4) > 0.6 ? 'closed' : 'open';
    }

    // Gathering a herb: crouch and reach.
    const g = gatherDepth(this.gatherTime);
    if (g > 0) {
      p.bodyY = lerp(p.bodyY, -0.17, g);
      p.lean = lerp(p.lean, 0.45, g);
      p.headPitch = lerp(p.headPitch, 0.3, g);
      lerpArm(p.armR, { pitch: -1.25, spread: 0.05, inward: 0.3, elbow: -0.15 }, g);
      p.bootL.pitch = lerp(p.bootL.pitch, 0.25, g);
      p.bootR.pitch = lerp(p.bootR.pitch, -0.2, g);
    }

    // Yawning: hand to the mouth, head back.
    const y = yawnAmount(this.yawnTime);
    if (y > 0) {
      lerpArm(p.armR, { pitch: -1.3, spread: 0, inward: 0.85, elbow: -1.75 }, y);
      p.headPitch = lerp(p.headPitch, -0.2, y);
      if (y > 0.5) {
        p.eyes = 'closed';
        p.mouth = 'o';
      }
    }

    // Drinking tea: cup to the mouth, eyes shut, cosy.
    if (drinking) {
      const pose = drinkPose(input.drinkTime);
      if (pose.visible) {
        p.items.cup = true;
        p.items.cupTip = pose.lift;
        lerpArm(p.armR, cupArm(pose.lift), 1);
        p.lean = -pose.lean;
        p.headPitch = -0.12 * pose.lift;
        if (pose.lift > 0.6) p.eyes = 'closed';
        p.blush = 0.35 + 0.45 * pose.lift;
      }
    }

    // Cheering: both arms up and a bounce.
    const c = cheerAmount(this.cheerTime);
    if (c > 0) {
      const bounce = Math.abs(Math.sin(this.cheerTime * 9)) * 0.08;
      p.bodyY = Math.max(p.bodyY, bounce * c);
      lerpArm(p.armL, { pitch: -2.85, spread: 0.45, inward: 0, elbow: -0.25 }, c);
      lerpArm(p.armR, { pitch: -2.85, spread: 0.45, inward: 0, elbow: -0.25 }, c);
      p.headPitch = lerp(p.headPitch, -0.15, c);
      p.items.umbrella = false;
    }

    // Happy face after gathering, selling or a milestone.
    if (this.happyTime >= 0 && p.eyes === 'open') {
      p.eyes = 'happy';
      p.mouth = 'grin';
      p.blush = Math.max(p.blush, 0.8);
    }

    return p;
  }
}
