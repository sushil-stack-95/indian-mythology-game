import * as THREE from 'three';

export type JatayuAnimState =
  | 'idle'
  | 'takeoff'
  | 'flap'
  | 'flying'
  | 'glide'
  | 'dive'
  | 'landing'
  | 'combat';

export const JATAYU_CLIP_NAMES: Record<JatayuAnimState, string> = {
  idle: 'JATAYU_IDLE',
  takeoff: 'JATAYU_TAKEOFF',
  flap: 'JATAYU_WING_FLAP',
  flying: 'JATAYU_FLYING',
  glide: 'JATAYU_FLY_GLIDE',
  dive: 'JATAYU_DIVE',
  landing: 'JATAYU_LANDING',
  combat: 'JATAYU_COMBAT_STRIKE'
};

type BoneEulerDeg = [number, number, number];
type PoseMap = Record<string, BoneEulerDeg>;

interface KeyframePose {
  time: number;
  bones: PoseMap;
}

const TEMP_EULER = new THREE.Euler(0, 0, 0, 'XYZ');
const TEMP_QUAT = new THREE.Quaternion();

/**
 * Note on Jatayu Bone Axes (Right-handed Three.js: Forward = -Z, Up = +Y, Right = +X):
 * - wing_L extends along -X: positive rotation.z lifts wing UP, negative rotation.z sweeps wing DOWN;
 *   positive rotation.y sweeps wing BACKWARD toward tail.
 * - wing_R extends along +X: negative rotation.z lifts wing UP, positive rotation.z sweeps wing DOWN;
 *   negative rotation.y sweeps wing BACKWARD toward tail.
 * - body / neck_head / tail: positive rotation.x pitches nose UP, negative pitches nose DOWN.
 * - leg_L / leg_R: positive rotation.x tucks legs backward toward tail; negative extends forward to land.
 */
function buildClipFromPoses(name: string, duration: number, keyframes: KeyframePose[]): THREE.AnimationClip {
  const boneTimes = new Map<string, number[]>();
  const boneQuats = new Map<string, number[]>();

  const boneNames = new Set<string>();
  for (const kf of keyframes) {
    for (const b of Object.keys(kf.bones)) boneNames.add(b);
  }

  for (const b of boneNames) {
    boneTimes.set(b, []);
    boneQuats.set(b, []);
  }

  for (const kf of keyframes) {
    for (const b of boneNames) {
      const deg = kf.bones[b] ?? [0, 0, 0];
      TEMP_EULER.set(
        THREE.MathUtils.degToRad(deg[0]),
        THREE.MathUtils.degToRad(deg[1]),
        THREE.MathUtils.degToRad(deg[2]),
        'XYZ'
      );
      TEMP_QUAT.setFromEuler(TEMP_EULER);
      boneTimes.get(b)!.push(kf.time);
      boneQuats.get(b)!.push(TEMP_QUAT.x, TEMP_QUAT.y, TEMP_QUAT.z, TEMP_QUAT.w);
    }
  }

  const tracks: THREE.KeyframeTrack[] = [];
  for (const b of boneNames) {
    tracks.push(
      new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, boneTimes.get(b)!, boneQuats.get(b)!)
    );
  }

  return new THREE.AnimationClip(name, duration, tracks);
}

/**
 * Generates all 8 articulated eagle AnimationClips matching the Jatayu Stage 3 skeleton spec.
 */
