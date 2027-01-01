import * as THREE from 'three';
import { ChapterBiome, FinishBeaconStyle } from '../types/game';
import { AssetLoader } from './AssetLoader';
import {
  getBarkTextures,
  getBronzeTextures,
  getFoliageTextures,
  getSandstoneTextures,
  getTerrainTextures,
  getWaterNormalMap
} from './PBRTextures';

function pseudoNoise2D(x: number, z: number): number {
  return (
    Math.sin(x * 0.032 + z * 0.021) * 0.45 +
    Math.cos(x * 0.071 - z * 0.058) * 0.3 +
    Math.sin(x * 0.14 + z * 0.11) * 0.15 +
    Math.cos(x * 0.27 - z * 0.23) * 0.1
  );
}

export function getRiverCenterX(z: number): number {
  return Math.sin(z * 0.014) * 22;
}

export function getTerrainHeightAt(x: number, z: number, biome: ChapterBiome): number {
  const riverX = getRiverCenterX(z);
  const distFromCenter = Math.abs(x - riverX);

  const valleyWall = Math.max(0, (distFromCenter - 22) * 0.42);
  const ridgeBoost = Math.pow(Math.max(0, (distFromCenter - 62) / 78), 1.45) * 48;
  const n = pseudoNoise2D(x, z);
  const detailH = n * (4.0 + Math.min(24, distFromCenter * 0.15));

  let y = valleyWall + ridgeBoost + detailH;
  if (biome === 'surya_sky') {
    y = y * 0.7 - 12;
  } else if (biome === 'moksha_grove') {
    const distToGlade = Math.hypot(x, z + 210);
    if (distToGlade < 45) {
      y *= THREE.MathUtils.clamp((distToGlade - 18) / 27, 0, 1);
    }
  }

  // Smooth U-shaped riverbed depression so river banks never clip jaggedly
  if (distFromCenter < 18 && biome !== 'surya_sky') {
    const bankT = distFromCenter / 18;
    const bedY = -2.4 + bankT * bankT * 2.8;
    y = Math.min(y, bedY);
  }
  return y;
}

export function buildTerrainAndRiver(biome: ChapterBiome): {
  terrain: THREE.Mesh;
  river: THREE.Mesh | null;
  waterNormal: THREE.Texture;
} {
  const width = 1200;
  const depth = 2200;
  const geo = new THREE.PlaneGeometry(width, depth, 92, 130);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const lowCol = new THREE.Color(
    biome === 'surya_sky'
      ? 0x7a4124
      : biome === 'storm_ravine'
        ? 0x262230
        : biome === 'mountain_canyon'
          ? 0x8d7252
          : 0x3b6333
  );
  const midCol = new THREE.Color(
    biome === 'surya_sky'
      ? 0xa85529
      : biome === 'storm_ravine'
        ? 0x362f45
        : biome === 'panchavati_forest' || biome === 'moksha_grove'
          ? 0x2c5931
          : 0x6f5a42
  );
  const highCol = new THREE.Color(
    biome === 'surya_sky' ? 0xd98038 : biome === 'storm_ravine' ? 0x4b425c : 0x998063
  );
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 820;
    pos.setZ(i, z);

    const y = getTerrainHeightAt(x, z, biome);
    pos.setY(i, y);

    if (y < 3) {
      tmpCol.copy(lowCol);
    } else if (y < 22) {
      tmpCol.copy(lowCol).lerp(midCol, (y - 3) / 19);
    } else {
      tmpCol.copy(midCol).lerp(highCol, Math.min(1, (y - 22) / 38));
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const loadedTerrain = AssetLoader.get().terrainMaps;
  const tex = loadedTerrain ?? getTerrainTextures(28);
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: tex.roughnessMap,
    roughness: 0.92,
    metalness: 0.03
  });

  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.receiveShadow = true;

  // Flowing Normal-Mapped River
  const waterNormal = getWaterNormalMap();
  let river: THREE.Mesh | null = null;
  if (biome !== 'surya_sky') {
    const riverGeo = new THREE.PlaneGeometry(36, depth, 14, 130);
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const z = rPos.getZ(i) - 820;
      rPos.setZ(i, z);
      rPos.setX(i, rPos.getX(i) + getRiverCenterX(z));
    }
    riverGeo.computeVertexNormals();

    const riverMat = new THREE.MeshPhysicalMaterial({
      color: biome === 'storm_ravine' ? 0x182636 : 0x1a5f75,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 0.55,
      transparent: true,
      opacity: 0.9
    });
    river = new THREE.Mesh(riverGeo, riverMat);
    river.position.y = -0.05;
    river.receiveShadow = true;
  }

  return { terrain, river, waterNormal };
}

