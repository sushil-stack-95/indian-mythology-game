import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CharacterConfig } from '../types/game';
import {
  getBronzeTextures,
  getCrimsonSilkTextures,
  getDownPlumageTextures,
  getFeatherTextures,
  getRoyalGoldTextures
} from './PBRTextures';
import { buildJatayuAnimationClips, JatayuAnimationController } from './JatayuAnimations';

export interface JatayuRigResult {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
  animController: JatayuAnimationController;
  leftTipMarker: THREE.Object3D;
  rightTipMarker: THREE.Object3D;
  regaliaObjects: THREE.Object3D[];
  drawCallMeshCount: number;
  dispose: () => void;
}

function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }
  if (!nonIndexed.getAttribute('uv')) {
    const count = nonIndexed.getAttribute('position').count;
    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Keep only position, normal, uv for clean merging
  for (const attr of Object.keys(nonIndexed.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
      nonIndexed.deleteAttribute(attr);
    }
  }
  return nonIndexed;
}

/**
 * Creates a cambered, beveled, tapered feather blade oriented from (0,0,0) to `dir` of length `len`.
 */
function createCamberedFeather(
  len: number,
  width: number,
  camber = 0.04,
  thickness = 0.022
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -width * 0.24);
  shape.bezierCurveTo(len * 0.3, -width * 0.54, len * 0.78, -width * 0.42, len, 0);
  shape.bezierCurveTo(len * 0.78, width * 0.44, len * 0.3, width * 0.52, 0, width * 0.24);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 2,
    bevelSize: Math.min(0.014, width * 0.08),
    bevelThickness: thickness * 0.42
  });
  geo.rotateX(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = THREE.MathUtils.clamp(x / len, 0, 1);
    pos.setY(i, pos.getY(i) + Math.sin(t * Math.PI) * camber);
  }
  geo.computeVertexNormals();
  return geo;
}

