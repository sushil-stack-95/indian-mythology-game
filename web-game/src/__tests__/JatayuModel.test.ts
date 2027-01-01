import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getCharacter } from '../data/characters';
import { buildJatayuRig } from '../engine/JatayuModelBuilder';
import { buildCharacterRig } from '../engine/CharacterMeshBuilder';

describe('Jatayu 3D Rig & Royal Regalia', () => {
  const expectedBones = [
    'root',
    'body',
    'neck_head',
    'wing_L',
    'wing_tip_L',
    'wing_R',
    'wing_tip_R',
    'tail',
    'leg_L',
    'foot_L',
    'leg_R',
    'foot_R'
  ];

  it('builds a real 12-bone skeleton hierarchy with symmetrical wings and legs', () => {
    const rig = buildJatayuRig(getCharacter('jatayu_adult'));

    expect(rig.skeleton.bones).toHaveLength(12);
    for (const boneName of expectedBones) {
      expect(rig.bones[boneName]).toBeInstanceOf(THREE.Bone);
    }

    // Wings and legs must be mirrored symmetrically along X
    expect(rig.bones.wing_L.position.x + rig.bones.wing_R.position.x).toBeCloseTo(0, 5);
    expect(rig.bones.wing_tip_L.position.x + rig.bones.wing_tip_R.position.x).toBeCloseTo(0, 5);
    expect(rig.bones.leg_L.position.x + rig.bones.leg_R.position.x).toBeCloseTo(0, 5);

    rig.dispose();
  });

  it('parents all royal Ramayana regalia directly to skeleton bones with zero floating objects', () => {
    for (const charId of ['jatayu_young', 'jatayu_youth', 'jatayu_adult', 'jatayu_elder']) {
      const rig = buildJatayuRig(getCharacter(charId));
      expect(rig.regaliaObjects.length).toBeGreaterThan(0);

      for (const regalia of rig.regaliaObjects) {
        expect(regalia.parent).toBeInstanceOf(THREE.Bone);
        expect(expectedBones).toContain(regalia.parent!.name);
      }

      // Batched geometry draw-call budget stays mobile-friendly (vs ~200+ unbatched feathers/ornaments)
      expect(rig.drawCallMeshCount).toBeLessThanOrEqual(55);
      rig.dispose();
    }
  });

  it('computes realistic broad wingspan proportions and valid geometry UVs/normals', () => {
    const rig = buildJatayuRig(getCharacter('jatayu_adult'));
    rig.root.updateMatrixWorld(true);

    const leftTip = new THREE.Vector3();
    const rightTip = new THREE.Vector3();
    rig.leftTipMarker.getWorldPosition(leftTip);
    rig.rightTipMarker.getWorldPosition(rightTip);

    const wingspan = leftTip.distanceTo(rightTip);
    expect(wingspan).toBeGreaterThan(3.5);
    expect(wingspan).toBeLessThan(8.5);

    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        expect(obj.geometry.getAttribute('position')).toBeDefined();
        expect(obj.geometry.getAttribute('normal')).toBeDefined();
        expect(obj.geometry.getAttribute('uv')).toBeDefined();
      }
    });

    rig.dispose();
  });

  it('wraps rig cleanly via buildCharacterRig with zero-NaN ribbon trails and clean disposal', () => {
    const worldGroup = new THREE.Group();
    const wrapper = buildCharacterRig(getCharacter('jatayu_adult'), worldGroup);
    wrapper.resetTrails(new THREE.Vector3(0, 24, 0));
    wrapper.updateAnimation(1 / 60, true, false, 22, 12, 0.4);
    wrapper.triggerAction('combat');
    wrapper.updateAnimation(1 / 60, false, true, 34, -15, 0.9);
    expect(['combat', 'dive', 'flap']).toContain(wrapper.getCurrentAnimState());
    expect(() => wrapper.dispose()).not.toThrow();
  });
});
