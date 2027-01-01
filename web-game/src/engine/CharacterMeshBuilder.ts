import * as THREE from 'three';
import { CharacterConfig } from '../types/game';
import { JatayuAnimState } from './JatayuAnimations';
import { buildJatayuRig, JatayuRigResult } from './JatayuModelBuilder';

export interface ArticulatedAvianRig {
  root: THREE.Group;
  solarAuraMesh: THREE.Mesh;
  jatayuRig: JatayuRigResult;
  triggerAction: (state: 'takeoff' | 'landing' | 'combat') => void;
  getCurrentAnimState: () => JatayuAnimState;
  updateAnimation: (
    dt: number,
    isFlapping: boolean,
    isDiving: boolean,
    speed: number,
    rollDeg: number,
    solarCharge: number,
    overrideState?: JatayuAnimState
  ) => void;
  resetTrails: (worldPos: THREE.Vector3) => void;
  dispose: () => void;
}

const TRAIL_SEGMENTS = 26;

/**
 * Wraps the production skeletal Jatayu eagle rig (`JatayuModelBuilder`) with
 * flight-state animation blending (8 clips), volumetric Sun Dive aura, and
 * zero-allocation wingtip-locked 3D ribbon trails.
 */
export function buildCharacterRig(config: CharacterConfig, trailParent: THREE.Object3D): ArticulatedAvianRig {
  const v = config.visuals;
  const jatayuRig = buildJatayuRig(config);
  const root = jatayuRig.root;

  // Subtle volumetric Sun Dive aura (restrained opacity so eagle silhouette stays crisp)
  const auraGeo = new THREE.ConeGeometry(0.95, 2.6, 16, 1, true);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: v.trailHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const solarAuraMesh = new THREE.Mesh(auraGeo, auraMat);
  solarAuraMesh.visible = false;
  root.add(solarAuraMesh);

  // 3D Volumetric Triangle-Strip Wingtip Ribbon Trails
  const createRibbonMesh = () => {
    const vertCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    trailParent.add(mesh);
    return mesh;
  };

  const leftRibbon = createRibbonMesh();
  const rightRibbon = createRibbonMesh();
  const leftHistory: THREE.Vector3[] = Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3());
  const rightHistory: THREE.Vector3[] = Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3());
  const baseTrailColor = new THREE.Color(v.trailHex);
  const hotTrailColor = new THREE.Color(0xff6b26);
  const mixedColor = new THREE.Color();

  const updateRibbon = (
    mesh: THREE.Mesh,
    history: THREE.Vector3[],
    tipWorld: THREE.Vector3,
    solarCharge: number,
    isDiving: boolean
  ) => {
    for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
      history[i].copy(history[i - 1]);
    }
    history[0].copy(tipWorld);

    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
    const pArr = posAttr.array as Float32Array;
    const cArr = colAttr.array as Float32Array;

    mixedColor.copy(baseTrailColor).lerp(hotTrailColor, isDiving ? 0.85 : solarCharge);
    const maxHalfWidth = isDiving ? 0.11 : 0.042;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const t = 1 - i / (TRAIL_SEGMENTS - 1);
      const hw = maxHalfWidth * t;
      const p = history[i];

      pArr[i * 6] = p.x;
      pArr[i * 6 + 1] = p.y + hw;
      pArr[i * 6 + 2] = p.z;
      pArr[i * 6 + 3] = p.x;
      pArr[i * 6 + 4] = p.y - hw;
      pArr[i * 6 + 5] = p.z;

      const fade = t * t;
      cArr[i * 6] = mixedColor.r * fade;
      cArr[i * 6 + 1] = mixedColor.g * fade;
      cArr[i * 6 + 2] = mixedColor.b * fade;
      cArr[i * 6 + 3] = mixedColor.r * fade;
      cArr[i * 6 + 4] = mixedColor.g * fade;
      cArr[i * 6 + 5] = mixedColor.b * fade;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  const resetTrails = (worldPos: THREE.Vector3) => {
    root.updateMatrixWorld(true);
    const initL = new THREE.Vector3();
    const initR = new THREE.Vector3();
    jatayuRig.leftTipMarker.getWorldPosition(initL);
    jatayuRig.rightTipMarker.getWorldPosition(initR);
    if (initL.lengthSq() === 0) initL.copy(worldPos);
    if (initR.lengthSq() === 0) initR.copy(worldPos);
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      leftHistory[i].copy(initL);
      rightHistory[i].copy(initR);
    }
    updateRibbon(leftRibbon, leftHistory, initL, 0, false);
    updateRibbon(rightRibbon, rightHistory, initR, 0, false);
  };

  const tipWorldL = new THREE.Vector3();
  const tipWorldR = new THREE.Vector3();

  const triggerAction = (state: 'takeoff' | 'landing' | 'combat') => {
    jatayuRig.animController.triggerOneShot(state);
  };

  const getCurrentAnimState = (): JatayuAnimState => jatayuRig.animController.currentState;

  const updateAnimation = (
    dt: number,
    isFlapping: boolean,
    isDiving: boolean,
    speed: number,
    _rollDeg: number,
    solarCharge: number,
    overrideState?: JatayuAnimState
  ) => {
    let targetState: JatayuAnimState = overrideState ?? 'glide';
    let timeScale = 1.0;

    if (!overrideState) {
      if (isDiving) {
        targetState = 'dive';
        timeScale = 1.1;
      } else if (isFlapping) {
        targetState = 'flap';
        timeScale = 1.35;
      } else if (speed > 26.5) {
        targetState = 'flying';
        timeScale = THREE.MathUtils.clamp(speed / 28, 0.9, 1.35);
      } else {
        targetState = 'glide';
        timeScale = 1.0;
      }
    }

    if (overrideState) {
      jatayuRig.animController.setState(overrideState, 0.08, true);
    } else {
      jatayuRig.animController.setState(targetState, isFlapping || isDiving ? 0.14 : 0.28);
    }
    jatayuRig.animController.update(dt, timeScale);

    const auraOpacity = isDiving
      ? Math.min(0.11, 0.03 + solarCharge * 0.08)
      : Math.max(0, auraMat.opacity - dt * 2.4);
    auraMat.opacity = auraOpacity;
    solarAuraMesh.visible = auraOpacity > 0.015;

    const showTrails = targetState !== 'idle' && speed > 4;
    leftRibbon.visible = showTrails;
    rightRibbon.visible = showTrails;

    root.updateMatrixWorld(true);
    jatayuRig.leftTipMarker.getWorldPosition(tipWorldL);
    jatayuRig.rightTipMarker.getWorldPosition(tipWorldR);
    if (showTrails) {
      updateRibbon(leftRibbon, leftHistory, tipWorldL, solarCharge, isDiving);
      updateRibbon(rightRibbon, rightHistory, tipWorldR, solarCharge, isDiving);
    } else {
      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        leftHistory[i].copy(tipWorldL);
        rightHistory[i].copy(tipWorldR);
      }
    }
  };

  const dispose = () => {
    jatayuRig.dispose();
    auraGeo.dispose();
    auraMat.dispose();
    trailParent.remove(leftRibbon, rightRibbon);
    leftRibbon.geometry.dispose();
    (leftRibbon.material as THREE.Material).dispose();
    rightRibbon.geometry.dispose();
    (rightRibbon.material as THREE.Material).dispose();
  };

  return {
    root,
    solarAuraMesh,
    jatayuRig,
    triggerAction,
    getCurrentAnimState,
    updateAnimation,
    resetTrails,
    dispose
  };
}
