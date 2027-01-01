import { describe, expect, it } from 'vitest';
import { getCharacter } from '../data/characters';
import {
  buildJatayuAnimationClips,
  JATAYU_CLIP_NAMES,
  JatayuAnimState
} from '../engine/JatayuAnimations';
import { buildJatayuRig } from '../engine/JatayuModelBuilder';

describe('Jatayu Skeletal Animations (8 States)', () => {
  const allStates: JatayuAnimState[] = [
    'idle',
    'takeoff',
    'flap',
    'flying',
    'glide',
    'dive',
    'landing',
    'combat'
  ];

  it('provides all 8 required AnimationClips with valid non-NaN QuaternionKeyframeTracks', () => {
    const clips = buildJatayuAnimationClips();
    for (const state of allStates) {
      const clip = clips[state];
      expect(clip).toBeDefined();
      expect(clip.name).toBe(JATAYU_CLIP_NAMES[state]);
      expect(clip.duration).toBeGreaterThan(0);
      expect(clip.tracks.length).toBeGreaterThan(0);

      for (const track of clip.tracks) {
        expect(track.name.endsWith('.quaternion')).toBe(true);
        for (const v of track.values) {
          expect(Number.isFinite(v)).toBe(true);
        }
      }
    }
  });

  it('cross-fades smoothly across states and moves left/right wings symmetrically', () => {
    const rig = buildJatayuRig(getCharacter('jatayu_adult'));

    // Flap state checks downstroke/upstroke wing articulation and L/R symmetry
    rig.animController.setState('flap', 0.01);
    for (let i = 0; i < 12; i++) {
      rig.animController.update(0.04, 1.0);
    }
    expect(rig.animController.currentState).toBe('flap');

    const qL = rig.bones.wing_L.quaternion;
    const qR = rig.bones.wing_R.quaternion;
    // Mirrored roll/yaw means opposite sign on z and y components, matching x and w
    expect(qL.x).toBeCloseTo(qR.x, 3);
    expect(qL.y).toBeCloseTo(-qR.y, 3);
    expect(qL.z).toBeCloseTo(-qR.z, 3);
    expect(qL.w).toBeCloseTo(qR.w, 3);

    // Dive state folds wings smoothly backward toward body
    rig.animController.setState('dive', 0.01);
    for (let i = 0; i < 12; i++) {
      rig.animController.update(0.04, 1.0);
    }
    expect(rig.animController.currentState).toBe('dive');
    expect(rig.bones.wing_L.quaternion.y).toBeGreaterThan(0.15);
    expect(rig.bones.wing_R.quaternion.y).toBeLessThan(-0.15);

    // One-shot combat, takeoff, landing states
    for (const oneShot of ['takeoff', 'combat', 'landing'] as const) {
      rig.animController.triggerOneShot(oneShot, 0.01);
      rig.animController.update(0.05, 1.0);
      expect(rig.animController.currentState).toBe(oneShot);
    }

    rig.dispose();
  });
});
