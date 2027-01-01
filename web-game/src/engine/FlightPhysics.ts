import * as THREE from 'three';
import { FlightTuning } from '../types/game';

export interface FlightInput {
  steerX: number; // -1..1 (bank/turn)
  steerY: number; // -1..1 (negative = dive, positive = climb)
  isDiving: boolean;
  flapTriggered: boolean;
}

export interface FlightState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  pitchDeg: number;
  yawDeg: number;
  rollDeg: number;
  forwardSpeed: number;
  flapCharges: number;
  flapCooldownTimer: number;
  flapAnimTimer: number;
  solarCharge: number; // 0..1 built while holding Sun Dive
  isStalling: boolean;
  inBoundaryWind: boolean;
}

const TEMP_FORWARD = new THREE.Vector3();
const TEMP_UP = new THREE.Vector3();
const TEMP_TARGET_VEL = new THREE.Vector3();
const TEMP_QUAT = new THREE.Quaternion();
const TEMP_EULER = new THREE.Euler(0, 0, 0, 'YXZ');

export class FlightPhysics {
  public state: FlightState;
  private tuning: FlightTuning;

  constructor(tuning: FlightTuning, startPos: THREE.Vector3, startYawDeg = 0) {
    this.tuning = tuning;
    this.state = {
      position: startPos.clone(),
      velocity: new THREE.Vector3(0, 0, -tuning.vCruise),
      pitchDeg: 0,
      yawDeg: startYawDeg,
      rollDeg: 0,
      forwardSpeed: tuning.vCruise,
      flapCharges: tuning.maxFlapCharges,
      flapCooldownTimer: 0,
      flapAnimTimer: 0,
      solarCharge: 0,
      isStalling: false,
      inBoundaryWind: false
    };
  }

  public setTuning(tuning: FlightTuning): void {
    this.tuning = tuning;
    this.state.flapCharges = Math.min(this.state.flapCharges, tuning.maxFlapCharges);
  }

  public reset(pos: THREE.Vector3, yawDeg = 0): void {
    this.state.position.copy(pos);
    this.state.pitchDeg = 0;
    this.state.yawDeg = yawDeg;
    this.state.rollDeg = 0;
    TEMP_EULER.set(0, THREE.MathUtils.degToRad(yawDeg), 0, 'YXZ');
    TEMP_QUAT.setFromEuler(TEMP_EULER);
    TEMP_FORWARD.set(0, 0, -1).applyQuaternion(TEMP_QUAT);
    this.state.velocity.copy(TEMP_FORWARD).multiplyScalar(this.tuning.vCruise);
    this.state.forwardSpeed = this.tuning.vCruise;
    this.state.flapCharges = this.tuning.maxFlapCharges;
    this.state.flapCooldownTimer = 0;
    this.state.flapAnimTimer = 0;
    this.state.solarCharge = 0;
    this.state.isStalling = false;
    this.state.inBoundaryWind = false;
  }

  public addBoostImpulse(direction: THREE.Vector3, strength: number, refillFlap = false): void {
    this.state.velocity.addScaledVector(direction, strength);
    const maxCap = this.tuning.vMax * 1.15;
    if (this.state.velocity.length() > maxCap) {
      this.state.velocity.setLength(maxCap);
    }
    if (refillFlap) {
      this.state.flapCharges = Math.min(this.tuning.maxFlapCharges, this.state.flapCharges + 1);
    }
  }

  public applyThermalUpdraft(upAccel: number, pullToCenter: THREE.Vector3, dt: number): void {
    this.state.velocity.y += upAccel * dt;
    this.state.velocity.addScaledVector(pullToCenter, dt);
  }