export function buildCliffCrag(seed: number, scaleX: number, scaleY: number, biome: ChapterBiome): THREE.Object3D {
  const boulderGltf = AssetLoader.get().boulderGltf;
  if (boulderGltf) {
    const wrapper = new THREE.Group();
    const crag = boulderGltf.scene.clone(true);
    crag.rotation.y = seed * 1.7;
    crag.scale.set(scaleX * 0.48, scaleY * 0.36, scaleX * 0.48);
    const tint = biome === 'storm_ravine' ? 0x6e6488 : biome === 'surya_sky' ? 0xd98a5b : 0xd9cbb8;
    crag.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        if (m.material instanceof THREE.MeshStandardMaterial) {
          const matClone = m.material.clone();
          matClone.color.multiply(new THREE.Color(tint));
          m.material = matClone;
        }
      }
    });
    // Bottom-align pivot so y=0 sits cleanly at the base of the scanned boulder
    const box = new THREE.Box3().setFromObject(crag);
    crag.position.y -= box.min.y;
    wrapper.add(crag);
    return wrapper;
  }

  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const strata = Math.sin(vy * 8 + seed) * 0.14;
    const crag = pseudoNoise2D(vx * 18 + seed * 13, vz * 18 + vy * 9) * 0.28;
    const disp = 1 + strata + crag;
    pos.setXYZ(i, vx * disp * scaleX, vy * disp * scaleY, vz * disp * scaleX);
  }
  geo.computeVertexNormals();

  const stoneTex = getSandstoneTextures(2);
  const tint = biome === 'storm_ravine' ? 0x5d5370 : biome === 'surya_sky' ? 0xc26e44 : 0xa88a6c;
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: stoneTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.05
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildStoneArch(span: number, height: number): THREE.Group {
  const group = new THREE.Group();
  const stoneTex = getSandstoneTextures(3);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xa47f5d,
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.88
  });

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-span * 0.52, -2, 0),
    new THREE.Vector3(-span * 0.4, height * 0.65, 2),
    new THREE.Vector3(0, height, -1),
    new THREE.Vector3(span * 0.4, height * 0.65, 1),
    new THREE.Vector3(span * 0.52, -2, 0)
  ]);
  const geo = new THREE.TubeGeometry(archCurve, 26, 3.8, 9, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const n = pseudoNoise2D(px * 4, py * 4) * 0.9;
    pos.setXYZ(i, px + n, py + n * 0.5, pz + n);
  }
  geo.computeVertexNormals();
  const archMesh = new THREE.Mesh(geo, mat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);
  return group;
}

