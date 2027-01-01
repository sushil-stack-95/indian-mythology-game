import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const cache = new Map<string, PBRTextureSet>();

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

function createFallbackSet(key: string): PBRTextureSet {
  const white = new THREE.DataTexture(new Uint8Array([220, 220, 220, 255]), 1, 1);
  white.needsUpdate = true;
  const flatNormal = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  flatNormal.needsUpdate = true;
  const rough = new THREE.DataTexture(new Uint8Array([165, 165, 165, 255]), 1, 1);
  rough.needsUpdate = true;
  const set: PBRTextureSet = { map: white, normalMap: flatNormal, roughnessMap: rough };
  cache.set(key, set);
  return set;
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function makeTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function generateSet(
  key: string,
  size: number,
  repeatX: number,
  repeatY: number,
  normalStrength: number,
  pixelFn: (u: number, v: number) => { r: number; g: number; b: number; h: number; rough: number }
): PBRTextureSet {
  const cached = cache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') {
    return createFallbackSet(key);
  }

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  if (!cCtx) {
    return createFallbackSet(key);
  }
  const cImg = cCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const { r, g, b, h, rough } = pixelFn(x / size, y / size);
      heights[y * size + x] = h;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      cImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      cImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      cImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, Math.round(rough * 255)));
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalCanvas = buildNormalFromHeight(heights, size, normalStrength);

  const set: PBRTextureSet = {
    map: makeTexture(colorCanvas, repeatX, repeatY, true),
    normalMap: makeTexture(normalCanvas, repeatX, repeatY, false),
    roughnessMap: makeTexture(roughCanvas, repeatX, repeatY, false)
  };
  cache.set(key, set);
  return set;
}

export function getFeatherTextures(): PBRTextureSet {
  return generateSet('feather_v3', 256, 1, 1, 0.85, (u, v) => {
    const dx = Math.abs(u - 0.5);
    const shaft = Math.exp(-dx * 36);
    // Delicate low-contrast feather barb grain along rachis (no harsh stripes)
    const barbCoord = v * 28 - dx * 14;
    const barbPhase = Math.sin(barbCoord * Math.PI * 2) * 0.5 + 0.5;
    const fineNoise = fbm(u * 18, v * 18, 17, 3);
    const mottle = fbm(u * 6, v * 8, 41, 3);
    const h = shaft * 0.35 + barbPhase * 0.14 + fineNoise * 0.31 + mottle * 0.2;
    const tone = 218 + h * 24 - dx * 14 + (mottle - 0.5) * 14;
    return {
      r: tone,
      g: tone * 0.97,
      b: tone * 0.92,
      h,
      rough: 0.62 + (1 - shaft) * 0.16
    };
  });
}

export function getDownPlumageTextures(): PBRTextureSet {
  return generateSet('down_plumage_v1', 256, 1, 1, 0.6, (u, v) => {
    // Soft omnidirectional mottled down plumage for head, neck, and chest (zero stripes)
    const macro = fbm(u * 6, v * 6, 33, 3);
    const micro = fbm(u * 20, v * 20, 77, 4);
    const h = macro * 0.6 + micro * 0.4;
    const tone = 222 + (h - 0.5) * 26;
    return {
      r: tone,
      g: tone * 0.97,
      b: tone * 0.93,
      h,
      rough: 0.66 + (1 - h) * 0.14
    };
  });
}

export function getRoyalGoldTextures(): PBRTextureSet {
  return generateSet('royal_gold_v2', 256, 2, 2, 2.4, (u, v) => {
    const hammered = fbm(u * 24, v * 24, 211, 3);
    const filigree = Math.sin(u * Math.PI * 18) * Math.cos(v * Math.PI * 18) * 0.5 + 0.5;
    const trim = v < 0.14 || v > 0.86 ? 0.35 : 0;
    const h = hammered * 0.45 + filigree * 0.32 + trim;
    return {
      r: 205 + h * 45,
      g: 158 + h * 36,
      b: 66 + h * 22,
      h,
      rough: 0.2 + (1 - hammered) * 0.18
    };
  });
}