  public step(input: FlightInput, dt: number, boundsRadius = 110, floorY = 6, ceilingY = 180): void {
    const s = this.state;
    const t = this.tuning;

    // 1. Flap charge regeneration & burst
    if (s.flapCharges < t.maxFlapCharges) {
      s.flapCooldownTimer += dt;
      if (s.flapCooldownTimer >= t.flapRechargeSec) {
        s.flapCooldownTimer = 0;
        s.flapCharges++;
      }
    } else {
      s.flapCooldownTimer = 0;
    }

    if (s.flapAnimTimer > 0) {
      s.flapAnimTimer = Math.max(0, s.flapAnimTimer - dt);
    }

    if (input.flapTriggered && s.flapCharges > 0) {
      s.flapCharges--;
      s.flapAnimTimer = 0.42;
      TEMP_EULER.set(
        THREE.MathUtils.degToRad(s.pitchDeg),
        THREE.MathUtils.degToRad(s.yawDeg),
        THREE.MathUtils.degToRad(s.rollDeg),
        'YXZ'
      );
      TEMP_QUAT.setFromEuler(TEMP_EULER);
      TEMP_FORWARD.set(0, 0, -1).applyQuaternion(TEMP_QUAT);
      s.velocity.addScaledVector(TEMP_FORWARD, t.flapImpulse * 0.72);
      s.velocity.y += t.flapImpulse * 0.52;
    }

    // 2. Pitch, Roll & Bank-to-Turn Coupling
    const divePitchBias = input.isDiving ? -26 : 0;
    const targetPitchDelta = (input.steerY * t.pitchSpeed + divePitchBias) * dt;
    s.pitchDeg = THREE.MathUtils.clamp(s.pitchDeg + targetPitchDelta, -65, 55);

    if (Math.abs(input.steerY) < 0.05 && !input.isDiving) {
      // Gentle return toward slight glide trim (-2 deg)
      s.pitchDeg = THREE.MathUtils.lerp(s.pitchDeg, -2, dt * 0.85);
    }

    const targetRoll = -input.steerX * t.maxBankAngleDeg;
    if (Math.abs(input.steerX) > 0.05) {
      s.rollDeg = THREE.MathUtils.lerp(s.rollDeg, targetRoll, dt * 4.6);
    } else {
      // Auto-level wings on release
      s.rollDeg = THREE.MathUtils.lerp(s.rollDeg, 0, dt * t.autoLevelSpeed);
    }

    const bankSin = Math.sin(THREE.MathUtils.degToRad(-s.rollDeg));
    s.yawDeg += bankSin * (t.yawFromBankDegPerSec * 0.85) * dt;

    // 3. Soft Wind-Wall Boundary Pushback (No instant-death walls)
    const radialDistSq = s.position.x * s.position.x;
    if (radialDistSq > boundsRadius * boundsRadius) {
      s.inBoundaryWind = true;
      const inwardSign = s.position.x > 0 ? 1 : -1;
      // Gently turn yaw back toward center (-Z forward corridor)
      const desiredYaw = inwardSign > 0 ? 25 : -25;
      s.yawDeg = THREE.MathUtils.lerp(s.yawDeg, desiredYaw, dt * 2.2);
      s.velocity.x -= inwardSign * 18 * dt;
    } else {
      s.inBoundaryWind = false;
    }

    // Build orientation vectors
    TEMP_EULER.set(
      THREE.MathUtils.degToRad(s.pitchDeg),
      THREE.MathUtils.degToRad(s.yawDeg),
      THREE.MathUtils.degToRad(s.rollDeg),
      'YXZ'
    );
    TEMP_QUAT.setFromEuler(TEMP_EULER);
    TEMP_FORWARD.set(0, 0, -1).applyQuaternion(TEMP_QUAT).normalize();
    TEMP_UP.set(0, 1, 0).applyQuaternion(TEMP_QUAT).normalize();

    const speed = s.velocity.length();
    s.forwardSpeed = Math.max(0, s.velocity.dot(TEMP_FORWARD));

    // 4. Stall threshold check
    s.isStalling = s.forwardSpeed < t.vMin;
    if (s.isStalling) {
      s.pitchDeg = THREE.MathUtils.lerp(s.pitchDeg, -18, dt * 2.4);
    }

    // 5. Aerodynamic Lift, Gravity & Energy Conservation (Dive <-> Climb)
    const velNorm = speed > 0.01 ? s.velocity.clone().divideScalar(speed) : TEMP_FORWARD;
    const aoaDot = TEMP_FORWARD.dot(velNorm);
    const aoaFactor = THREE.MathUtils.clamp(aoaDot * 0.5 + 0.5, 0, 1);

    // Lift calibrated so cruise speed balances effective gravity
    const cruiseLiftNeeded = Math.abs(t.gravityEffective);
    const kLift = cruiseLiftNeeded / (t.vCruise * t.vCruise * 0.95);
    const rawLift = kLift * s.forwardSpeed * s.forwardSpeed * aoaFactor;
    const liftAccel = s.isStalling ? rawLift * 0.25 : Math.min(cruiseLiftNeeded * 1.45, rawLift);

    s.velocity.addScaledVector(TEMP_UP, liftAccel * dt);
    s.velocity.y += t.gravityEffective * dt;

    // Diving energy gain + Solar Charge buildup
    const diveDot = Math.max(0, -TEMP_FORWARD.y);
    if (diveDot > 0.02 || input.isDiving) {
      const diveMult = input.isDiving ? 1.35 : 1.0;
      const diveAccel = Math.max(0.25, diveDot) * t.diveAcceleration * diveMult;
      s.velocity.addScaledVector(TEMP_FORWARD, diveAccel * dt);
      if (input.isDiving) {
        s.solarCharge = Math.min(1, s.solarCharge + dt * 0.75);
      }
    } else {
      s.solarCharge = Math.max(0, s.solarCharge - dt * 0.5);
    }

    // Climb bleed (converts kinetic speed into potential altitude)
    if (s.velocity.y > 0.5 && speed > t.vMin) {
      const bleed = s.velocity.y * t.climbBleedFactor * dt;
      const newSpeed = Math.max(t.vMin, speed - bleed);
      s.velocity.setLength(newSpeed);
    }

    // Quadratic aerodynamic drag
    const bankRad = Math.abs(THREE.MathUtils.degToRad(s.rollDeg));
    const totalDrag = (t.baseDrag + bankRad * t.inducedDragMultiplier) * s.velocity.lengthSq() * 0.015;
    if (s.velocity.length() > 0.1) {
      s.velocity.addScaledVector(velNorm, -totalDrag * dt);
    }

    // 6. Anti-Drift Velocity Alignment (Bird flies where its beak points)
    const clampedSpeed = THREE.MathUtils.clamp(s.velocity.length(), t.vMin * 0.85, t.vMax);
    TEMP_TARGET_VEL.copy(TEMP_FORWARD).multiplyScalar(clampedSpeed);
    const alignAlpha = THREE.MathUtils.clamp(
      t.velocityAlignRate * THREE.MathUtils.clamp(s.forwardSpeed / t.vCruise, 0.35, 1.2) * dt,
      0,
      1
    );
    s.velocity.lerp(TEMP_TARGET_VEL, alignAlpha);

    // 7. Integrate Position & Soft Ceiling/Floor Cushion
    s.position.addScaledVector(s.velocity, dt);

    if (s.position.y < floorY) {
      s.position.y = floorY;
      if (s.velocity.y < 0) s.velocity.y = Math.abs(s.velocity.y) * 0.25 + 2.5;
      s.pitchDeg = Math.max(s.pitchDeg, 6);
    } else if (s.position.y > ceilingY) {
      s.position.y = ceilingY;
      if (s.velocity.y > 0) s.velocity.y *= 0.2;
      s.pitchDeg = Math.min(s.pitchDeg, -8);
    }
  }

  public getOrientationQuaternion(out: THREE.Quaternion): THREE.Quaternion {
    TEMP_EULER.set(
      THREE.MathUtils.degToRad(this.state.pitchDeg),
      THREE.MathUtils.degToRad(this.state.yawDeg),
      THREE.MathUtils.degToRad(this.state.rollDeg),
      'YXZ'
    );
    return out.setFromEuler(TEMP_EULER);
  }
}