export function buildTreeGroup(seed: number, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const barkTex = getBarkTextures();
  const leafTex = getFoliageTextures();

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x6b4c35,
    map: barkTex.map,
    normalMap: barkTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.9
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x457d3b,
    map: leafTex.map,
    normalMap: leafTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.72
  });

  // Curved Gnarled Trunk
  const leanX = Math.sin(seed) * 1.4;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.4, 4.5 * scale, 0.3),
    new THREE.Vector3(leanX, 9.5 * scale, -0.2)
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 10, 0.7 * scale, 7, false);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const taper = Math.max(0.38, 1 - (y / (10 * scale)) * 0.6);
    tPos.setX(i, tPos.getX(i) * (0.6 + taper * 0.4));
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  group.add(trunk);

  // Layered Organic Canopy Clusters
  for (let i = 0; i < 4; i++) {
    const cGeo = new THREE.IcosahedronGeometry((2.8 + (i % 2) * 0.9) * scale, 1);
    const cPos = cGeo.attributes.position;
    for (let j = 0; j < cPos.count; j++) {
      const n = 1 + pseudoNoise2D(cPos.getX(j) * 12 + i * 7, cPos.getZ(j) * 12) * 0.24;
      cPos.setXYZ(j, cPos.getX(j) * n, cPos.getY(j) * n * 0.72, cPos.getZ(j) * n);
    }
    cGeo.computeVertexNormals();
    const canopy = new THREE.Mesh(cGeo, leafMat);
    const ang = (i / 4) * Math.PI * 2 + seed;
    canopy.position.set(
      leanX + Math.cos(ang) * 1.9 * scale,
      (8.8 + (i % 2) * 1.8) * scale,
      Math.sin(ang) * 1.9 * scale
    );
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    group.add(canopy);
  }

  return group;
}

export function buildCloudCluster(scale: number, tintHex: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tintHex,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86
  });
  const offsets: [number, number, number, number][] = [
    [0, 0, 0, 5.2],
    [-4.2, -0.6, 1.2, 3.8],
    [4.4, -0.5, -1.0, 4.0],
    [-1.8, 1.4, -1.6, 3.5],
    [2.1, 1.2, 1.8, 3.4]
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 2), mat);
    puff.scale.set(1.3, 0.72, 1.1);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    group.add(puff);
  }
  return group;
}

export function buildWindGate(isCoolMist: boolean): THREE.Group {
  const group = new THREE.Group();
  const bronzeTex = getBronzeTextures();
  const ringMat = new THREE.MeshStandardMaterial({
    color: isCoolMist ? 0x62e8ff : 0xf7c354,
    map: bronzeTex.map,
    normalMap: bronzeTex.normalMap,
    roughness: 0.25,
    metalness: 0.75,
    emissive: isCoolMist ? 0x1e88a8 : 0x7d4c08,
    emissiveIntensity: 0.65
  });

  // Outer Beveled Gate Ring
  const outer = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.42, 12, 32), ringMat);
  group.add(outer);

  // Inner Glowing Energy Aura
  const innerMat = new THREE.MeshBasicMaterial({
    color: isCoolMist ? 0x99f3ff : 0xffe485,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending
  });
  const inner = new THREE.Mesh(new THREE.TorusGeometry(6.15, 0.16, 8, 32), innerMat);
  group.add(inner);

  // 8 Carved Radial Wind Vanes
  const vaneGeo = new THREE.ConeGeometry(0.45, 1.5, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vane = new THREE.Mesh(vaneGeo, ringMat);
    vane.position.set(Math.cos(a) * 7.65, Math.sin(a) * 7.65, 0);
    vane.rotation.z = a - Math.PI / 2;
    group.add(vane);
  }

  return group;
}

