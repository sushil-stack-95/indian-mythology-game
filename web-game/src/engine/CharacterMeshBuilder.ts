import * as THREE from 'three';
import { CharacterConfig } from '../types/game';
import { AssetLoader } from './AssetLoader';
import { getBronzeTextures } from './PBRTextures';

export interface ArticulatedAvianRig {
  root: THREE.Group;
  solarAuraMesh: THREE.Mesh;
  updateAnimation: (
    dt: number,
    isFlapping: boolean,
    isDiving: boolean,
    speed: number,
    rollDeg: number,
    solarCharge: number
  ) => void;
  resetTrails: (worldPos: THREE.Vector3) => void;
}

const TRAIL_SEGMENTS = 28;

/**
 * Recolors a morph-animated bird GLB's COLOR_0 vertex attribute to match
 * Jatayu / Sampati's authentic Indian mythology raptor palette (dark umber/bronze plumage,
 * golden-brown chest, amber hooked beak, and white-tipped primary wings for Elder Jatayu).
 */
function recolorBirdGeometry(
  geometry: THREE.BufferGeometry,
  config: CharacterConfig
): { leftTipIdx: number; rightTipIdx: number } {
  const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let leftTipIdx = 0;
  let rightTipIdx = 0;

  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    if (x < minX) {
      minX = x;
      leftTipIdx = i;
    }
    if (x > maxX) {
      maxX = x;
      rightTipIdx = i;
    }
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const v = config.visuals;
  const primary = new THREE.Color(v.primaryFeatherHex);
  const secondary = new THREE.Color(v.secondaryFeatherHex);
  const tipCol = new THREE.Color(v.tipFeatherHex);
  const beakCol = new THREE.Color(v.beakHex);

  const colors = new Float32Array(count * 3);
  const tmp = new THREE.Color();
  const halfSpan = Math.max(1, (maxX - minX) * 0.5);
  const noseThresholdZ = maxZ - (maxZ - minZ) * 0.14;

  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const absXNorm = Math.min(1, Math.abs(x) / halfSpan);

    if (z > noseThresholdZ && absXNorm < 0.16) {
      // Hooked eagle beak & brow crest
      tmp.copy(beakCol);
    } else if (absXNorm > 0.68) {
      // Outer primary flight feathers (white-tipped on Elder Jatayu!)
      const t = (absXNorm - 0.68) / 0.32;
      tmp.copy(primary).lerp(tipCol, t);
    } else if (absXNorm > 0.25) {
      // Inner wings & coverts
      tmp.copy(primary).lerp(secondary, 0.38);
    } else if (y < 0) {
      // Warm bronze-brown chest
      tmp.copy(secondary);
    } else {
      // Back & shoulders
      tmp.copy(primary);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return { leftTipIdx, rightTipIdx };
}

function getMorphedWorldVertex(
  mesh: THREE.Mesh,
  vertexIndex: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  out.set(posAttr.getX(vertexIndex), posAttr.getY(vertexIndex), posAttr.getZ(vertexIndex));

  const morphPositions = mesh.geometry.morphAttributes.position;
  const influences = mesh.morphTargetInfluences;
  if (morphPositions && influences) {
    for (let m = 0; m < morphPositions.length; m++) {
      const w = influences[m] ?? 0;
      if (Number.isFinite(w) && Math.abs(w) > 0.0001) {
        const mAttr = morphPositions[m];
        const dx = mAttr.getX(vertexIndex);
        const dy = mAttr.getY(vertexIndex);
        const dz = mAttr.getZ(vertexIndex);
        if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
          out.x += dx * w;
          out.y += dy * w;
          out.z += dz * w;
        }
      }
    }
  }
  return mesh.localToWorld(out);
}

/**
 * Builds Jatayu & Sampati using the hooked-beak animated GLB bird (Parrot.glb)
 * recolored to authentic eagle/vulture plumage, equipped with contoured bronze armor,
 * and wingtip ribbons locked directly onto the live morph-animated wingtip vertices.
 */
