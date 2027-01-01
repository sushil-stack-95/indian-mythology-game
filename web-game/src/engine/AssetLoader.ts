import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface LoadedGameAssets {
  storkGltf: GLTF | null;
  parrotGltf: GLTF | null;
  boulderGltf: GLTF | null;
  terrainMaps: {
    map: THREE.Texture;
    normalMap: THREE.Texture;
    roughnessMap: THREE.Texture;
  } | null;
  hdrDay: THREE.DataTexture | null;
  hdrDawn: THREE.DataTexture | null;
}

class AssetManager {
  private assets: LoadedGameAssets = {
    storkGltf: null,
    parrotGltf: null,
    boulderGltf: null,
    terrainMaps: null,
    hdrDay: null,
    hdrDawn: null
  };
  private loadPromise: Promise<LoadedGameAssets> | null = null;

  public async preloadAll(): Promise<LoadedGameAssets> {
    if (this.loadPromise) return this.loadPromise;

    const gltfLoader = new GLTFLoader();
    const rgbeLoader = new RGBELoader();
    const texLoader = new THREE.TextureLoader();

    const safeGltf = (url: string) =>
      gltfLoader.loadAsync(url).catch((err) => {
        console.warn(`Optional GLTF asset failed to load (${url}):`, err);
        return null;
      });

    const safeHdr = (url: string) =>
      rgbeLoader.loadAsync(url).catch((err) => {
        console.warn(`Optional HDRI failed to load (${url}):`, err);
        return null;
      });

    const safeTex = (url: string, isColor: boolean) =>
      texLoader
        .loadAsync(url)
        .then((t) => {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(36, 56);
          if (isColor) t.colorSpace = THREE.SRGBColorSpace;
          return t;
        })
        .catch(() => null);

    this.loadPromise = Promise.all([
      safeGltf('./assets/models/Stork.glb'),
      safeGltf('./assets/models/Parrot.glb'),
      safeGltf('./assets/models/boulder_01/boulder_01_1k.gltf'),
      safeHdr('./assets/hdri/sky_day.hdr'),
      safeHdr('./assets/hdri/sky_dawn.hdr'),
      safeTex('./assets/textures/terrain/diff_1k.jpg', true),
      safeTex('./assets/textures/terrain/nor_1k.jpg', false),
      safeTex('./assets/textures/terrain/rough_1k.jpg', false)
    ]).then(([stork, parrot, boulder, hdrDay, hdrDawn, tDiff, tNor, tRough]) => {
      if (hdrDay) hdrDay.mapping = THREE.EquirectangularReflectionMapping;
      if (hdrDawn) hdrDawn.mapping = THREE.EquirectangularReflectionMapping;

      this.assets = {
        storkGltf: stork,
        parrotGltf: parrot,
        boulderGltf: boulder,
        hdrDay,
        hdrDawn,
        terrainMaps:
          tDiff && tNor && tRough
            ? { map: tDiff, normalMap: tNor, roughnessMap: tRough }
            : null
      };
      return this.assets;
    });

    return this.loadPromise;
  }

  public get(): LoadedGameAssets {
    return this.assets;
  }

  public cloneGltfScene(gltf: GLTF): THREE.Object3D {
    return cloneSkeleton(gltf.scene);
  }
}

export const AssetLoader = new AssetManager();