export function buildThermalUpdraft(height: number, radius: number): THREE.Group {
  const group = new THREE.Group();
  const helixMat = new THREE.MeshBasicMaterial({
    color: 0xffdf78,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  for (let strand = 0; strand < 2; strand++) {
    const pts: THREE.Vector3[] = [];
    const phase = strand * Math.PI;
    for (let i = 0; i <= 72; i++) {
      const t = i / 72;
      const angle = t * Math.PI * 6 + phase;
      const r = radius * (0.68 + Math.sin(t * Math.PI) * 0.22);
      pts.push(new THREE.Vector3(Math.cos(angle) * r, (t - 0.5) * height, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.15, 8, false), helixMat);
    group.add(tube);
  }

  return group;
}

export function buildKathaScrollMesh(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c14e,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0x6b4400,
    emissiveIntensity: 0.35
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7be,
    roughness: 0.65,
    emissive: 0x4d3c18,
    emissiveIntensity: 0.25
  });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xb82925, roughness: 0.5 });

  // Rolled Scroll Body + End Knobs
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.3, 14), parchmentMat);
  roll.rotation.z = Math.PI / 6;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.85, 10), goldMat);
  rod.rotation.z = Math.PI / 6;
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 8, 16), tieMat);
  ribbon.rotation.z = Math.PI / 6;
  ribbon.rotation.x = Math.PI / 2;

  // Rotating Lotus Mandala Ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.09, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.82 })
  );
  group.add(roll, rod, ribbon, halo);
  return group;
}

export function buildRakshasaScout(): {
  group: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
} {
  const group = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x331630,
    roughness: 0.42,
    metalness: 0.45
  });
  const membraneMat = new THREE.MeshStandardMaterial({
    color: 0x6b1a2f,
    roughness: 0.6,
    side: THREE.DoubleSide
  });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff402b });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.8, 6, 12), armorMat);
  torso.rotation.x = Math.PI / 2.6;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), armorMat);
  head.position.set(0, 0.55, 1.25);
  group.add(head);

  // Curved Horns + Glowing Eyes
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.35, 0.9, 1.15),
      new THREE.Vector3(side * 0.72, 1.45, 0.85),
      new THREE.Vector3(side * 0.55, 1.85, 0.45)
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.1, 6, false), emberMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), emberMat);
    eye.position.set(side * 0.28, 0.6, 1.75);
    group.add(horn, eye);
  }

  // Bat-like Cambered Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(1.2, 0.8, 2.6, 0.7, 3.6, 0.1);
  wingShape.bezierCurveTo(2.9, -0.7, 2.1, -0.9, 1.4, -0.5);
  wingShape.bezierCurveTo(0.8, -0.8, 0.3, -0.6, 0, -0.4);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
  wingGeo.rotateX(Math.PI / 2);

  const wingL = new THREE.Group();
  const wMeshL = new THREE.Mesh(wingGeo, membraneMat);
  wMeshL.scale.x = -1;
  wingL.position.set(-0.6, 0.4, 0.2);
  wingL.add(wMeshL);

  const wingR = new THREE.Group();
  const wMeshR = new THREE.Mesh(wingGeo, membraneMat);
  wingR.position.set(0.6, 0.4, 0.2);
  wingR.add(wMeshR);

  group.add(wingL, wingR);
  return { group, wingL, wingR };
}