export function buildCharacterRig(config: CharacterConfig, trailParent: THREE.Object3D): ArticulatedAvianRig {
  const v = config.visuals;
  const root = new THREE.Group();
  root.scale.setScalar(v.scale);

  const assets = AssetLoader.get();
  // Use hooked-beak Parrot.glb for fierce eagle/vulture silhouette (fallback to Stork.glb)
  const gltf = assets.parrotGltf ?? assets.storkGltf;

  let mixer: THREE.AnimationMixer | null = null;
  let wingAction: THREE.AnimationAction | null = null;
  const modelWrapper = new THREE.Group();

  let animatedMesh: THREE.Mesh | null = null;
  let leftTipIdx = -1;
  let rightTipIdx = -1;

  if (gltf) {
    const cloned = AssetLoader.cloneGltfScene(gltf);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.z, 0.001);
    const normScale = 3.2 / maxDim;
    cloned.scale.set(normScale * 1.48, normScale * 0.95, normScale * 1.05);

    const normBox = new THREE.Box3().setFromObject(cloned);
    const center = normBox.getCenter(new THREE.Vector3());
    cloned.position.sub(center);

    // Orient nose toward -Z (Three.js Parrot faces +Z)
    modelWrapper.rotation.y = Math.PI;
    modelWrapper.add(cloned);

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        // Clone geometry, compute smooth vertex normals (Parrot.glb ships without NORMAL), and recolor plumage
        mesh.geometry = mesh.geometry.clone();
        if (!mesh.geometry.getAttribute('normal')) {
          mesh.geometry.computeVertexNormals();
        }
        const tips = recolorBirdGeometry(mesh.geometry, config);
        leftTipIdx = tips.leftTipIdx;
        rightTipIdx = tips.rightTipIdx;
        animatedMesh = mesh;

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        mesh.material = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.62,
          metalness: 0.06,
          envMapIntensity: 0.45
        });
      }
    });

    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(cloned);
      wingAction = mixer.clipAction(gltf.animations[0]);
      wingAction.play();
      mixer.update(0.22);
    }
  } else {
    const fallbackMat = new THREE.MeshStandardMaterial({ color: v.primaryFeatherHex, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.4, 6, 10), fallbackMat);
    body.rotation.x = Math.PI / 2;
    modelWrapper.add(body);
  }

  root.add(modelWrapper);

  // Add a broad, readable feather silhouette around the animated GLB wings.
  // The source Parrot mesh is intentionally small and its flap is hard to read
  // from the chase camera; these attached feather layers make Jatayu read as
  // a large mythic eagle without replacing the source animation or flight rig.
  const wingPivots: Array<{ group: THREE.Group; side: number }> = [];
  const wingFeatherMat = new THREE.MeshStandardMaterial({
    color: v.primaryFeatherHex,
    roughness: 0.76,
    metalness: 0.025,
    side: THREE.DoubleSide
  });
  const wingUnderMat = new THREE.MeshStandardMaterial({
    color: v.secondaryFeatherHex,
    roughness: 0.82,
    side: THREE.DoubleSide
  });
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.28, 0.08, 0.12);
    wing.scale.x = side;
    const silhouette = new THREE.Shape();
    silhouette.moveTo(0, 0);
    silhouette.quadraticCurveTo(0.95, -0.08, 2.12, 0.22);
    silhouette.quadraticCurveTo(1.88, 0.58, 1.42, 0.78);
    silhouette.quadraticCurveTo(0.78, 0.66, 0.22, 0.42);
    silhouette.closePath();
    const panel = new THREE.Mesh(new THREE.ShapeGeometry(silhouette, 10), wingUnderMat);
    panel.rotation.x = Math.PI / 2;
    panel.position.y = -0.035;
    wing.add(panel);

    for (let i = 0; i < 7; i++) {
      const length = 0.78 + (6 - i) * 0.075;
      const feather = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.075 + (i % 2) * 0.012, length, 4, 7),
        i < 3 ? wingFeatherMat : wingUnderMat
      );
      feather.rotation.z = -Math.PI / 2;
      feather.rotation.x = 0.12;
      feather.position.set(0.48 + i * 0.19, -0.015, 0.08 + i * 0.105);
      feather.scale.set(1, 1, 0.72);
      wing.add(feather);
    }
    root.add(wing);
    wingPivots.push({ group: wing, side });
  }
  let wingFlapPhase = 0;

  // Royal Ramayana regalia: lightweight procedural meshes attached to the live bird rig. lightweight procedural meshes attached to the live bird rig.
  // This is deliberately built in Three.js so the web build does not depend on Unity-only assets.
  if (v.hasRoyalRegalia) {
    const gold = new THREE.MeshStandardMaterial({
      color: 0xd9a12e,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.15
    });
    const goldDark = new THREE.MeshStandardMaterial({
      color: 0x805018,
      metalness: 0.82,
      roughness: 0.32
    });
    const ruby = new THREE.MeshStandardMaterial({
      color: 0x9f1828,
      metalness: 0.38,
      roughness: 0.2,
      emissive: 0x320008
    });
    const emerald = new THREE.MeshStandardMaterial({
      color: 0x16845b,
      metalness: 0.42,
      roughness: 0.2
    });

    // Crown sits above the head, with a raised central crest and jewel settings.
    const crown = new THREE.Group();
    crown.position.set(0, 0.62, -0.52);
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 10, 32), gold);
    crownBand.rotation.x = Math.PI / 2;
    crown.add(crownBand);
    const crownCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), gold);
    crownCap.scale.set(1, 0.72, 0.72);
    crownCap.position.y = 0.08;
    crown.add(crownCap);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.48, 8), gold);
    crest.position.set(0, 0.43, -0.015);
    crown.add(crest);
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), ruby);
    crownGem.position.set(0, 0.18, 0.305);
    crown.add(crownGem);
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.25, 7), gold);
      spike.position.set(side * 0.27, 0.24, 0);
      spike.rotation.z = side * -0.42;
      crown.add(spike);
      const sideGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), emerald);
      sideGem.position.set(side * 0.245, 0.08, 0.245);
      crown.add(sideGem);
    }
    root.add(crown);

    // Layered gold necklaces and a central ruby pendant.
    for (const [radius, tube, y, z] of [
      [0.39, 0.035, 0.04, -0.48],
      [0.46, 0.024, -0.055, -0.43],
      [0.32, 0.018, -0.15, -0.5]
    ]) {
      const necklace = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 32), gold);
      necklace.rotation.x = Math.PI / 2.25;
      necklace.position.set(0, y, z);
      root.add(necklace);
    }
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 1), ruby);
    pendant.position.set(0, -0.22, -0.83);
    pendant.rotation.z = Math.PI / 4;
    root.add(pendant);

    // Large kundal earrings on both sides of the head.
    for (const side of [-1, 1]) {
      const kundal = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 9, 20), gold);
      kundal.position.set(side * 0.39, 0.36, -0.56);
      kundal.rotation.y = side * 0.22;
      root.add(kundal);
      const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), ruby);
      jewel.position.set(side * 0.39, 0.2, -0.56);
      root.add(jewel);
    }

    // Crimson royal sash with gold edging, trailing behind the shoulders.
    const sashMat = new THREE.MeshStandardMaterial({
      color: 0x8d1725,
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 0.055), sashMat);
    sash.position.set(0.24, -0.12, 0.48);
    sash.rotation.z = -0.28;
    sash.rotation.x = -0.22;
    root.add(sash);
    const sashBorder = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.84, 0.018), goldDark);
    sashBorder.position.set(0.24, -0.12, 0.515);
    sashBorder.rotation.z = -0.28;
    sashBorder.rotation.x = -0.22;
    root.add(sashBorder);
  }

  // Sleek Contoured Bronze Armor Collar / Chest Gorget (hugs torso cleanly)
  if (v.hasBronzeArmor) {
    const bronzeTex = getBronzeTextures();
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xdca038,
      map: bronzeTex.map,
      normalMap: bronzeTex.normalMap,
      roughnessMap: bronzeTex.roughnessMap,
      roughness: 0.28,
      metalness: 0.86
    });
    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 18), bronzeMat);
    gorget.rotation.x = Math.PI / 2.25;
    gorget.position.set(0, 0.02, -0.52);
    root.add(gorget);

    const chestBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 8), bronzeMat);
    chestBadge.rotation.x = Math.PI / 2.2;
    chestBadge.position.set(0, -0.1, -0.62);
    root.add(chestBadge);
  }

  // Sun Dive Solar Aura Shell
  const auraGeo = new THREE.SphereGeometry(1.35, 18, 14);
  auraGeo.scale(1.85, 0.65, 1.9);
  const auraMat = new THREE.MeshBasicMaterial({
    color: v.trailHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const solarAuraMesh = new THREE.Mesh(auraGeo, auraMat);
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
      opacity: 0.72,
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
  const hotTrailColor = new THREE.Color(0xff5511);

  const fallbackTipL = new THREE.Object3D();
  fallbackTipL.position.set(-1.9, 0.05, 0.15);
  const fallbackTipR = new THREE.Object3D();
  fallbackTipR.position.set(1.9, 0.05, 0.15);
  root.add(fallbackTipL, fallbackTipR);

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

    const mixedColor = baseTrailColor.clone().lerp(hotTrailColor, isDiving ? 0.85 : solarCharge);
    const maxHalfWidth = isDiving ? 0.22 : 0.11;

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
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      leftHistory[i].copy(worldPos);
      rightHistory[i].copy(worldPos);
    }
    updateRibbon(leftRibbon, leftHistory, worldPos, 0, false);
    updateRibbon(rightRibbon, rightHistory, worldPos, 0, false);
  };

  const tipWorldL = new THREE.Vector3();
  const tipWorldR = new THREE.Vector3();

  const updateAnimation = (
    dt: number,
    isFlapping: boolean,
    isDiving: boolean,
    speed: number,
    _rollDeg: number,
    solarCharge: number
  ) => {
    wingFlapPhase += dt * (isFlapping ? 10.5 : isDiving ? 1.8 : 3.0);
    const wingAmplitude = isFlapping ? 0.48 : isDiving ? 0.08 : 0.16;
    for (const { group, side } of wingPivots) {
      group.rotation.z = side * Math.sin(wingFlapPhase) * wingAmplitude;
    }
    if (mixer && wingAction) {
      if (isFlapping) {
        wingAction.timeScale = 2.6;
      } else if (isDiving) {
        wingAction.timeScale = 0.2;
      } else {
        wingAction.timeScale = THREE.MathUtils.clamp(speed / 28, 0.45, 1.15);
      }
      mixer.update(dt);
    }

    const targetScaleX = isDiving ? 0.72 : 1.0;
    modelWrapper.scale.x = THREE.MathUtils.lerp(modelWrapper.scale.x, targetScaleX, dt * 8);

    const auraOpacity = isDiving
      ? Math.min(0.16, 0.06 + solarCharge * 0.1)
      : Math.max(0, auraMat.opacity - dt * 2.2);
    auraMat.opacity = auraOpacity;
    solarAuraMesh.visible = auraOpacity > 0.02;

    root.updateMatrixWorld(true);
    if (animatedMesh && leftTipIdx >= 0 && rightTipIdx >= 0) {
      // Note: modelWrapper is rotated Math.PI around Y, so local -X is world +X and vice versa
      getMorphedWorldVertex(animatedMesh, leftTipIdx, tipWorldL);
      getMorphedWorldVertex(animatedMesh, rightTipIdx, tipWorldR);
    } else {
      fallbackTipL.getWorldPosition(tipWorldL);
      fallbackTipR.getWorldPosition(tipWorldR);
    }

    updateRibbon(leftRibbon, leftHistory, tipWorldL, solarCharge, isDiving);
    updateRibbon(rightRibbon, rightHistory, tipWorldR, solarCharge, isDiving);
  };

  return {
    root,
    solarAuraMesh,
    updateAnimation,
    resetTrails
  };
}