export function buildJatayuAnimationClips(): Record<JatayuAnimState, THREE.AnimationClip> {
  // 1. IDLE: subtle breathing, alert head scan, relaxed perched/hover wings
  const idle = buildClipFromPoses(JATAYU_CLIP_NAMES.idle, 3.2, [
    {
      time: 0.0,
      bones: {
        body: [0, 0, 0],
        neck_head: [2, 0, 0],
        wing_L: [0, 4, -8],
        wing_R: [0, -4, 8],
        wing_tip_L: [0, 6, -6],
        wing_tip_R: [0, -6, 6],
        tail: [-4, 0, 0],
        leg_L: [18, 0, 0],
        leg_R: [18, 0, 0],
        foot_L: [-15, 0, 0],
        foot_R: [-15, 0, 0]
      }
    },
    {
      time: 0.8,
      bones: {
        body: [2.5, 0, 0],
        neck_head: [-2, 6, 2],
        wing_L: [0, 4, -5],
        wing_R: [0, -4, 5],
        wing_tip_L: [0, 5, -4],
        wing_tip_R: [0, -5, 4],
        tail: [-1, 0, 0],
        leg_L: [18, 0, 0],
        leg_R: [18, 0, 0],
        foot_L: [-15, 0, 0],
        foot_R: [-15, 0, 0]
      }
    },
    {
      time: 1.6,
      bones: {
        body: [0.5, 0, 0],
        neck_head: [1, -6, -2],
        wing_L: [0, 4, -8],
        wing_R: [0, -4, 8],
        wing_tip_L: [0, 6, -6],
        wing_tip_R: [0, -6, 6],
        tail: [-4, 0, 0],
        leg_L: [18, 0, 0],
        leg_R: [18, 0, 0],
        foot_L: [-15, 0, 0],
        foot_R: [-15, 0, 0]
      }
    },
    {
      time: 2.4,
      bones: {
        body: [-1.8, 0, 0],
        neck_head: [3, 3, 1],
        wing_L: [0, 4, -10],
        wing_R: [0, -4, 10],
        wing_tip_L: [0, 7, -7],
        wing_tip_R: [0, -7, 7],
        tail: [-6, 0, 0],
        leg_L: [18, 0, 0],
        leg_R: [18, 0, 0],
        foot_L: [-15, 0, 0],
        foot_R: [-15, 0, 0]
      }
    },
    {
      time: 3.2,
      bones: {
        body: [0, 0, 0],
        neck_head: [2, 0, 0],
        wing_L: [0, 4, -8],
        wing_R: [0, -4, 8],
        wing_tip_L: [0, 6, -6],
        wing_tip_R: [0, -6, 6],
        tail: [-4, 0, 0],
        leg_L: [18, 0, 0],
        leg_R: [18, 0, 0],
        foot_L: [-15, 0, 0],
        foot_R: [-15, 0, 0]
      }
    }
  ]);

  // 2. WING FLAP: forceful symmetrical articulated downstroke + wrist-lagged upstroke
  const flap = buildClipFromPoses(JATAYU_CLIP_NAMES.flap, 0.64, [
    {
      time: 0.0,
      bones: {
        body: [-3, 0, 0],
        neck_head: [3, 0, 0],
        wing_L: [0, 2, 16],
        wing_R: [0, -2, -16],
        wing_tip_L: [0, 4, 8],
        wing_tip_R: [0, -4, -8],
        tail: [2, 0, 0],
        leg_L: [34, 0, 0],
        leg_R: [34, 0, 0]
      }
    },
    {
      time: 0.18,
      bones: {
        body: [4, 0, 0],
        neck_head: [-2, 0, 0],
        wing_L: [0, 10, 44],
        wing_R: [0, -10, -44],
        wing_tip_L: [0, 8, -22],
        wing_tip_R: [0, -8, 22],
        tail: [-4, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    },
    {
      time: 0.36,
      bones: {
        body: [-5, 0, 0],
        neck_head: [4, 0, 0],
        wing_L: [0, -4, -42],
        wing_R: [0, 4, 42],
        wing_tip_L: [0, 6, 20],
        wing_tip_R: [0, -6, -20],
        tail: [5, 0, 0],
        leg_L: [32, 0, 0],
        leg_R: [32, 0, 0]
      }
    },
    {
      time: 0.52,
      bones: {
        body: [-1, 0, 0],
        neck_head: [2, 0, 0],
        wing_L: [0, 6, -12],
        wing_R: [0, -6, 12],
        wing_tip_L: [0, 10, -18],
        wing_tip_R: [0, -10, 18],
        tail: [1, 0, 0],
        leg_L: [34, 0, 0],
        leg_R: [34, 0, 0]
      }
    },
    {
      time: 0.64,
      bones: {
        body: [-3, 0, 0],
        neck_head: [3, 0, 0],
        wing_L: [0, 2, 16],
        wing_R: [0, -2, -16],
        wing_tip_L: [0, 4, 8],
        wing_tip_R: [0, -4, -8],
        tail: [2, 0, 0],
        leg_L: [34, 0, 0],
        leg_R: [34, 0, 0]
      }
    }
  ]);

  // 3. TAKEOFF: crouch & push, deep initial stroke, legs tuck
  const takeoff = buildClipFromPoses(JATAYU_CLIP_NAMES.takeoff, 0.85, [
    {
      time: 0.0,
      bones: {
        body: [12, 0, 0],
        neck_head: [-8, 0, 0],
        wing_L: [0, 14, -22],
        wing_R: [0, -14, 22],
        wing_tip_L: [0, 10, -10],
        wing_tip_R: [0, -10, 10],
        leg_L: [-18, 0, 0],
        leg_R: [-18, 0, 0],
        foot_L: [12, 0, 0],
        foot_R: [12, 0, 0]
      }
    },
    {
      time: 0.25,
      bones: {
        body: [16, 0, 0],
        neck_head: [-10, 0, 0],
        wing_L: [0, 4, 48],
        wing_R: [0, -4, -48],
        wing_tip_L: [0, 6, 14],
        wing_tip_R: [0, -6, -14],
        leg_L: [8, 0, 0],
        leg_R: [8, 0, 0],
        foot_L: [-8, 0, 0],
        foot_R: [-8, 0, 0]
      }
    },
    {
      time: 0.55,
      bones: {
        body: [-4, 0, 0],
        neck_head: [4, 0, 0],
        wing_L: [0, -2, -46],
        wing_R: [0, 2, 46],
        wing_tip_L: [0, 4, 18],
        wing_tip_R: [0, -4, -18],
        leg_L: [34, 0, 0],
        leg_R: [34, 0, 0],
        foot_L: [-20, 0, 0],
        foot_R: [-20, 0, 0]
      }
    },
    {
      time: 0.85,
      bones: {
        body: [0, 0, 0],
        neck_head: [0, 0, 0],
        wing_L: [0, 2, 6],
        wing_R: [0, -2, -6],
        wing_tip_L: [0, 2, 4],
        wing_tip_R: [0, -2, -4],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0],
        foot_L: [-22, 0, 0],
        foot_R: [-22, 0, 0]
      }
    }
  ]);

  // 4. FLYING: smooth continuous rhythmic cruise wingbeats
  const flying = buildClipFromPoses(JATAYU_CLIP_NAMES.flying, 1.05, [
    {
      time: 0.0,
      bones: {
        body: [-1, 0, 0],
        neck_head: [2, 0, 0],
        wing_L: [0, 3, 10],
        wing_R: [0, -3, -10],
        wing_tip_L: [0, 4, 4],
        wing_tip_R: [0, -4, -4],
        tail: [0, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    },
    {
      time: 0.28,
      bones: {
        body: [2, 0, 0],
        neck_head: [0, 0, 0],
        wing_L: [0, 7, 26],
        wing_R: [0, -7, -26],
        wing_tip_L: [0, 6, -12],
        wing_tip_R: [0, -6, 12],
        tail: [-2, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    },
    {
      time: 0.56,
      bones: {
        body: [-2, 0, 0],
        neck_head: [3, 0, 0],
        wing_L: [0, 1, -24],
        wing_R: [0, -1, 24],
        wing_tip_L: [0, 5, 10],
        wing_tip_R: [0, -5, -10],
        tail: [2, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    },
    {
      time: 0.82,
      bones: {
        body: [0, 0, 0],
        neck_head: [1, 0, 0],
        wing_L: [0, 4, -4],
        wing_R: [0, -4, 4],
        wing_tip_L: [0, 5, -6],
        wing_tip_R: [0, -5, 6],
        tail: [0, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    },
    {
      time: 1.05,
      bones: {
        body: [-1, 0, 0],
        neck_head: [2, 0, 0],
        wing_L: [0, 3, 10],
        wing_R: [0, -3, -10],
        wing_tip_L: [0, 4, 4],
        wing_tip_R: [0, -4, -4],
        tail: [0, 0, 0],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0]
      }
    }
  ]);

  // 5. GLIDE: wings spread broad and majestic with subtle soaring micro-flex
  const glide = buildClipFromPoses(JATAYU_CLIP_NAMES.glide, 2.4, [
    {
      time: 0.0,
      bones: {
        body: [0, 0, 0],
        neck_head: [1, 0, 0],
        wing_L: [0, 2, 5],
        wing_R: [0, -2, -5],
        wing_tip_L: [0, 2, 6],
        wing_tip_R: [0, -2, -6],
        tail: [0, 0, 0],
        leg_L: [38, 0, 0],
        leg_R: [38, 0, 0],
        foot_L: [-22, 0, 0],
        foot_R: [-22, 0, 0]
      }
    },
    {
      time: 1.2,
      bones: {
        body: [1.5, 0, 0],
        neck_head: [0, 2, 0],
        wing_L: [0, 3, 8],
        wing_R: [0, -3, -8],
        wing_tip_L: [0, 3, 9],
        wing_tip_R: [0, -3, -9],
        tail: [2, 0, 0],
        leg_L: [38, 0, 0],
        leg_R: [38, 0, 0],
        foot_L: [-22, 0, 0],
        foot_R: [-22, 0, 0]
      }
    },
    {
      time: 2.4,
      bones: {
        body: [0, 0, 0],
        neck_head: [1, 0, 0],
        wing_L: [0, 2, 5],
        wing_R: [0, -2, -5],
        wing_tip_L: [0, 2, 6],
        wing_tip_R: [0, -2, -6],
        tail: [0, 0, 0],
        leg_L: [38, 0, 0],
        leg_R: [38, 0, 0],
        foot_L: [-22, 0, 0],
        foot_R: [-22, 0, 0]
      }
    }
  ]);

  // 6. DIVE: sleek falcon-bullet delta — wings swept cleanly back & folded smoothly along ribs
  const dive = buildClipFromPoses(JATAYU_CLIP_NAMES.dive, 0.8, [
    {
      time: 0.0,
      bones: {
        body: [-8, 0, 0],
        neck_head: [6, 0, 0],
        wing_L: [0, 32, 16],
        wing_R: [0, -32, -16],
        wing_tip_L: [0, 18, 10],
        wing_tip_R: [0, -18, -10],
        tail: [4, 0, 0],
        leg_L: [48, 0, 0],
        leg_R: [48, 0, 0],
        foot_L: [-28, 0, 0],
        foot_R: [-28, 0, 0]
      }
    },
    {
      time: 0.4,
      bones: {
        body: [-9, 0, 0],
        neck_head: [7, 0, 0],
        wing_L: [0, 34, 18],
        wing_R: [0, -34, -18],
        wing_tip_L: [0, 20, 12],
        wing_tip_R: [0, -20, -12],
        tail: [5, 0, 0],
        leg_L: [48, 0, 0],
        leg_R: [48, 0, 0],
        foot_L: [-28, 0, 0],
        foot_R: [-28, 0, 0]
      }
    },
    {
      time: 0.8,
      bones: {
        body: [-8, 0, 0],
        neck_head: [6, 0, 0],
        wing_L: [0, 32, 16],
        wing_R: [0, -32, -16],
        wing_tip_L: [0, 18, 10],
        wing_tip_R: [0, -18, -10],
        tail: [4, 0, 0],
        leg_L: [48, 0, 0],
        leg_R: [48, 0, 0],
        foot_L: [-28, 0, 0],
        foot_R: [-28, 0, 0]
      }
    }
  ]);

  // 7. LANDING: air-braking wing flare & extended talons reaching downward
  const landing = buildClipFromPoses(JATAYU_CLIP_NAMES.landing, 0.75, [
    {
      time: 0.0,
      bones: {
        body: [12, 0, 0],
        neck_head: [-8, 0, 0],
        wing_L: [0, -10, 26],
        wing_R: [0, 10, -26],
        wing_tip_L: [0, -8, 12],
        wing_tip_R: [0, 8, -12],
        tail: [-18, 0, 0],
        leg_L: [-24, 0, 0],
        leg_R: [-24, 0, 0],
        foot_L: [18, 0, 0],
        foot_R: [18, 0, 0]
      }
    },
    {
      time: 0.4,
      bones: {
        body: [20, 0, 0],
        neck_head: [-14, 0, 0],
        wing_L: [0, -16, 36],
        wing_R: [0, 16, -36],
        wing_tip_L: [0, -12, 16],
        wing_tip_R: [0, 12, -16],
        tail: [-28, 0, 0],
        leg_L: [-34, 0, 0],
        leg_R: [-34, 0, 0],
        foot_L: [24, 0, 0],
        foot_R: [24, 0, 0]
      }
    },
    {
      time: 0.75,
      bones: {
        body: [8, 0, 0],
        neck_head: [-4, 0, 0],
        wing_L: [0, 4, -8],
        wing_R: [0, -4, 8],
        wing_tip_L: [0, 6, -6],
        wing_tip_R: [0, -6, 6],
        tail: [-10, 0, 0],
        leg_L: [-12, 0, 0],
        leg_R: [-12, 0, 0],
        foot_L: [10, 0, 0],
        foot_R: [10, 0, 0]
      }
    }
  ]);

  // 8. COMBAT STRIKE: explosive wing sweep & forward talon strike lunge
  const combat = buildClipFromPoses(JATAYU_CLIP_NAMES.combat, 0.65, [
    {
      time: 0.0,
      bones: {
        body: [4, 0, 0],
        neck_head: [-4, 0, 0],
        wing_L: [0, 8, 22],
        wing_R: [0, -8, -22],
        wing_tip_L: [0, 10, 8],
        wing_tip_R: [0, -10, -8],
        leg_L: [12, 0, 0],
        leg_R: [12, 0, 0]
      }
    },
    {
      time: 0.22,
      bones: {
        body: [-14, 0, 0],
        neck_head: [12, 0, 0],
        wing_L: [0, 26, -34],
        wing_R: [0, -26, 34],
        wing_tip_L: [0, 18, -14],
        wing_tip_R: [0, -18, 14],
        leg_L: [-42, 0, 0],
        leg_R: [-42, 0, 0],
        foot_L: [28, 0, 0],
        foot_R: [28, 0, 0]
      }
    },
    {
      time: 0.45,
      bones: {
        body: [-4, 0, 0],
        neck_head: [4, 0, 0],
        wing_L: [0, -6, 18],
        wing_R: [0, 6, -18],
        wing_tip_L: [0, -4, 12],
        wing_tip_R: [0, 4, -12],
        leg_L: [-18, 0, 0],
        leg_R: [-18, 0, 0],
        foot_L: [12, 0, 0],
        foot_R: [12, 0, 0]
      }
    },
    {
      time: 0.65,
      bones: {
        body: [0, 0, 0],
        neck_head: [0, 0, 0],
        wing_L: [0, 2, 5],
        wing_R: [0, -2, -5],
        wing_tip_L: [0, 2, 6],
        wing_tip_R: [0, -2, -6],
        leg_L: [36, 0, 0],
        leg_R: [36, 0, 0],
        foot_L: [-20, 0, 0],
        foot_R: [-20, 0, 0]
      }
    }
  ]);

  return { idle, takeoff, flap, flying, glide, dive, landing, combat };
}

/**
 * Finite-state AnimationMixer controller driving smooth cross-fades across all 8 eagle animations.
 */
export class JatayuAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public readonly actions: Record<JatayuAnimState, THREE.AnimationAction>;
  public currentState: JatayuAnimState = 'glide';
  private oneShotTimer = 0;

  constructor(root: THREE.Object3D, clips: Record<JatayuAnimState, THREE.AnimationClip>) {
    this.mixer = new THREE.AnimationMixer(root);
    this.actions = {
      idle: this.mixer.clipAction(clips.idle),
      takeoff: this.mixer.clipAction(clips.takeoff),
      flap: this.mixer.clipAction(clips.flap),
      flying: this.mixer.clipAction(clips.flying),
      glide: this.mixer.clipAction(clips.glide),
      dive: this.mixer.clipAction(clips.dive),
      landing: this.mixer.clipAction(clips.landing),
      combat: this.mixer.clipAction(clips.combat)
    };

    for (const oneShot of ['takeoff', 'landing', 'combat'] as const) {
      this.actions[oneShot].setLoop(THREE.LoopOnce, 1);
      this.actions[oneShot].clampWhenFinished = true;
    }

    this.actions.glide.play();
    this.mixer.update(0.05);
  }

  public forceState(next: JatayuAnimState, phaseSec = 0): void {
    this.oneShotTimer = 0;
    for (const key of Object.keys(this.actions) as JatayuAnimState[]) {
      const act = this.actions[key];
      if (key === next) {
        act.reset();
        act.enabled = true;
        act.setEffectiveWeight(1);
        act.time = phaseSec;
        act.play();
      } else {
        act.stop();
        act.setEffectiveWeight(0);
      }
    }
    this.currentState = next;
    this.mixer.update(0.001);
  }

  public setState(next: JatayuAnimState, fadeSec = 0.22, force = false): void {
    if (!force && this.oneShotTimer > 0 && next !== 'combat' && next !== 'landing' && next !== 'takeoff') {
      return;
    }
    if (next === this.currentState) return;
    if (force) {
      this.oneShotTimer = 0;
    }

    const prevAction = this.actions[this.currentState];
    const nextAction = this.actions[next];
    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.play();
    prevAction.crossFadeTo(nextAction, fadeSec, false);
    this.currentState = next;
  }

  public triggerOneShot(state: 'takeoff' | 'landing' | 'combat', fadeSec = 0.12): void {
    const prevAction = this.actions[this.currentState];
    const nextAction = this.actions[state];
    nextAction.reset();
    nextAction.enabled = true;
    nextAction.play();
    if (prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeSec, false);
    }
    this.currentState = state;
    this.oneShotTimer = nextAction.getClip().duration * 0.85;
  }

  public update(dt: number, speedScale = 1.0): void {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
    }
    this.actions[this.currentState].timeScale = speedScale;
    this.mixer.update(dt);
  }
}