export function getCrimsonSilkTextures(): PBRTextureSet {
  return generateSet('crimson_silk', 256, 3, 3, 2.0, (u, v) => {
    const weave = (Math.sin(u * Math.PI * 64) * Math.cos(v * Math.PI * 64)) * 0.5 + 0.5;
    const goldEdge = u < 0.12 || u > 0.88 ? 1 : 0;
    const motif = Math.sin(v * Math.PI * 12) * Math.cos(u * Math.PI * 12) > 0.68 ? 0.5 : 0;
    const h = weave * 0.4 + goldEdge * 0.4 + motif * 0.2;
    if (goldEdge > 0 || motif > 0.3) {
      return { r: 215, g: 162, b: 58, h, rough: 0.32 };
    }
    return {
      r: 128 + weave * 28,
      g: 16 + weave * 8,
      b: 24 + weave * 10,
      h,
      rough: 0.52 + (1 - weave) * 0.16
    };
  });
}

export function getSandstoneTextures(repeat = 1): PBRTextureSet {
  return generateSet(`sandstone_${repeat}`, 256, repeat, repeat, 3.2, (u, v) => {
    const strata = Math.sin((v * 11 + fbm(u * 6, v * 6, 31, 3) * 1.4) * Math.PI * 2) * 0.5 + 0.5;
    const grain = fbm(u * 26, v * 26, 47, 4);
    const crack = Math.abs(fbm(u * 10, v * 10, 89, 3) - 0.5) < 0.03 ? -0.3 : 0;
    const h = strata * 0.45 + grain * 0.55 + crack;
    return {
      r: 132 + h * 58,
      g: 102 + h * 44,
      b: 78 + h * 30,
      h,
      rough: 0.78 + (1 - strata) * 0.16
    };
  });
}

export function getTerrainTextures(repeat = 24): PBRTextureSet {
  return generateSet(`terrain_${repeat}`, 256, repeat, repeat, 2.8, (u, v) => {
    const n1 = fbm(u * 14, v * 14, 73, 4);
    const n2 = fbm(u * 38, v * 38, 105, 3);
    const h = n1 * 0.65 + n2 * 0.35;
    const shade = 190 + h * 65;
    return { r: shade, g: shade, b: shade, h, rough: 0.85 + (1 - n2) * 0.12 };
  });
}

export function getBronzeTextures(): PBRTextureSet {
  return generateSet('bronze', 256, 2, 2, 2.2, (u, v) => {
    const hammered = fbm(u * 20, v * 20, 211, 3);
    const filigree = Math.sin(u * Math.PI * 16) * Math.cos(v * Math.PI * 16) * 0.5 + 0.5;
    const border = v < 0.12 || v > 0.88 ? 0.35 : 0;
    const h = hammered * 0.5 + filigree * 0.25 + border;
    return {
      r: 186 + h * 48,
      g: 138 + h * 36,
      b: 54 + h * 20,
      h,
      rough: 0.22 + (1 - hammered) * 0.22
    };
  });
}

export function getBarkTextures(): PBRTextureSet {
  return generateSet('bark', 256, 2, 4, 3.6, (u, v) => {
    const ridge = Math.sin((u * 18 + fbm(u * 6, v * 6, 303, 3) * 1.6) * Math.PI * 2) * 0.5 + 0.5;
    const grain = fbm(u * 22, v * 48, 317, 3);
    const h = ridge * 0.65 + grain * 0.35;
    return { r: 78 + h * 48, g: 56 + h * 34, b: 38 + h * 22, h, rough: 0.88 + (1 - ridge) * 0.1 };
  });
}

export function getFoliageTextures(): PBRTextureSet {
  return generateSet('foliage', 256, 2, 2, 2.4, (u, v) => {
    const leaves = fbm(u * 22, v * 22, 401, 4);
    const detail = fbm(u * 48, v * 48, 419, 2);
    const h = leaves * 0.6 + detail * 0.4;
    return { r: 46 + h * 48, g: 98 + h * 68, b: 40 + h * 28, h, rough: 0.68 + (1 - detail) * 0.2 };
  });
}

export function getWaterNormalMap(): THREE.Texture {
  const set = generateSet('water', 256, 4, 48, 1.35, (u, v) => {
    const w1 = Math.sin((u * 6 + v * 4) * Math.PI * 2) * 0.5 + 0.5;
    const w2 = Math.cos((u * 10 - v * 7) * Math.PI * 2) * 0.5 + 0.5;
    const rip = fbm(u * 12, v * 12, 509, 3);
    const h = w1 * 0.4 + w2 * 0.35 + rip * 0.25;
    return { r: 30, g: 95, b: 120, h, rough: 0.14 };
  });
  return set.normalMap;
}