function createWingAirfoil(span: number, rootChord: number, tipChord: number): THREE.BufferGeometry {
  // Streamlined teardrop airfoil bed with pinched root/tip & feather-thin trailing edge (no blocky edges)
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(span * 0.25, -rootChord * 0.36, span * 0.72, -tipChord * 0.42, span, 0);
  shape.bezierCurveTo(span * 0.72, tipChord * 0.46, span * 0.28, rootChord * 0.42, 0, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 2,
    bevelSize: 0.015,
    bevelThickness: 0.018
  });
  geo.rotateX(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(x / span, 0, 1);
    const localChord = THREE.MathUtils.lerp(rootChord, tipChord, t);
    const chordNorm = THREE.MathUtils.clamp((z + localChord * 0.4) / Math.max(0.1, localChord), 0, 1);
    // Taper thickness smoothly to 0 at leading/trailing edges and toward outer wrist/wingtip
    const profileThickness = Math.sin(chordNorm * Math.PI) * (1 - t * 0.55);
    const camberLift = Math.sin(t * Math.PI) * 0.05 + Math.sin(chordNorm * Math.PI) * 0.04;
    pos.setY(i, pos.getY(i) * profileThickness + camberLift);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBetweenGeo(
  a: THREE.Vector3,
  b: THREE.Vector3,
  r1: number,
  r2: number,
  segments = 12
): THREE.BufferGeometry {
  const dir = b.clone().sub(a);
  const len = Math.max(0.001, dir.length());
  const geo = new THREE.CylinderGeometry(r2, r1, len, segments);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(mat);
  return geo;
}

function createCurvedTalonGeo(len: number, radius: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -len * 0.38, -len * 0.42),
    new THREE.Vector3(0, -len * 0.85, -len * 0.24),
    new THREE.Vector3(0, -len * 1.05, 0.04)
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, radius, 7, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(-y / len, 0, 1);
    const taper = Math.max(0.12, 1 - t * 0.85);
    pos.setX(i, pos.getX(i) * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to batch multiple static geometries belonging to the same bone & material
 * into a single draw call while keeping exact bone-parented articulation.
 */
class BoneBatchCollector {
  private buckets = new Map<
    string,
    { bone: THREE.Bone; mat: THREE.Material; geos: THREE.BufferGeometry[]; castShadow: boolean }
  >();

  public add(
    bone: THREE.Bone,
    mat: THREE.Material,
    geo: THREE.BufferGeometry,
    position?: THREE.Vector3,
    rotation?: THREE.Euler,
    scale?: THREE.Vector3,
    castShadow = true
  ): void {
    const g = normalizeForMerge(geo);
    if (position || rotation || scale) {
      const m = new THREE.Matrix4().compose(
        position ?? new THREE.Vector3(),
        rotation ? new THREE.Quaternion().setFromEuler(rotation) : new THREE.Quaternion(),
        scale ?? new THREE.Vector3(1, 1, 1)
      );
      g.applyMatrix4(m);
    }

    const key = `${bone.uuid}_${mat.uuid}_${castShadow ? 1 : 0}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { bone, mat, geos: [], castShadow };
      this.buckets.set(key, bucket);
    }
    bucket.geos.push(g);
  }

  public flush(regaliaMatSet?: Set<THREE.Material>): {
    meshes: THREE.Mesh[];
    regaliaMeshes: THREE.Mesh[];
    disposables: THREE.BufferGeometry[];
  } {
    const meshes: THREE.Mesh[] = [];
    const regaliaMeshes: THREE.Mesh[] = [];
    const disposables: THREE.BufferGeometry[] = [];

    for (const bucket of this.buckets.values()) {
      const merged =
        bucket.geos.length === 1 ? bucket.geos[0] : mergeGeometries(bucket.geos, false);
      if (bucket.geos.length > 1) {
        for (const g of bucket.geos) g.dispose();
      }
      if (!merged) continue;

      const mesh = new THREE.Mesh(merged, bucket.mat);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = true;
      bucket.bone.add(mesh);
      meshes.push(mesh);
      disposables.push(merged);

      if (regaliaMatSet && regaliaMatSet.has(bucket.mat)) {
        regaliaMeshes.push(mesh);
      }
    }
    return { meshes, regaliaMeshes, disposables };
  }
}

/**
 * Builds the Production-Quality Skeletal Eagle Guardian (Jatayu / Sampati):
 * - True 12-bone skeletal hierarchy (root, body, neck_head, wing_L/R, wing_tip_L/R, tail, leg_L/R, foot_L/R)
 * - Sculpted eagle anatomy with 100+ individually shaped layered feathers batched per bone
 * - Authentic Ramayana royal regalia (Mukut with ruby/emerald/sapphire gems, Tilak, Kundal, 3-layer Haar,
 *   Bajuband, Payal, Crimson & Gold Angavastram) parented directly to skeleton bones
 * - All 8 real AnimationClips driven via AnimationMixer
 */
export function buildJatayuRig(config: CharacterConfig): JatayuRigResult {
  const v = config.visuals;
  const isSampati = config.heroFamily === 'sampati';
  const showFullRoyalRegalia = !isSampati && config.visuals.hasRoyalRegalia;
  const showYoungCirclet = false;

  const rootGroup = new THREE.Group();
  rootGroup.scale.setScalar(v.scale);

  // 1. Create Real Bone Skeleton Hierarchy
  const rootBone = new THREE.Bone();
  rootBone.name = 'root';

  const bodyBone = new THREE.Bone();
  bodyBone.name = 'body';
  rootBone.add(bodyBone);

  const neckHeadBone = new THREE.Bone();
  neckHeadBone.name = 'neck_head';
  neckHeadBone.position.set(0, 0.24, -0.96);
  bodyBone.add(neckHeadBone);

  const wingLBone = new THREE.Bone();
  wingLBone.name = 'wing_L';
  wingLBone.position.set(-0.46, 0.14, -0.32);
  bodyBone.add(wingLBone);

  const wingTipLBone = new THREE.Bone();
  wingTipLBone.name = 'wing_tip_L';
  wingTipLBone.position.set(-1.62, 0.02, 0.08);
  wingLBone.add(wingTipLBone);

  const wingRBone = new THREE.Bone();
  wingRBone.name = 'wing_R';
  wingRBone.position.set(0.46, 0.14, -0.32);
  bodyBone.add(wingRBone);

  const wingTipRBone = new THREE.Bone();
  wingTipRBone.name = 'wing_tip_R';
  wingTipRBone.position.set(1.62, 0.02, 0.08);
  wingRBone.add(wingTipRBone);

  const tailBone = new THREE.Bone();
  tailBone.name = 'tail';
  tailBone.position.set(0, 0.04, 1.02);
  bodyBone.add(tailBone);

  const legLBone = new THREE.Bone();
  legLBone.name = 'leg_L';
  legLBone.position.set(-0.26, -0.32, 0.22);
  bodyBone.add(legLBone);

  const footLBone = new THREE.Bone();
  footLBone.name = 'foot_L';
  footLBone.position.set(0, -0.34, 0.12);
  legLBone.add(footLBone);

  const legRBone = new THREE.Bone();
  legRBone.name = 'leg_R';
  legRBone.position.set(0.26, -0.32, 0.22);
  bodyBone.add(legRBone);

  const footRBone = new THREE.Bone();
  footRBone.name = 'foot_R';
  footRBone.position.set(0, -0.34, 0.12);
  legRBone.add(footRBone);

  rootGroup.add(rootBone);

  const bones: Record<string, THREE.Bone> = {
    root: rootBone,
    body: bodyBone,
    neck_head: neckHeadBone,
    wing_L: wingLBone,
    wing_tip_L: wingTipLBone,
    wing_R: wingRBone,
    wing_tip_R: wingTipRBone,
    tail: tailBone,
    leg_L: legLBone,
    foot_L: footLBone,
    leg_R: legRBone,
    foot_R: footRBone
  };
  const skeleton = new THREE.Skeleton(Object.values(bones));

  // 2. High-Quality PBR Materials (Feather Roughness, Smooth Down Plumage, Metallic Gold, Faceted Gems, Silk)
  const featherTex = getFeatherTextures();
  const downTex = getDownPlumageTextures();
  const goldTex = getRoyalGoldTextures();
  const bronzeTex = getBronzeTextures();
  const silkTex = getCrimsonSilkTextures();

  const makeFeatherMat = (hex: number, rough = 0.65, useDownTex = false) => {
    const tex = useDownTex ? downTex : featherTex;
    return new THREE.MeshStandardMaterial({
      color: hex,
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new THREE.Vector2(useDownTex ? 0.45 : 0.7, useDownTex ? 0.45 : 0.7),
      roughnessMap: tex.roughnessMap,
      roughness: rough,
      metalness: 0.04,
      envMapIntensity: 0.35
    });
  };

  const featherUmberMat = makeFeatherMat(v.primaryFeatherHex, 0.68, true);
  const featherBronzeMat = makeFeatherMat(v.secondaryFeatherHex, 0.64, true);
  const featherHighlightMat = makeFeatherMat(
    new THREE.Color(v.secondaryFeatherHex).lerp(new THREE.Color(0xd98a3c), 0.45).getHex(),
    0.58,
    false
  );
  const featherTipMat = makeFeatherMat(v.tipFeatherHex, 0.6, false);
  const headIvoryMat = makeFeatherMat(
    config.ageStage === 'elder' ? 0xd9d2c5 : config.ageStage === 'adult' ? 0xbdb09c : v.secondaryFeatherHex,
    0.72,
    true
  );

  const beakMat = new THREE.MeshStandardMaterial({
    color: v.beakHex,
    roughness: 0.32,
    metalness: 0.14,
    envMapIntensity: 0.6
  });
  const talonMat = new THREE.MeshStandardMaterial({
    color: 0x1e1612,
    roughness: 0.3,
    metalness: 0.25
  });
  const eyeSocketMat = new THREE.MeshStandardMaterial({ color: 0x18110c, roughness: 0.7 });
  const eyeAmberMat = new THREE.MeshStandardMaterial({
    color: v.eyeHex,
    emissive: v.eyeHex,
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.1
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x050303, roughness: 0.08, metalness: 0.2 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });

  const royalGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a23b,
    map: goldTex.map,
    normalMap: goldTex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: goldTex.roughnessMap,
    roughness: 0.26,
    metalness: 0.88,
    envMapIntensity: 1.05
  });
  const antiqueBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb87e2e,
    map: bronzeTex.map,
    normalMap: bronzeTex.normalMap,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 0.9
  });
  const crimsonSilkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: silkTex.map,
    normalMap: silkTex.normalMap,
    roughnessMap: silkTex.roughnessMap,
    roughness: 0.56,
    metalness: 0.12
  });

  const rubyMat = new THREE.MeshPhysicalMaterial({
    color: 0xa81020,
    emissive: 0x3b0208,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const emeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7838,
    emissive: 0x032610,
    emissiveIntensity: 0.3,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: 0x144cb8,
    emissive: 0x04163d,
    emissiveIntensity: 0.3,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });

  const regaliaMats = new Set<THREE.Material>([
    royalGoldMat,
    antiqueBronzeMat,
    crimsonSilkMat,
    rubyMat,
    emeraldMat,
    sapphireMat
  ]);

  const allMaterials = [
    featherUmberMat,
    featherBronzeMat,
    featherHighlightMat,
    featherTipMat,
    headIvoryMat,
    beakMat,
    talonMat,
    eyeSocketMat,
    eyeAmberMat,
    eyePupilMat,
    eyeGlintMat,
    royalGoldMat,
    antiqueBronzeMat,
    crimsonSilkMat,
    rubyMat,
    emeraldMat,
    sapphireMat
  ];

  const collector = new BoneBatchCollector();

  // 3. Torso, Muscular Chest & Layered Breast Plumage (Attached to `body`)
  const torsoProfile = [
    new THREE.Vector2(0.01, -1.1),
    new THREE.Vector2(0.22, -0.88),
    new THREE.Vector2(0.42, -0.45),
    new THREE.Vector2(0.58, 0.08),
    new THREE.Vector2(0.55, 0.52),
    new THREE.Vector2(0.38, 0.85),
    new THREE.Vector2(0.23, 1.04),
    new THREE.Vector2(0.01, 1.1)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 22);
  torsoGeo.rotateX(-Math.PI / 2);
  torsoGeo.scale(0.98, 0.9, 1.04);
  collector.add(bodyBone, featherUmberMat, torsoGeo);

  const keelGeo = new THREE.SphereGeometry(0.48, 18, 14);
  keelGeo.scale(1.04, 0.86, 1.38);
  collector.add(bodyBone, featherBronzeMat, keelGeo, new THREE.Vector3(0, -0.14, -0.26));

  // Layered Breast Plumage Feathers (4 rows of curved feathers)
  const breastFeatherGeo = createCamberedFeather(0.34, 0.14, 0.025, 0.016);
  for (let row = 0; row < 4; row++) {
    const zPos = -0.78 + row * 0.24;
    const count = row % 2 === 0 ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.15;
      const y = -0.46 + row * 0.02 + Math.abs(x) * 0.12;
      const mat =
        row === 0 && i >= 2 && i <= 4
          ? headIvoryMat
          : (i + row) % 2 === 0
            ? featherBronzeMat
            : featherHighlightMat;
      collector.add(
        bodyBone,
        mat,
        breastFeatherGeo,
        new THREE.Vector3(x, y, zPos),
        new THREE.Euler(-0.18, -Math.PI / 2 + x * 0.28, 0)
      );
    }
  }

  // 4. Head, Facial Plumage, Hooked Beak & Expressive Eyes (Attached to `neck_head`)
  const neckGeo = createBetweenGeo(
    new THREE.Vector3(0, -0.1, 0.08),
    new THREE.Vector3(0, 0.18, -0.22),
    0.34,
    0.26,
    18
  );
  collector.add(neckHeadBone, headIvoryMat, neckGeo);

  // Layered Nape & Collar Feathers around neck
  const napeGeo = createCamberedFeather(0.36, 0.12, 0.025, 0.015);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const mat = i % 3 === 0 ? featherHighlightMat : headIvoryMat;
    collector.add(
      neckHeadBone,
      mat,
      napeGeo,
      new THREE.Vector3(Math.sin(angle) * 0.24, 0.08 + Math.cos(angle) * 0.1, -0.14),
      new THREE.Euler(0.35, -Math.PI / 2 + angle, 0)
    );
  }

  const headGeo = new THREE.SphereGeometry(0.33, 20, 16);
  headGeo.scale(0.92, 0.88, 1.18);
  collector.add(neckHeadBone, headIvoryMat, headGeo, new THREE.Vector3(0, 0.22, -0.26));

  // White/Grey/Gold Cheek & Facial Plumage tufts (tucked behind Kundal earring)
  const cheekGeo = createCamberedFeather(0.22, 0.085, 0.018, 0.011);
  for (const side of [-1, 1]) {
    collector.add(
      neckHeadBone,
      featherHighlightMat,
      cheekGeo,
      new THREE.Vector3(side * 0.21, 0.07, -0.24),
      new THREE.Euler(0.12, -Math.PI / 2 + side * 2.35, 0)
    );
    // Fierce Recessed Eagle Brow Ridge
    const brow = createBetweenGeo(
      new THREE.Vector3(side * 0.13, 0.31, -0.45),
      new THREE.Vector3(side * 0.27, 0.295, -0.34),
      0.032,
      0.016,
      10
    );
    collector.add(neckHeadBone, headIvoryMat, brow);

    // Expressive Multi-Layered Eye (Socket, Amber Iris, Pupil, Catchlight)
    const sock = new THREE.SphereGeometry(0.078, 14, 12);
    collector.add(neckHeadBone, eyeSocketMat, sock, new THREE.Vector3(side * 0.23, 0.25, -0.42));

    const iris = new THREE.SphereGeometry(0.058, 14, 12);
    collector.add(neckHeadBone, eyeAmberMat, iris, new THREE.Vector3(side * 0.255, 0.25, -0.435));

    const pupil = new THREE.SphereGeometry(0.031, 10, 10);
    collector.add(neckHeadBone, eyePupilMat, pupil, new THREE.Vector3(side * 0.28, 0.25, -0.448));

    const glint = new THREE.SphereGeometry(0.015, 8, 8);
    collector.add(
      neckHeadBone,
      eyeGlintMat,
      glint,
      new THREE.Vector3(side * 0.29, 0.268, -0.456),
      undefined,
      undefined,
      false
    );
  }

  // Golden-Horn Cere Junction + Snug Hooked Eagle Beak + Lower Mandible
  const cereGeo = new THREE.SphereGeometry(0.115, 12, 10);
  cereGeo.scale(0.88, 0.9, 1.05);
  collector.add(neckHeadBone, beakMat, cereGeo, new THREE.Vector3(0, 0.215, -0.52));

  const beakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.225, -0.5),
    new THREE.Vector3(0, 0.205, -0.71),
    new THREE.Vector3(0, 0.125, -0.89),
    new THREE.Vector3(0, -0.02, -0.85)
  ]);
  const tubularSegments = 18;
  const radialSegments = 10;
  const upperBeakGeo = new THREE.TubeGeometry(beakCurve, tubularSegments, 0.11, radialSegments, false);
  const bPos = upperBeakGeo.attributes.position;
  const ringStride = radialSegments + 1;
  const centerPt = new THREE.Vector3();
  const vertPt = new THREE.Vector3();
  for (let seg = 0; seg <= tubularSegments; seg++) {
    const u = seg / tubularSegments;
    beakCurve.getPointAt(u, centerPt);
    const radiusScale = Math.max(0.03, Math.pow(1 - u, 0.8));
    for (let r = 0; r < ringStride; r++) {
      const idx = seg * ringStride + r;
      if (idx >= bPos.count) break;
      vertPt.fromBufferAttribute(bPos, idx).sub(centerPt);
      vertPt.x *= radiusScale * 0.72;
      vertPt.y *= radiusScale;
      vertPt.z *= radiusScale;
      vertPt.add(centerPt);
      bPos.setXYZ(idx, vertPt.x, vertPt.y, vertPt.z);
    }
  }
  upperBeakGeo.computeVertexNormals();
  collector.add(neckHeadBone, beakMat, upperBeakGeo);

  const lowerBeakGeo = createBetweenGeo(
    new THREE.Vector3(0, 0.16, -0.49),
    new THREE.Vector3(0, 0.115, -0.77),
    0.092,
    0.036,
    10
  );
  collector.add(neckHeadBone, beakMat, lowerBeakGeo);

  // Crown Crest Feathers behind Mukut
  const crestFeatherGeo = createCamberedFeather(0.45, 0.11, 0.03, 0.014);
  for (let i = -2; i <= 2; i++) {
    collector.add(
      neckHeadBone,
      i === 0 ? headIvoryMat : featherHighlightMat,
      crestFeatherGeo,
      new THREE.Vector3(i * 0.075, 0.42, -0.16),
      new THREE.Euler(0.32, -Math.PI / 2 + i * 0.18, 0)
    );
  }

  // 5. Broad Layered Wings (`wing_L` / `wing_tip_L` and `wing_R` / `wing_tip_R`)
  const innerAirfoilGeo = createWingAirfoil(1.66, 0.92, 0.7);
  const outerAirfoilGeo = createWingAirfoil(1.38, 0.66, 0.34);
  const secFeatherGeo = createCamberedFeather(1.06, 0.23, 0.045, 0.02);
  const covertGeo = createCamberedFeather(0.54, 0.14, 0.02, 0.016);
  const priFeatherGeo = createCamberedFeather(1.48, 0.22, 0.06, 0.02);
  const alulaGeo = createCamberedFeather(0.48, 0.11, 0.02, 0.014);

  const buildWingSide = (side: -1 | 1, innerBone: THREE.Bone, tipBone: THREE.Bone) => {
    // Inner Airfoil Base
    const innerScale = new THREE.Vector3(side, 1, 1);
    collector.add(innerBone, featherUmberMat, innerAirfoilGeo, undefined, undefined, innerScale);

    // 13 Overlapping Secondary Flight Feathers
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = side * (0.14 + t * 1.44);
      const z = 0.22 + Math.sin(t * Math.PI) * 0.1;
      const mat = i % 3 === 0 ? featherHighlightMat : i % 2 === 0 ? featherBronzeMat : featherUmberMat;
      collector.add(
        innerBone,
        mat,
        secFeatherGeo,
        new THREE.Vector3(x, -0.02, z),
        new THREE.Euler(0, -Math.PI / 2 + side * (0.12 - t * 0.1), 0)
      );
    }

    // 3 Rows of Overlapping Shoulder Coverts
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        const x = side * (0.12 + i * 0.18);
        const z = -0.18 + row * 0.18;
        const mat = (i + row) % 3 === 0 ? featherUmberMat : featherBronzeMat;
        collector.add(
          innerBone,
          mat,
          covertGeo,
          new THREE.Vector3(x, 0.055 - row * 0.01, z),
          new THREE.Euler(0, -Math.PI / 2 + side * 0.16, 0)
        );
      }
    }

    // Seamless Feathered Wrist Fairing + Outer Wing Airfoil (`wing_tip_L/R`)
    const wristCapGeo = new THREE.SphereGeometry(0.13, 12, 10);
    wristCapGeo.scale(1.4, 0.45, 2.2);
    collector.add(tipBone, featherBronzeMat, wristCapGeo, new THREE.Vector3(-side * 0.05, 0.01, 0.05));
    collector.add(tipBone, featherUmberMat, outerAirfoilGeo, undefined, undefined, innerScale);

    // 12 Long Graduated Primary Flight Feathers (white/ivory weathered tips on Elder Jatayu!)
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const x = side * (0.08 + t * 1.28);
      const z = 0.14 - t * 0.24;
      const yaw = side === 1 ? -(0.18 + t * 1.15) : -Math.PI + (0.18 + t * 1.15);
      const mat = i >= 6 ? featherTipMat : i % 2 === 0 ? featherHighlightMat : featherUmberMat;
      collector.add(
        tipBone,
        mat,
        priFeatherGeo,
        new THREE.Vector3(x, 0.01, z),
        new THREE.Euler(0, yaw, 0),
        new THREE.Vector3(0.78 + t * 0.36, 1, 1)
      );
    }

    // 3 Leading-Edge Alula Thumb Feathers
    for (let i = 0; i < 3; i++) {
      collector.add(
        tipBone,
        featherHighlightMat,
        alulaGeo,
        new THREE.Vector3(side * (0.1 + i * 0.14), 0.05, -0.26 + i * 0.04),
        new THREE.Euler(0, side === 1 ? -0.35 : -Math.PI + 0.35, 0)
      );
    }
  };

  buildWingSide(-1, wingLBone, wingTipLBone);
  buildWingSide(1, wingRBone, wingTipRBone);

  // Wingtip Ribbon Markers parented directly to `wing_tip_L` and `wing_tip_R`
  const leftTipMarker = new THREE.Object3D();
  leftTipMarker.position.set(-1.75, 0.02, 0.16);
  wingTipLBone.add(leftTipMarker);

  const rightTipMarker = new THREE.Object3D();
  rightTipMarker.position.set(1.75, 0.02, 0.16);
  wingTipRBone.add(rightTipMarker);

  // 6. Articulated 9-Feather Broad Eagle Tail Fan (`tail` bone)
  const tailFeatherGeo = createCamberedFeather(1.38, 0.24, 0.04, 0.018);
  for (let i = -4; i <= 4; i++) {
    const mat = Math.abs(i) >= 3 ? featherTipMat : i % 2 === 0 ? featherUmberMat : featherHighlightMat;
    collector.add(
      tailBone,
      mat,
      tailFeatherGeo,
      new THREE.Vector3(i * 0.065, Math.abs(i) * 0.008, 0.02),
      new THREE.Euler(0, -Math.PI / 2 + i * 0.15, 0)
    );
  }

  // 7. Feathered Muscular Legs & Hooked Talons (`leg_L/R` -> `foot_L/R`)
  const buildLegSide = (side: -1 | 1, legBone: THREE.Bone, footBone: THREE.Bone) => {
    const thigh = createBetweenGeo(
      new THREE.Vector3(0, 0.06, 0),
      new THREE.Vector3(0, -0.22, 0.06),
      0.16,
      0.11,
      14
    );
    collector.add(legBone, featherBronzeMat, thigh);

    const tarsus = createBetweenGeo(
      new THREE.Vector3(0, -0.2, 0.06),
      new THREE.Vector3(0, -0.35, 0.12),
      0.085,
      0.068,
      12
    );
    collector.add(legBone, beakMat, tarsus);

    const footPad = new THREE.SphereGeometry(0.11, 10, 8);
    footPad.scale(1.1, 0.55, 1.3);
    collector.add(footBone, beakMat, footPad);

    for (let t = -1; t <= 1; t++) {
      const talon = createCurvedTalonGeo(0.24, 0.028);
      collector.add(
        footBone,
        talonMat,
        talon,
        new THREE.Vector3(t * 0.055, -0.02, -0.06),
        new THREE.Euler(0, t * 0.24, 0)
      );
    }
    // Rear hallux talon
    const rearTalon = createCurvedTalonGeo(0.2, 0.024);
    collector.add(
      footBone,
      talonMat,
      rearTalon,
      new THREE.Vector3(0, -0.02, 0.09),
      new THREE.Euler(0, Math.PI, 0)
    );
    void side;
  };

  buildLegSide(-1, legLBone, footLBone);
  buildLegSide(1, legRBone, footRBone);

  // 8. Royal Ramayana Regalia — 100% Bone-Parented (ZERO Floating Parts!)
  if (showFullRoyalRegalia) {
    // --- A. Golden Mukut Crown seated flush on `neck_head` skull dome ---
    const mukutCenter = new THREE.Vector3(0, 0.46, -0.22);
    const lowerCirclet = new THREE.TorusGeometry(0.26, 0.042, 10, 28);
    collector.add(neckHeadBone, royalGoldMat, lowerCirclet, mukutCenter, new THREE.Euler(Math.PI / 2, 0, 0));

    const upperBand = new THREE.TorusGeometry(0.21, 0.028, 10, 24);
    collector.add(
      neckHeadBone,
      royalGoldMat,
      upperBand,
      new THREE.Vector3(0, 0.54, -0.22),
      new THREE.Euler(Math.PI / 2, 0, 0)
    );

    const crownDome = new THREE.SphereGeometry(0.21, 16, 12);
    crownDome.scale(1.0, 0.88, 1.0);
    collector.add(neckHeadBone, royalGoldMat, crownDome, new THREE.Vector3(0, 0.58, -0.22));

    const centralCrest = new THREE.ConeGeometry(0.085, 0.26, 12);
    collector.add(neckHeadBone, royalGoldMat, centralCrest, new THREE.Vector3(0, 0.78, -0.22));

    for (const side of [-1, 1]) {
      const finial = createBetweenGeo(
        new THREE.Vector3(side * 0.17, 0.54, -0.22),
        new THREE.Vector3(side * 0.26, 0.74, -0.22),
        0.05,
        0.008,
        10
      );
      collector.add(neckHeadBone, royalGoldMat, finial);
    }

    // Multi-Gemstone Mukut Settings (Red Ruby center, Green Emerald sides, Blue Sapphire flanking)
    const gemGeo = new THREE.OctahedronGeometry(0.042, 1);
    collector.add(
      neckHeadBone,
      rubyMat,
      gemGeo,
      new THREE.Vector3(0, 0.49, -0.47),
      undefined,
      new THREE.Vector3(1.2, 1.35, 0.75)
    );
    for (const side of [-1, 1]) {
      collector.add(
        neckHeadBone,
        emeraldMat,
        gemGeo,
        new THREE.Vector3(side * 0.14, 0.51, -0.42),
        undefined,
        new THREE.Vector3(0.9, 1.0, 0.7)
      );
      collector.add(
        neckHeadBone,
        sapphireMat,
        gemGeo,
        new THREE.Vector3(side * 0.22, 0.52, -0.32),
        undefined,
        new THREE.Vector3(0.8, 0.9, 0.7)
      );
    }

    // --- B. Sacred Crimson Tilak on Forehead (`neck_head`) ---
    const tilakGeo = new THREE.SphereGeometry(0.032, 10, 8);
    collector.add(
      neckHeadBone,
      rubyMat,
      tilakGeo,
      new THREE.Vector3(0, 0.35, -0.58),
      undefined,
      new THREE.Vector3(0.65, 2.2, 0.4)
    );

    // --- C. Traditional Kundal Earrings on Left & Right Sides of Head (`neck_head`) ---
    const kundalHoopGeo = new THREE.TorusGeometry(0.085, 0.02, 8, 18);
    const kundalDropGeo = new THREE.OctahedronGeometry(0.042, 1);
    for (const side of [-1, 1]) {
      collector.add(
        neckHeadBone,
        royalGoldMat,
        kundalHoopGeo,
        new THREE.Vector3(side * 0.3, 0.14, -0.25),
        new THREE.Euler(0, Math.PI / 2, 0)
      );
      collector.add(
        neckHeadBone,
        rubyMat,
        kundalDropGeo,
        new THREE.Vector3(side * 0.3, 0.04, -0.25),
        undefined,
        new THREE.Vector3(0.85, 1.35, 0.85)
      );
    }

    // --- D. 3-Layer Golden Bead Haar Necklaces + Central Ruby Pendant (`body`) ---
    const beadGeo = new THREE.SphereGeometry(0.034, 8, 6);
    const haarLayers: [number, number, number][] = [
      [-0.78, 0.36, -0.22],
      [-0.64, 0.44, -0.28],
      [-0.5, 0.51, -0.34]
    ];
    for (let l = 0; l < haarLayers.length; l++) {
      const [zBase, rx, yBase] = haarLayers[l];
      for (let i = 0; i < 15; i++) {
        const t = Math.PI + (Math.PI * i) / 14;
        const bx = rx * Math.cos(t);
        const by = yBase - Math.sin(t) * 0.16;
        const bz = zBase + Math.abs(bx) * 0.35;
        const mat = i % 4 === 0 ? royalGoldMat : antiqueBronzeMat;
        collector.add(bodyBone, mat, beadGeo, new THREE.Vector3(bx, by, bz));
      }
    }
    const pendantFrame = new THREE.TorusGeometry(0.11, 0.022, 8, 18);
    collector.add(bodyBone, royalGoldMat, pendantFrame, new THREE.Vector3(0, -0.49, -0.52), new THREE.Euler(0.35, 0, 0));
    collector.add(
      bodyBone,
      rubyMat,
      new THREE.OctahedronGeometry(0.085, 1),
      new THREE.Vector3(0, -0.49, -0.54),
      undefined,
      new THREE.Vector3(1.0, 1.25, 0.55)
    );

    // --- E. Decorative Golden Bajuband Armlets on Wing Shoulders (`wing_L` / `wing_R`) ---
    const armletGeo = new THREE.TorusGeometry(0.17, 0.028, 8, 18);
    armletGeo.scale(1.45, 0.52, 1.0);
    const armJewelGeo = new THREE.OctahedronGeometry(0.042, 1);
    for (const [side, wBone] of [[-1, wingLBone], [1, wingRBone]] as const) {
      collector.add(
        wBone,
        royalGoldMat,
        armletGeo,
        new THREE.Vector3(side * 0.26, 0.025, 0.02),
        new THREE.Euler(0, Math.PI / 2, 0)
      );
      collector.add(
        wBone,
        side === -1 ? rubyMat : emeraldMat,
        armJewelGeo,
        new THREE.Vector3(side * 0.26, 0.115, 0.02)
      );
    }

    // --- F. Golden Payal Anklets (`leg_L` / `leg_R`) ---
    const ankletGeo = new THREE.TorusGeometry(0.095, 0.024, 8, 16);
    for (const lBone of [legLBone, legRBone]) {
      collector.add(
        lBone,
        royalGoldMat,
        ankletGeo,
        new THREE.Vector3(0, -0.26, 0.09),
        new THREE.Euler(Math.PI / 2, 0, 0)
      );
    }

    // --- G. Symmetrical Crimson & Embroidered Gold Angavastram Ceremonial Shawl (`body`) ---
    const sashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 0.16, -0.44),
      new THREE.Vector3(-0.28, 0.36, -0.08),
      new THREE.Vector3(0.0, 0.42, 0.22),
      new THREE.Vector3(0.28, 0.36, -0.08),
      new THREE.Vector3(0.44, 0.16, -0.44),
      new THREE.Vector3(0.32, -0.22, -0.64),
      new THREE.Vector3(0.0, -0.36, -0.58),
      new THREE.Vector3(-0.32, -0.22, -0.64)
    ]);
    const sashGeo = new THREE.TubeGeometry(sashCurve, 36, 0.072, 8, true);
    sashGeo.scale(1.0, 0.58, 1.0);
    collector.add(bodyBone, crimsonSilkMat, sashGeo);
  } else if (showYoungCirclet) {
    // Youthful princely golden circlet & bronze neck torque for Young/Youth Jatayu
    const circlet = new THREE.TorusGeometry(0.24, 0.028, 8, 22);
    collector.add(neckHeadBone, royalGoldMat, circlet, new THREE.Vector3(0, 0.44, -0.22), new THREE.Euler(Math.PI / 2, 0, 0));
    collector.add(neckHeadBone, rubyMat, new THREE.OctahedronGeometry(0.032, 1), new THREE.Vector3(0, 0.45, -0.46));
    const torque = new THREE.TorusGeometry(0.34, 0.032, 8, 20);
    collector.add(bodyBone, antiqueBronzeMat, torque, new THREE.Vector3(0, -0.14, -0.78), new THREE.Euler(Math.PI / 2.2, 0, 0));
  }

  // Flush batched meshes onto skeleton bones
  const flushed = collector.flush(regaliaMats);

  // Build all 8 Skeletal AnimationClips & Controller
  const clips = buildJatayuAnimationClips();
  const animController = new JatayuAnimationController(rootGroup, clips);

  const dispose = () => {
    for (const g of flushed.disposables) g.dispose();
    for (const m of allMaterials) m.dispose();
  };

  return {
    root: rootGroup,
    skeleton,
    bones,
    animController,
    leftTipMarker,
    rightTipMarker,
    regaliaObjects: flushed.regaliaMeshes,
    drawCallMeshCount: flushed.meshes.length,
    dispose
  };
}