export function buildPushpakBoss(): {
  root: THREE.Group;
  bowGroup: THREE.Group;
  umbrellaGroup: THREE.Group;
  chariotHull: THREE.Group;
} {
  const root = new THREE.Group();
  const bronzeTex = getBronzeTextures();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6ad38,
    map: bronzeTex.map,
    normalMap: bronzeTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: bronzeTex.roughnessMap,
    roughness: 0.26,
    metalness: 0.85
  });
  const crimsonWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c191f,
    roughness: 0.48,
    metalness: 0.22
  });
  const silkWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.55,
    metalness: 0.05
  });
  const gemGlowMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 });

  // Sculpted Curved Boat/Vimana Chariot Hull
  const chariotHull = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.4, -5.2);
  hullShape.bezierCurveTo(-4.8, 0, -4.2, 4.2, 0, 7.2);
  hullShape.bezierCurveTo(4.2, 4.2, 4.8, 0, 4.4, -5.2);
  hullShape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.45,
    bevelThickness: 0.4
  });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, crimsonWoodMat);
  deck.castShadow = true;
  chariotHull.add(deck);

  // Golden Upturned Makara/Swan Prow
  const prowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 6.4),
    new THREE.Vector3(0, 2.2, 8.2),
    new THREE.Vector3(0, 4.1, 7.1)
  ]);
  const prow = new THREE.Mesh(new THREE.TubeGeometry(prowCurve, 14, 0.52, 8, false), goldMat);
  chariotHull.add(prow);

  // 4 Carved Lotus Pillars + Glowing Celestial Wheels
  for (const sx of [-3.4, 3.4]) {
    for (const sz of [-3.6, 2.6]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 5.2, 10), goldMat);
      pillar.position.set(sx, 2.5, sz);
      chariotHull.add(pillar);
    }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.28, 10, 24), goldMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(sx * 1.32, -0.5, -1.0);
    const wheelCore = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 20), gemGlowMat);
    wheelCore.rotation.y = Math.PI / 2;
    wheelCore.position.set(sx * 1.32, -0.5, -1.0);
    chariotHull.add(wheel, wheelCore);
  }
  root.add(chariotHull);

  // Ravana Warrior Silhouette & Kirit Crown
  const ravanaGroup = new THREE.Group();
  ravanaGroup.position.set(0, 1.0, 0.6);
  const ravanaArmor = new THREE.MeshStandardMaterial({ color: 0x2a101d, roughness: 0.38, metalness: 0.65 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.2, 8, 12), ravanaArmor);
  torso.position.y = 2.0;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), ravanaArmor);
  head.position.y = 3.85;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.56, 1.25, 10), goldMat);
  crown.position.y = 4.75;
  ravanaGroup.add(torso, head, crown);
  root.add(ravanaGroup);

  // Phase 1 Target: Recurved Gem-Studded Bow
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 2.8, 2.4);
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, -1.4, 0.4),
    new THREE.Vector3(-1.3, 0.2, 1.1),
    new THREE.Vector3(0, 0.6, 1.3),
    new THREE.Vector3(1.3, 0.2, 1.1),
    new THREE.Vector3(2.4, -1.4, 0.4)
  ]);
  const bowMesh = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 18, 0.18, 8, false), goldMat);
  const bowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gemGlowMat);
  bowGem.position.set(0, 0.6, 1.45);
  bowGroup.add(bowMesh, bowGem);
  root.add(bowGroup);

  // Phase 2 Target: Royal White Silk Chhatra Umbrella
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(0, 5.4, -1.4);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8), goldMat);
  pole.position.y = -1.8;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    silkWhiteMat
  );
  dome.position.y = -0.3;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.32, 0.14, 8, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.55;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 8), goldMat);
  finial.position.y = 3.25;
  umbrellaGroup.add(pole, dome, rim, finial);
  root.add(umbrellaGroup);

  return { root, bowGroup, umbrellaGroup, chariotHull };
}

export function buildMokshaShrine(): THREE.Group {
  const group = new THREE.Group();
  const stoneTex = getSandstoneTextures(2);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c14e, roughness: 0.25, metalness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2a882,
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    roughness: 0.78
  });

  // Stepped Carved Lotus Dais
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.6, 1.4, 16), stoneMat);
  step1.position.y = 0.7;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 1.2, 16), stoneMat);
  step2.position.y = 2.0;
  step1.receiveShadow = true;
  step2.receiveShadow = true;
  group.add(step1, step2);

  // Volumetric Golden Moksha Light Shafts
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe48a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 13.5, 80, 20, 1, true), beamMat);
  beam.position.y = 40;
  group.add(beam);

  // Sculpted Shri Ram & Lakshmana Figures
  const buildHero = (robeHex: number, skinHex: number, x: number, z: number, heightScale: number) => {
    const hero = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: robeHex, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 });
    const dhoti = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 2.2, 12), robeMat);
    dhoti.position.y = 1.1;
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.2, 6, 10), skinMat);
    chest.position.y = 2.8;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.14, 6, 14), goldMat);
    sash.rotation.x = Math.PI / 2.6;
    sash.position.y = 2.9;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), skinMat);
    head.position.y = 4.05;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 10), goldMat);
    crown.position.y = 4.65;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 16, Math.PI * 1.1), goldMat);
    bow.position.set(0.65, 3.0, -0.35);
    bow.rotation.z = -0.3;
    hero.add(dhoti, chest, sash, head, crown, bow);
    hero.scale.setScalar(heightScale);
    hero.position.set(x, 2.6, z);
    return hero;
  };

  group.add(buildHero(0xf2a735, 0x3b6fa8, 0, 0, 1.05)); // Shri Ram
  group.add(buildHero(0xd96b27, 0xd8a878, 3.4, 1.4, 0.98)); // Lakshmana
  return group;
}

export function buildAshramKutir(): THREE.Group {
  const group = new THREE.Group();
  const mudMat = new THREE.MeshStandardMaterial({ color: 0xb8966e, roughness: 0.9 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x8f6632, roughness: 0.95 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc14d });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.8, 12), mudMat);
  base.position.y = 0.4;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.8, 12), mudMat);
  wall.position.y = 2.0;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.6, 12), thatchMat);
  roof.position.y = 4.4;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lanternMat);
  lantern.position.set(0, 2.6, 2.9);

  base.receiveShadow = true;
  wall.castShadow = true;
  roof.castShadow = true;
  group.add(base, wall, roof, lantern);
  return group;
}

export function buildFinishBeacon(style: FinishBeaconStyle): THREE.Group {
  const group = new THREE.Group();
  const bronzeTex = getBronzeTextures();

  const beamColor =
    style === 'ashram_dome' ? 0x62d6ff : style === 'solar_corona' ? 0xff7b29 : 0xffdf78;

  // Vertical Sky-High Light Pillar Beacon (visible from anywhere in the level)
  const beamMat = new THREE.MeshBasicMaterial({
    color: beamColor,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4.2, 160, 18, 1, true), beamMat);
  beam.position.y = 72;
  group.add(beam);

  const goldMat = new THREE.MeshStandardMaterial({
    color: style === 'ashram_dome' ? 0x62c7ff : 0xf4bd46,
    map: bronzeTex.map,
    normalMap: bronzeTex.normalMap,
    roughness: 0.25,
    metalness: 0.82,
    emissive: style === 'ashram_dome' ? 0x16557a : 0x704206,
    emissiveIntensity: 0.55
  });

  if (style === 'cliff_nest') {
    // Glowing Cliff Nest Arch + Woven Nest Platform
    const nestMat = new THREE.MeshStandardMaterial({ color: 0x7d5836, roughness: 0.9 });
    const nestBase = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 7.5, 3.2, 14), nestMat);
    nestBase.position.y = -4.2;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.85, 12, 28, Math.PI), goldMat);
    arch.position.y = -1.0;
    const innerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(8.4, 0.25, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe999, transparent: true, opacity: 0.72 })
    );
    group.add(nestBase, arch, innerGlow);
  } else if (style === 'solar_corona') {
    // Blazing Solar Corona Double Gate
    const outer = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.75, 12, 32), goldMat);
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(8.2, 0.35, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffaa44 })
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 5), goldMat);
      ray.position.set(Math.cos(a) * 11.8, Math.sin(a) * 11.8, 0);
      ray.rotation.z = a - Math.PI / 2;
      group.add(ray);
    }
    group.add(outer, inner);
  } else if (style === 'ashram_dome') {
    // Blue/Gold Sacred Panchavati Ashram Protective Dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshBasicMaterial({
        color: 0x52c8ff,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    dome.position.y = -5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.65, 12, 32), goldMat);
    group.add(dome, ring);
  } else {
    // Golden Banyan Canopy Ring above Shri Ram Glade
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bough = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1), leafMat);
      bough.scale.set(1.4, 0.65, 1.4);
      bough.position.set(Math.cos(a) * 8.5, 6.5, Math.sin(a) * 8.5);
      group.add(bough);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(9.0, 0.45, 10, 32), goldMat);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
  }

  return group;
}
