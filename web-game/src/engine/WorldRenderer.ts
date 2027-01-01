import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CameraPreset, ChapterConfig, CharacterConfig, KathaScrollDef } from '../types/game';
import { AssetLoader } from './AssetLoader';
import { ArticulatedAvianRig, buildCharacterRig } from './CharacterMeshBuilder';
import { JatayuAnimState } from './JatayuAnimations';
import { FlightPhysics } from './FlightPhysics';
import { SmartActionEvent, TwoInputControls } from './Controls';
import { AudioSynth } from './AudioSynth';
import { VfxSystem } from './VfxSystem';
import {
  buildAshramKutir,
  buildCliffCrag,
  buildCloudCluster,
  buildFinishBeacon,
  buildKathaScrollMesh,
  buildMokshaShrine,
  buildPushpakBoss,
  buildRakshasaScout,
  buildStoneArch,
  buildTerrainAndRiver,
  buildThermalUpdraft,
  buildTreeGroup,
  buildWindGate,
  getTerrainHeightAt
} from './WorldPropsBuilder';

export interface HudSnapshot {
  speed: number;
  hp: number;
  maxHp: number;
  heat: number;
  flapCharges: number;
  maxFlapCharges: number;
  ringsPassed: number;
  ringsTarget: number;
  scrollsCollected: number;
  scrollsTotal: number;
  bossPhase: number;
  bossHp: number;
  bossMaxHp: number;
  bossPhaseLabel: string;
  lockTargetActive: boolean;
  incomingThreatActive: boolean;
  solarCharge: number;
  inBoundaryWind: boolean;
  scrollHintTimer: number;
  activeDialogue: { speaker: string; line: string } | null;
  endlessScore: number;
  shardsEarned: number;
  hasFinishLine: boolean;
  finishLabel: string;
  distanceRemainingMeters: number;
  distanceProgress: number;
  requirementWarning: string | null;
  waypointOffscreen: boolean;
  waypointX: number;
  waypointY: number;
  waypointAngleDeg: number;
}

interface RingEntity {
  mesh: THREE.Group;
  passed: boolean;
  pos: THREE.Vector3;
  isCoolMist?: boolean;
}

interface ThermalEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  radius: number;
  height: number;
}

interface ScrollEntity {
  def: KathaScrollDef;
  mesh: THREE.Group;
  collected: boolean;
}

interface ScoutEnemy {
  mesh: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  pos: THREE.Vector3;
  alive: boolean;
  fireTimer: number;
  flapOffset: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  deflected: boolean;
  life: number;
}

export interface WorldCallbacks {
  onChapterCompleted: (shardsEarned: number, newScrolls: string[]) => void;
  onChapterFailed: (reason: 'hp' | 'heat' | 'crash', score: number) => void;
}

export class WorldRenderer {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;

  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private pmremGenerator: THREE.PMREMGenerator;
  private defaultEnvTex: THREE.Texture;
  // Keep the generated PMREM target so it can be disposed when chapters change.
  private chapterEnvTarget: THREE.WebGLRenderTarget | null = null;
  private sky: Sky;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private sunPosition = new THREE.Vector3();

  private physics: FlightPhysics;
  private controls: TwoInputControls;
  private audio: AudioSynth;
  private callbacks: WorldCallbacks;

  private worldGroup = new THREE.Group();
  private vfx: VfxSystem;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private playerRig: ArticulatedAvianRig | null = null;
  private sampatiRig: ArticulatedAvianRig | null = null;
  private bossGroup: THREE.Group | null = null;
  private bossBowGroup: THREE.Group | null = null;
  private bossUmbrellaGroup: THREE.Group | null = null;
  private bossChariotHull: THREE.Group | null = null;
  private ramShrineGroup: THREE.Group | null = null;
  private finishBeaconGroup: THREE.Group | null = null;
  private finishPos: THREE.Vector3 | null = null;
  private totalStartDistance = 0;
  private requirementWarningTimer = 0;
  private requirementWarningText: string | null = null;
  private mokshaOutroTimer = 0;
  private waterNormalTex: THREE.Texture | null = null;

  private rings: RingEntity[] = [];
  private thermals: ThermalEntity[] = [];
  private scrolls: ScrollEntity[] = [];
  private scouts: ScoutEnemy[] = [];
  private projectiles: ProjectileEntity[] = [];
  private solarFlares: THREE.Mesh[] = [];
  private clouds: THREE.Group[] = [];
  private obstacles: { x: number; z: number; minY: number; maxY: number; radius: number }[] = [];
  private spawnProtectionTimer = 0;

  private chapter: ChapterConfig | null = null;
  private character: CharacterConfig | null = null;
  private lang: 'en' | 'hi' = 'en';

  // Gameplay state
  private running = false;
  private paused = false;
  private hp = 100;
  private maxHp = 100;
  private heat = 0;
  private overheatGraceTimer = 0;
  private ringsPassed = 0;
  private endlessScore = 0;
  private shardsEarned = 0;
  private bossPhase = 1;
  private bossHp = 100;
  private bossMaxHp = 100;
  private bossFireTimer = 1.5;
  private bossOrbitAngle = 0;
  private bossZ = -180;
  private scoutsDefeated = 0;
  private scrollHintTimer = 0;
  private talonDamageBonus = 1.0;

  // Checkpoint snapshot
  private checkpointPos = new THREE.Vector3(0, 24, 0);
  private checkpointYaw = 0;
  private checkpointBossPhase = 1;
  private endlessNextChunkZ = -90;

  // Dialogue & Camera state
  private shownDialogueIds = new Set<string>();
  private activeDialogue: { speaker: string; line: string } | null = null;
  private activeDialogueTimer = 0;
  private cameraPreset: CameraPreset = 'chase';
  private cameraLookAt = new THREE.Vector3();
  private camPosCurrent = new THREE.Vector3(0, 28, 12);
  private debugAnimOverride: JatayuAnimState | null = null;
  private debugCameraOverride: CameraPreset | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    controls: TwoInputControls,
    audio: AudioSynth,
    callbacks: WorldCallbacks
  ) {
    this.controls = controls;
    this.audio = audio;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x9bc7e6, 0.0018);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 800);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Physically-based Image-Based Lighting (IBL) for metallic bronze/gold & water reflections
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.defaultEnvTex = this.pmremGenerator.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.defaultEnvTex;
    this.scene.environmentIntensity = 0.55;
    roomEnv.dispose();

    // Physically-based Atmospheric Scattering Sky
    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    this.scene.add(this.sky);

    // Three-point + GI Hemisphere Lighting
    this.hemiLight = new THREE.HemisphereLight(0xffe9c2, 0x3b4d3f, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0cc, 2.35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 115;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x8bbdff, 0.65);
    this.rimLight.position.set(-50, 40, 80);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.vfx = new VfxSystem(this.worldGroup);

    // Cinematic Post-Processing Pipeline (Render + Selective Bloom + ACES Output)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.14, // subtle selective bloom that preserves crisp feather & gold PBR detail
      0.32,
      0.94
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.physics = new FlightPhysics(
      {
        vMin: 8,
        vCruise: 20,
        vMax: 40,
        gravityEffective: -6.2,
        diveAcceleration: 25,
        climbBleedFactor: 1.2,
        pitchSpeed: 72,
        maxBankAngleDeg: 50,
        yawFromBankDegPerSec: 50,
        autoLevelSpeed: 4.8,
        flapImpulse: 10,
        maxFlapCharges: 4,
        flapRechargeSec: 2,
        velocityAlignRate: 6.5,
        baseDrag: 0.014,
        inducedDragMultiplier: 0.008
      },
      new THREE.Vector3(0, 24, 0)
    );

    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.bloomPass.setSize(window.innerWidth, window.innerHeight);
  };

  public setLanguage(lang: 'en' | 'hi'): void {
    this.lang = lang;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.audio.updateWind(0, !paused && this.running);
  }

  public setDebugState(opts: {
    anim?: JatayuAnimState | null;
    cameraPreset?: CameraPreset | null;
    dialogue?: { speaker: string; line: string } | null;
    snapCamera?: boolean;
  }): void {
    if (opts.anim !== undefined) {
      this.debugAnimOverride = opts.anim;
      if (this.playerRig && opts.anim) {
        const phaseMap: Partial<Record<JatayuAnimState, number>> = {
          idle: 0.8,
          flap: 0.34,
          glide: 1.0,
          dive: 0.4,
          flying: 0.35
        };
        this.playerRig.jatayuRig.animController.forceState(opts.anim, phaseMap[opts.anim] ?? 0.25);
        this.playerRig.resetTrails(this.physics.state.position);
      }
    }
    if (opts.cameraPreset !== undefined) {
      this.debugCameraOverride = opts.cameraPreset;
      if (opts.snapCamera) {
        this.updateCamera(1.0, opts.anim === 'dive');
        this.composer.render();
      }
    }
    if (opts.dialogue !== undefined) {
      this.activeDialogue = opts.dialogue;
      this.activeDialogueTimer = opts.dialogue ? 999 : 0;
    }
  }

  public getDebugMetrics(): {
    animState: JatayuAnimState | null;
    cameraPreset: CameraPreset;
    boneCount: number;
    regaliaCount: number;
    drawCallMeshCount: number;
    viewportHeightFraction: number;
    hasSampati: boolean;
    playerPos: [number, number, number];
    cameraPos: [number, number, number];
  } {
    let viewportHeightFraction = 0;
    if (this.playerRig) {
      const box = new THREE.Box3().setFromObject(this.playerRig.root);
      const minProj = box.min.clone().project(this.camera);
      const maxProj = box.max.clone().project(this.camera);
      viewportHeightFraction = Math.abs(maxProj.y - minProj.y) * 0.5;
    }
    const ps = this.physics.state.position;
    return {
      animState: this.playerRig ? this.playerRig.getCurrentAnimState() : null,
      cameraPreset: this.debugCameraOverride ?? this.cameraPreset,
      boneCount: this.playerRig ? this.playerRig.jatayuRig.skeleton.bones.length : 0,
      regaliaCount: this.playerRig ? this.playerRig.jatayuRig.regaliaObjects.length : 0,
      drawCallMeshCount: this.playerRig ? this.playerRig.jatayuRig.drawCallMeshCount : 0,
      viewportHeightFraction: Number(viewportHeightFraction.toFixed(3)),
      hasSampati: Boolean(this.sampatiRig),
      playerPos: [Number(ps.x.toFixed(2)), Number(ps.y.toFixed(2)), Number(ps.z.toFixed(2))],
      cameraPos: [
        Number(this.camera.position.x.toFixed(2)),
        Number(this.camera.position.y.toFixed(2)),
        Number(this.camera.position.z.toFixed(2))
      ]
    };
  }

  public activateScrollHint(): void {
    this.scrollHintTimer = 60;
  }

  public applyPreBlessing(): void {
    this.talonDamageBonus = 1.2;
    this.physics.state.flapCharges = this.character ? this.character.tuning.maxFlapCharges + 1 : 5;
  }

  public reviveAtCheckpoint(): void {
    this.hp = Math.round(this.maxHp * 0.5);
    this.heat = 15;
    this.overheatGraceTimer = 0;
    this.spawnProtectionTimer = 1.5;
    this.resetToCheckpointInternal(false);
    this.running = true;
    this.paused = false;
  }

  public retryFromCheckpoint(): void {
    this.hp = this.maxHp;
    this.heat = 0;
    this.overheatGraceTimer = 0;
    this.spawnProtectionTimer = 1.5;
    this.resetToCheckpointInternal(true);
    this.running = true;
    this.paused = false;
  }

  private resetToCheckpointInternal(resetBossPhaseHp: boolean): void {
    this.physics.reset(this.checkpointPos, this.checkpointYaw);
    this.playerRig?.resetTrails(this.checkpointPos);
    this.clearProjectiles();
    if (this.chapter?.hasBoss && resetBossPhaseHp) {
      this.bossPhase = this.checkpointBossPhase;
      this.bossHp = this.bossMaxHp;
      this.bossZ = this.checkpointPos.z - 65;
    }
  }

  public startChapter(
    chapter: ChapterConfig,
    character: CharacterConfig,
    collectedScrollIds: string[],
    lang: 'en' | 'hi'
  ): void {
    this.chapter = chapter;
    this.character = character;
    this.lang = lang;
    this.talonDamageBonus = 1.0;
    this.scrollHintTimer = 0;
    this.requirementWarningTimer = 0;
    this.requirementWarningText = null;
    this.mokshaOutroTimer = 0;
    this.spawnProtectionTimer = 1.5;

    this.clearWorld();

    // Chapter 5 uses a gentle wounded-wing glide envelope so the emotional finale breathes
    const effectiveTuning =
      chapter.index === 5
        ? {
            ...character.tuning,
            vMin: 7.0,
            vCruise: 13.5,
            vMax: 18.5,
            diveAcceleration: 10.0,
            flapImpulse: 5.5
          }
        : character.tuning;

    this.physics.setTuning(effectiveTuning);
    const startPos = new THREE.Vector3(0, chapter.index === 5 ? 14 : 26, 0);
    this.checkpointPos.copy(startPos);
    this.checkpointYaw = 0;
    this.checkpointBossPhase = 1;

    this.physics.reset(startPos, 0);
    this.camPosCurrent.copy(startPos).add(new THREE.Vector3(0, 4, 12));
    this.cameraLookAt.copy(startPos);

    this.hp = 100;
    this.maxHp = 100;
    this.heat = 0;
    this.overheatGraceTimer = 0;
    this.ringsPassed = 0;
    this.endlessScore = 0;
    this.shardsEarned = 0;
    this.bossPhase = 1;
    this.bossHp = 100;
    this.bossZ = -85;
    this.scoutsDefeated = 0;
    this.shownDialogueIds.clear();
    this.activeDialogue = null;
    this.activeDialogueTimer = 0;
    this.cameraPreset = chapter.index === 5 ? 'moksha' : 'chase';

    this.playerRig = buildCharacterRig(character, this.worldGroup);
    this.playerRig.root.position.copy(startPos);
    this.playerRig.resetTrails(startPos);
    this.playerRig.triggerAction('takeoff');
    this.worldGroup.add(this.playerRig.root);

    this.configureSkyAndLighting(chapter);
    this.buildBiomeEnvironment(chapter);
    this.populateScrolls(chapter, collectedScrollIds);

    this.running = true;
    this.paused = false;
    this.triggerDialogueByProgress(0.02);
  }

  private configureSkyAndLighting(chapter: ChapterConfig): void {
    const uniforms = this.sky.material.uniforms;
    let elevationDeg = 22;
    let azimuthDeg = 132; // Side-lit warm golden sunlight to sculpt 3D terrain & prevent center glare
    let turbidity = 3.6;
    let rayleigh = 1.3;
    let fogColor = 0x9acae8;
    let fogDensity = 0.0014;
    let sunColor = 0xfff0cc;
    let sunIntensity = 2.25;

    if (chapter.biome === 'mountain_canyon') {
      elevationDeg = 22;
      azimuthDeg = 130;
      turbidity = 3.2;
      rayleigh = 1.25;
      fogColor = 0xa8d2eb;
    } else if (chapter.biome === 'surya_sky') {
      elevationDeg = 38;
      azimuthDeg = 165;
      turbidity = 9.5;
      rayleigh = 2.8;
      fogColor = 0xe88e48;
      fogDensity = 0.0013;
      sunColor = 0xffca7a;
      sunIntensity = 2.6;
    } else if (chapter.biome === 'panchavati_forest') {
      elevationDeg = 28;
      azimuthDeg = 138;
      turbidity = 3.4;
      rayleigh = 1.15;
      fogColor = 0x8cc9ba;
      fogDensity = 0.0015;
    } else if (chapter.biome === 'storm_ravine') {
      elevationDeg = 4.5;
      azimuthDeg = 145;
      turbidity = 14.0;
      rayleigh = 0.45;
      fogColor = 0x262138;
      fogDensity = 0.0028;
      sunColor = 0xb5a6e0;
      sunIntensity = 1.45;
    } else if (chapter.biome === 'moksha_grove') {
      elevationDeg = 12;
      azimuthDeg = 152;
      turbidity = 5.5;
      rayleigh = 2.1;
      fogColor = 0xf0c986;
      fogDensity = 0.0017;
      sunColor = 0xffdf99;
      sunIntensity = 2.35;
    }

    uniforms['turbidity'].value = turbidity;
    uniforms['rayleigh'].value = rayleigh;
    uniforms['mieCoefficient'].value = 0.005;
    uniforms['mieDirectionalG'].value = 0.82;

    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    this.sunPosition.setFromSphericalCoords(1, phi, theta);
    uniforms['sunPosition'].value.copy(this.sunPosition);

    this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    this.sunLight.color.setHex(sunColor);
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.color.setHex(fogColor);

    // Apply real CC0 Poly Haven HDRI skybox & IBL environment when loaded
    const assets = AssetLoader.get();
    const useDawnHdr =
      chapter.biome === 'surya_sky' || chapter.biome === 'storm_ravine' || chapter.biome === 'moksha_grove';
    const hdrTex = useDawnHdr ? assets.hdrDawn : assets.hdrDay;
    // PMREM conversion allocates GPU render targets. Release the previous chapter's
    // target before creating another one to avoid accumulating GPU memory on replay.
    this.chapterEnvTarget?.dispose();
    this.chapterEnvTarget = null;

    if (hdrTex) {
      this.sky.visible = false;
      this.scene.background = hdrTex;
      this.scene.backgroundBlurriness = 0.015;
      this.scene.backgroundIntensity = chapter.biome === 'storm_ravine' ? 0.35 : 0.92;
      this.chapterEnvTarget = this.pmremGenerator.fromEquirectangular(hdrTex);
      this.scene.environment = this.chapterEnvTarget.texture;
      this.scene.environmentIntensity = chapter.biome === 'storm_ravine' ? 0.45 : 0.78;
    } else {
      this.sky.visible = true;
      this.scene.background = null;
      this.scene.environment = this.defaultEnvTex;
    }
  }

  private clearProjectiles(): void {
    for (const p of this.projectiles) {
      this.worldGroup.remove(p.mesh);
    }
    this.projectiles.length = 0;
  }

  private clearWorld(): void {
    this.vfx.clear();
    this.hitstopTimer = 0;
    this.cameraShake = 0;
    this.playerRig?.dispose();
    this.sampatiRig?.dispose();
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.rings = [];
    this.thermals = [];
    this.scrolls = [];
    this.scouts = [];
    this.projectiles = [];
    this.solarFlares = [];
    this.clouds = [];
    this.obstacles = [];
    this.playerRig = null;
    this.sampatiRig = null;
    this.bossGroup = null;
    this.bossBowGroup = null;
    this.bossUmbrellaGroup = null;
    this.bossChariotHull = null;
    this.ramShrineGroup = null;
    this.finishBeaconGroup = null;
    this.finishPos = null;
    this.totalStartDistance = 0;
    this.waterNormalTex = null;
  }

  private buildBiomeEnvironment(chapter: ChapterConfig): void {
    // 1. Sculpted Heightmap Terrain & Flowing Normal-Mapped River (Omitted in high-altitude Surya Yatra!)
    if (chapter.biome !== 'surya_sky') {
      const { terrain, river, waterNormal } = buildTerrainAndRiver(chapter.biome);
      this.worldGroup.add(terrain);
      if (river) this.worldGroup.add(river);
      this.waterNormalTex = waterNormal;

      // 2. Bottom-grounded Cliff Crags, Ashram Kutirs & Organic Trees
      const landmarkCount = chapter.isEndless ? 36 : 56;
      for (let i = 0; i < landmarkCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (36 + ((i * 19) % 72));
        const z = -22 - i * 17;

        const groundY = getTerrainHeightAt(x, z, chapter.biome);

        if (
          chapter.biome === 'panchavati_forest' ||
          chapter.biome === 'moksha_grove' ||
          (chapter.biome === 'endless_sky' && i % 2 === 0)
        ) {
          if (chapter.biome === 'panchavati_forest' && i % 9 === 0) {
            const hutX = side * 26;
            const hutY = getTerrainHeightAt(hutX, z, chapter.biome);
            const hut = buildAshramKutir();
            hut.position.set(hutX, Math.max(0.2, hutY - 0.3), z);
            hut.rotation.y = side * -0.5;
            this.worldGroup.add(hut);
          } else {
            const treeScale = 1.3 + (i % 3) * 0.45;
            const tree = buildTreeGroup(i * 1.37, treeScale);
            tree.position.set(x, groundY - 1.1, z);
            this.worldGroup.add(tree);
            this.obstacles.push({
              x,
              z,
              minY: groundY - 1,
              maxY: groundY + 11 * treeScale,
              radius: 3.2 * treeScale
            });
          }
        } else {
          const cragScaleX = 7 + (i % 5) * 2.2;
          const cragH = 16 + (i % 4) * 7;
          const crag = buildCliffCrag(i * 2.1, cragScaleX, cragH, chapter.biome);
          crag.position.set(x, groundY - 2.2, z);
          this.worldGroup.add(crag);
          this.obstacles.push({
            x,
            z,
            minY: groundY - 2,
            maxY: groundY + cragH * 0.72,
            radius: cragScaleX * 0.65
          });
        }
      }

      if (chapter.biome === 'mountain_canyon') {
        for (const zArch of [-115, -245, -365]) {
          const arch = buildStoneArch(68, 44);
          arch.position.set(0, 0, zArch);
          this.worldGroup.add(arch);
        }
      }
    } else {
      // Blazing Surya Sun Sphere high ahead for Chapter 2: Surya Yatra
      const surya = new THREE.Mesh(
        new THREE.SphereGeometry(52, 24, 18),
        new THREE.MeshBasicMaterial({ color: 0xffe07d })
      );
      surya.position.set(0, 175, -620);
      this.worldGroup.add(surya);
    }

    // 3. Layered Volumetric Cloud Banks (Extra dense stratospheric cloud sea for Surya Yatra!)
    const cloudTint =
      chapter.biome === 'storm_ravine'
        ? 0x453e59
        : chapter.biome === 'surya_sky'
          ? 0xffcf99
          : 0xfff8ed;
    const cloudCount = chapter.biome === 'surya_sky' ? 42 : 18;
    for (let i = 0; i < cloudCount; i++) {
      const cloud = buildCloudCluster(
        chapter.biome === 'surya_sky' ? 1.8 + (i % 4) * 0.65 : 1.2 + (i % 3) * 0.55,
        cloudTint
      );
      cloud.position.set(
        Math.sin(i * 2.1) * (chapter.biome === 'surya_sky' ? 140 : 110),
        chapter.biome === 'surya_sky' ? 8 + (i % 7) * 14 : 52 + (i % 5) * 12,
        -30 - i * (chapter.biome === 'surya_sky' ? 18 : 32)
      );
      this.worldGroup.add(cloud);
      this.clouds.push(cloud);
    }

    // 4. Chapter-Specific Gameplay Entities
    if (chapter.index === 1 || chapter.index === 2) {
      this.spawnSampatiEscort();
    }

    if (chapter.index === 1) {
      this.spawnRingCourse(5, 22, -75, -72, false);
      this.spawnThermal(0, -145);
      this.spawnThermal(-12, -290);
    } else if (chapter.index === 2) {
      this.spawnRingCourse(6, 26, -70, -72, true);
      this.spawnSolarFlares();
    } else if (chapter.index === 3) {
      this.spawnRingCourse(5, 26, -75, -78, false);
      this.spawnRakshasaScouts();
    } else if (chapter.index === 4) {
      this.spawnPushpakBoss();
    } else if (chapter.index === 5) {
      this.spawnRingCourse(3, 14, -55, -55, false);
      this.spawnMokshaShrine();
    } else if (chapter.isEndless) {
      this.endlessNextChunkZ = -65;
      for (let i = 0; i < 6; i++) {
        this.spawnEndlessChunk();
      }
    }

    // 5. Chapter Finish Line Vertical Beacon & Gate
    if (chapter.finishLine) {
      this.finishBeaconGroup = buildFinishBeacon(chapter.finishLine.style);
      this.finishPos = new THREE.Vector3(
        chapter.finishLine.position[0],
        chapter.finishLine.position[1],
        chapter.finishLine.position[2]
      );
      this.finishBeaconGroup.position.copy(this.finishPos);
      this.worldGroup.add(this.finishBeaconGroup);
      this.totalStartDistance = Math.max(1, this.physics.state.position.distanceTo(this.finishPos));
    }
  }

  private spawnSampatiEscort(): void {
    const sampatiChar: CharacterConfig = {
      id: 'sampati_npc',
      heroFamily: 'sampati',
      displayName: { en: 'Sampati', hi: 'सम्पाती' },
      title: { en: 'Elder Brother', hi: 'अग्रज' },
      ageStage: 'adult',
      unlockedByDefault: true,
      meshBuilderId: 'avian_rig',
      abilities: ['sky_dash'],
      visuals: {
        scale: 1.05,
        primaryFeatherHex: 0x5d3518,
        secondaryFeatherHex: 0xa8642c,
        tipFeatherHex: 0xffd07a,
        beakHex: 0xe69f30,
        eyeHex: 0xfff078,
        trailHex: 0xffbb55,
        hasBronzeArmor: false,
        hasRoyalRegalia: true,
        hasBattleScars: false,
        hasSolarAura: true
      },
      tuning: this.character!.tuning
    };
    this.sampatiRig = buildCharacterRig(sampatiChar, this.worldGroup);
    this.sampatiRig.root.position.set(10, 30, -24);
    this.worldGroup.add(this.sampatiRig.root);
  }

  private spawnRingCourse(
    count: number,
    baseY: number,
    startZ: number,
    stepZ: number,
    alternateCoolMist: boolean
  ): void {
    for (let i = 0; i < count; i++) {
      const z = startZ + i * stepZ;
      const x = Math.sin(i * 1.4) * 20;
      const y = baseY + (this.chapter?.index === 2 ? i * 10 : Math.cos(i * 1.1) * 7);
      const isCoolMist = alternateCoolMist && i % 2 === 1;
      this.addRing(new THREE.Vector3(x, y, z), isCoolMist);
    }
  }

  private addRing(pos: THREE.Vector3, isCoolMist = false): void {
    const gate = buildWindGate(isCoolMist);
    gate.position.copy(pos);
    this.worldGroup.add(gate);
    this.rings.push({ mesh: gate, passed: false, pos: pos.clone(), isCoolMist });
  }

  private spawnThermal(x: number, z: number): void {
    const height = 65;
    const radius = 9.5;
    const mesh = buildThermalUpdraft(height, radius);
    mesh.position.set(x, height * 0.5, z);
    this.worldGroup.add(mesh);
    this.thermals.push({ mesh, pos: new THREE.Vector3(x, height * 0.5, z), radius, height });
  }

  private spawnSolarFlares(): void {
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 7; i++) {
      const flare = new THREE.Mesh(new THREE.IcosahedronGeometry(5.2, 2), flareMat);
      flare.position.set((i % 2 === 0 ? -1 : 1) * 14, 34 + i * 8, -105 - i * 52);
      this.worldGroup.add(flare);
      this.solarFlares.push(flare);
    }
  }

  private spawnRakshasaScouts(): void {
    for (let i = 0; i < 5; i++) {
      const built = buildRakshasaScout();
      const pos = new THREE.Vector3(Math.sin(i * 1.6) * 22, 26 + (i % 3) * 5, -90 - i * 68);
      built.group.position.copy(pos);
      this.worldGroup.add(built.group);
      this.scouts.push({
        mesh: built.group,
        wingL: built.wingL,
        wingR: built.wingR,
        pos,
        alive: true,
        fireTimer: 1.5 + i * 0.4,
        flapOffset: i * 1.2
      });
    }
  }

  private spawnPushpakBoss(): void {
    const built = buildPushpakBoss();
    this.bossGroup = built.root;
    this.bossBowGroup = built.bowGroup;
    this.bossUmbrellaGroup = built.umbrellaGroup;
    this.bossChariotHull = built.chariotHull;
    this.bossGroup.position.set(0, 30, this.bossZ);
    this.worldGroup.add(this.bossGroup);
  }

  private spawnMokshaShrine(): void {
    this.ramShrineGroup = buildMokshaShrine();
    this.ramShrineGroup.position.set(0, 0, -210);
    this.worldGroup.add(this.ramShrineGroup);
  }

  private spawnEndlessChunk(): void {
    const z = this.endlessNextChunkZ;
    const x = Math.sin(z * 0.04) * 28;
    const y = 20 + Math.abs(Math.cos(z * 0.03)) * 22;
    this.addRing(new THREE.Vector3(x, y, z), false);
    if (Math.abs(Math.round(z)) % 140 < 65) {
      this.spawnThermal(x + 12, z - 32);
    }
    if (Math.abs(Math.round(z)) % 180 < 65) {
      const scoutPos = new THREE.Vector3(x - 10, y + 3, z - 35);
      const built = buildRakshasaScout();
      built.group.position.copy(scoutPos);
      this.worldGroup.add(built.group);
      this.scouts.push({
        mesh: built.group,
        wingL: built.wingL,
        wingR: built.wingR,
        pos: scoutPos,
        alive: true,
        fireTimer: 2.0,
        flapOffset: Math.abs(z) * 0.05
      });
    }
    this.endlessNextChunkZ -= 65;
  }

  private spawnProjectile(origin: THREE.Vector3, target: THREE.Vector3, speed: number, colorHex: number): void {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 2.2, 6),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    mesh.position.copy(origin);
    mesh.lookAt(target);
    mesh.rotateX(Math.PI / 2);
    this.worldGroup.add(mesh);
    const dir = target.clone().sub(origin).normalize();
    this.projectiles.push({
      mesh,
      pos: origin.clone(),
      vel: dir.multiplyScalar(speed),
      deflected: false,
      life: 6.0
    });
  }

  private triggerDialogueByProgress(progress: number): void {
    if (!this.chapter) return;
    for (const d of this.chapter.dialogues) {
      if (!this.shownDialogueIds.has(d.id) && progress >= d.triggerProgress) {
        this.shownDialogueIds.add(d.id);
        this.activeDialogue = { speaker: d.speaker[this.lang], line: d.line[this.lang] };
        this.activeDialogueTimer = d.durationSec;
        if (d.cameraPreset) {
          this.cameraPreset = d.cameraPreset;
        }
        break;
      }
    }
  }

  private findLockTarget(): { pos: THREE.Vector3; type: 'scout' | 'boss'; index?: number } | null {
    const playerPos = this.physics.state.position;
    let bestDist = 52;
    let best: { pos: THREE.Vector3; type: 'scout' | 'boss'; index?: number } | null = null;

    for (let i = 0; i < this.scouts.length; i++) {
      const s = this.scouts[i];
      if (!s.alive) continue;
      const d = playerPos.distanceTo(s.pos);
      if (d < bestDist) {
        bestDist = d;
        best = { pos: s.pos, type: 'scout', index: i };
      }
    }

    if (this.chapter?.hasBoss && this.bossGroup) {
      const d = playerPos.distanceTo(this.bossGroup.position);
      const toBoss = this.bossGroup.position.clone().sub(playerPos).normalize();
      const velDir =
        this.physics.state.velocity.lengthSq() > 0.1
          ? this.physics.state.velocity.clone().normalize()
          : new THREE.Vector3(0, 0, -1);
      const facingBoss = velDir.dot(toBoss) > 0.35;
      if (d < 56 && facingBoss && (best === null || d < bestDist)) {
        best = { pos: this.bossGroup.position, type: 'boss' };
      }
    }
    return best;
  }

  private hasIncomingThreat(): boolean {
    const p = this.physics.state.position;
    return this.projectiles.some((proj) => !proj.deflected && proj.pos.distanceTo(p) < 28);
  }

  private handleSmartActionEvents(events: SmartActionEvent[]): void {
    if (!this.chapter || !this.character) return;
    const playerPos = this.physics.state.position;

    for (const ev of events) {
      if (ev.type === 'tap') {
        if (this.chapter.hasCombat && this.hasIncomingThreat()) {
          this.audio.playWingGust();
          this.playerRig?.triggerAction('combat');
          this.vfx.spawnShockwave(playerPos, new THREE.Vector3(0, 0, -1), 0x7df9ff, 14);
          this.cameraShake = Math.max(this.cameraShake, 0.35);
          for (const proj of this.projectiles) {
            if (!proj.deflected && proj.pos.distanceTo(playerPos) < 32) {
              proj.deflected = true;
              if (this.bossGroup) {
                proj.vel.copy(this.bossGroup.position).sub(proj.pos).normalize().multiplyScalar(55);
              } else {
                proj.vel.negate().multiplyScalar(1.4);
              }
            }
          }
        } else {
          this.audio.playFlap();
        }
      } else if (ev.type === 'hold_release') {
        const target = this.findLockTarget();
        if (this.chapter.hasCombat && target) {
          this.audio.playTalonStrike();
          this.playerRig?.triggerAction('combat');
          const dir = target.pos.clone().sub(playerPos).normalize();
          this.physics.addBoostImpulse(dir, 22, true);
          this.vfx.spawnSparkBurst(target.pos, 0xffaa33, 22, 26);
          this.vfx.spawnShockwave(target.pos, dir, 0xff8822, 11);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
          this.cameraShake = Math.max(this.cameraShake, 0.65);

          if (target.type === 'scout' && target.index !== undefined) {
            const scout = this.scouts[target.index];
            scout.alive = false;
            scout.mesh.visible = false;
            this.scoutsDefeated++;
            this.shardsEarned += 15;
            this.endlessScore += 250;
          } else if (target.type === 'boss') {
            this.damageBoss(Math.round(36 * this.talonDamageBonus));
          }
        } else {
          this.physics.addBoostImpulse(new THREE.Vector3(0, 0.35, -0.9).normalize(), 10, false);
        }
      }
    }
  }

  private damageBoss(amount: number): void {
    this.bossHp = Math.max(0, this.bossHp - amount);
    this.shardsEarned += 10;
    if (this.bossHp <= 0) {
      if (this.bossGroup) {
        this.vfx.spawnSparkBurst(this.bossGroup.position, 0xffdd66, 36, 32);
      }
      this.hitstopTimer = 0.09;
      this.cameraShake = 1.0;
      if (this.bossPhase === 1) {
        if (this.bossBowGroup) this.bossBowGroup.visible = false;
        this.bossPhase = 2;
        this.bossHp = this.bossMaxHp;
        this.checkpointBossPhase = 2;
        this.checkpointPos.copy(this.physics.state.position);
        this.triggerDialogueByProgress(0.38);
      } else if (this.bossPhase === 2) {
        if (this.bossUmbrellaGroup) this.bossUmbrellaGroup.visible = false;
        if (this.bossChariotHull) this.bossChariotHull.scale.set(0.7, 0.7, 0.7);
        this.bossPhase = 3;
        this.bossHp = this.bossMaxHp;
        this.checkpointBossPhase = 3;
        this.checkpointPos.copy(this.physics.state.position);
        this.triggerDialogueByProgress(0.72);
      } else {
        this.finishChapter();
      }
    }
  }

  private finishChapter(): void {
    this.running = false;
    this.audio.updateWind(0, false);
    const newlyCollected = this.scrolls.filter((s) => s.collected).map((s) => s.def.id);
    this.callbacks.onChapterCompleted(this.shardsEarned + 60, newlyCollected);
  }

  private failChapter(reason: 'hp' | 'heat' | 'crash'): void {
    this.running = false;
    this.audio.updateWind(0, false);
    this.callbacks.onChapterFailed(reason, this.endlessScore);
  }

  private checkMountainCollision(pos: THREE.Vector3): boolean {
    if (!this.chapter || this.chapter.biome === 'surya_sky') return false;

    // 1. Displaced canyon mountain wall / slope collision
    const terrainY = getTerrainHeightAt(pos.x, pos.z, this.chapter.biome);
    if (terrainY > 4.2 && pos.y <= terrainY + 1.5) {
      return true;
    }

    // 2. Cliff crag & tree trunk/canopy collision
    for (const ob of this.obstacles) {
      if (pos.y >= ob.minY && pos.y <= ob.maxY) {
        const dx = pos.x - ob.x;
        const dz = pos.z - ob.z;
        if (dx * dx + dz * dz < ob.radius * ob.radius) {
          return true;
        }
      }
    }
    return false;
  }

  public update(dt: number): HudSnapshot {
    const safeDt = Math.min(0.05, dt);
    const nowSec = performance.now() * 0.001;

    // Animate River Flow & Clouds even when idle on menu preview
    if (this.waterNormalTex) {
      this.waterNormalTex.offset.y -= safeDt * 0.45;
    }
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].position.x += Math.sin(nowSec * 0.2 + i) * safeDt * 0.6;
    }

    if (this.running && !this.paused && this.chapter && this.character && this.playerRig) {
      if (this.mokshaOutroTimer > 0) {
        this.mokshaOutroTimer -= safeDt;
        this.playerRig.updateAnimation(safeDt, false, false, 8, 0, 0, 'landing');
        this.vfx.update(safeDt, this.physics.state.position, this.physics.state.velocity, 8, false, false);
        this.updateCamera(safeDt, false);
        this.composer.render();
        if (this.mokshaOutroTimer <= 0) {
          this.finishChapter();
        }
        return this.buildHudSnapshot();
      }

      if (this.cameraShake > 0) {
        this.cameraShake = Math.max(0, this.cameraShake - safeDt * 2.8);
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - safeDt);
        this.vfx.update(
          safeDt,
          this.physics.state.position,
          this.physics.state.velocity,
          this.physics.state.forwardSpeed,
          this.controls.isHoldingDive(),
          this.chapter.biome !== 'surya_sky'
        );
        this.updateCamera(safeDt, this.controls.isHoldingDive());
        this.composer.render();
        return this.buildHudSnapshot();
      }

      const input = this.controls.sampleFlightInput(safeDt);
      const events = this.controls.consumeActionEvents();
      this.handleSmartActionEvents(events);

      const ceiling = this.chapter.index === 2 ? 220 : 140;
      const floor = this.chapter.index === 5 ? 4 : 6;
      this.physics.step(input, safeDt, 95, floor, ceiling);

      const ps = this.physics.state;
      this.playerRig.root.position.copy(ps.position);
      this.physics.getOrientationQuaternion(this.playerRig.root.quaternion);
      this.playerRig.updateAnimation(
        safeDt,
        ps.flapAnimTimer > 0,
        input.isDiving,
        ps.forwardSpeed,
        ps.rollDeg,
        ps.solarCharge,
        this.debugAnimOverride ?? undefined
      );

      // Keep shadow frustum anchored around player for crisp shadows everywhere
      this.sunLight.position.copy(ps.position).addScaledVector(this.sunPosition, 160);
      this.sunLight.target.position.copy(ps.position).add(new THREE.Vector3(0, 0, -25));

      this.audio.updateWind(ps.forwardSpeed, true);

      if (this.spawnProtectionTimer > 0) {
        this.spawnProtectionTimer = Math.max(0, this.spawnProtectionTimer - safeDt);
      } else if (this.checkMountainCollision(ps.position)) {
        this.audio.playHit();
        this.vfx.spawnSparkBurst(ps.position, 0xa87c4f, 18, 18);
        this.cameraShake = 0.9;
        if (this.chapter.noFailState) {
          // Ch 1 & Ch 5: Instant safe restart from last checkpoint with warning banner
          this.requirementWarningText =
            this.lang === 'hi'
              ? 'पहाड़ से टक्कर! फिर से शुरुआत...'
              : 'Crashed into mountain! Restarting...';
          this.requirementWarningTimer = 2.2;
          this.retryFromCheckpoint();
        } else {
          this.failChapter('crash');
        }
      }

      if (this.scrollHintTimer > 0) {
        this.scrollHintTimer = Math.max(0, this.scrollHintTimer - safeDt);
      }
      if (this.requirementWarningTimer > 0) {
        this.requirementWarningTimer = Math.max(0, this.requirementWarningTimer - safeDt);
        if (this.requirementWarningTimer <= 0) {
          this.requirementWarningText = null;
        }
      }

      if (this.activeDialogueTimer > 0) {
        this.activeDialogueTimer -= safeDt;
        if (this.activeDialogueTimer <= 0) {
          this.activeDialogue = null;
          if (!this.chapter.hasBoss && this.chapter.index !== 5) {
            this.cameraPreset = 'chase';
          }
        }
      }

      if (this.sampatiRig) {
        const activePreset = this.debugCameraOverride ?? this.cameraPreset;
        const sampatiTarget =
          activePreset === 'side_story'
            ? new THREE.Vector3(
                ps.position.x + Math.sin(nowSec * 0.8) * 0.9 + 5.2,
                ps.position.y + 1.35,
                ps.position.z - 8.2
              )
            : new THREE.Vector3(Math.sin(nowSec) * 8 + 9, ps.position.y + 4, ps.position.z - 22);
        this.sampatiRig.root.position.lerp(sampatiTarget, safeDt * 3);
        this.sampatiRig.updateAnimation(safeDt, false, false, ps.forwardSpeed, 0, 0);
      }

      // Wind Gates
      for (const ring of this.rings) {
        ring.mesh.rotation.z += safeDt * 0.9;
        if (!ring.passed && ring.pos.distanceTo(ps.position) < 9.2) {
          ring.passed = true;
          ring.mesh.visible = false;
          this.ringsPassed++;
          this.shardsEarned += 10;
          this.endlessScore += 100;
          this.audio.playRingPass();
          this.vfx.spawnShockwave(ring.pos, new THREE.Vector3(0, 0, -1), ring.isCoolMist ? 0x62e8ff : 0xffdf78, 13);
          this.physics.addBoostImpulse(new THREE.Vector3(0, 0.15, -1).normalize(), 11, true);
          this.checkpointPos.copy(ring.pos);

          if (ring.isCoolMist) {
            this.heat = Math.max(0, this.heat - 38);
          }
          if (this.chapter.isEndless) {
            this.spawnEndlessChunk();
          }
        }
      }

      // Helical Thermals
      for (const th of this.thermals) {
        th.mesh.rotation.y += safeDt * 1.4;
        const dx = th.pos.x - ps.position.x;
        const dz = th.pos.z - ps.position.z;
        if (dx * dx + dz * dz < th.radius * th.radius && ps.position.y < th.height) {
          this.physics.applyThermalUpdraft(17, new THREE.Vector3(dx * 1.5, 0, dz * 1.5), safeDt);
        }
      }

      // Katha Scrolls
      for (const sc of this.scrolls) {
        if (!sc.collected) {
          sc.mesh.rotation.y += safeDt * 1.8;
          sc.mesh.scale.setScalar(this.scrollHintTimer > 0 ? 1.85 : 1.0);
          if (sc.def.position && ps.position.distanceTo(sc.mesh.position) < 8.5) {
            sc.collected = true;
            sc.mesh.visible = false;
            this.shardsEarned += 25;
            this.audio.playScrollCollect();
            this.vfx.spawnSparkBurst(sc.mesh.position, 0xfff099, 18, 16);
          }
        }
      }

      // Ch 2 Heat & Solar Flares (balanced climb rate so cool mist rings feel fair)
      if (this.chapter.hasHeatMechanic) {
        const altitudeHeatRate = 2.2 + (ps.position.y / 160) * 2.4;
        this.heat = Math.min(100, this.heat + altitudeHeatRate * safeDt);
        for (const flare of this.solarFlares) {
          flare.scale.setScalar(1 + Math.sin(nowSec * 5 + flare.position.z) * 0.15);
          if (flare.position.distanceTo(ps.position) < 7.0) {
            this.heat = Math.min(100, this.heat + 22 * safeDt);
          }
        }
        if (this.heat >= 100) {
          this.overheatGraceTimer += safeDt;
          if (this.overheatGraceTimer >= 2.5) {
            this.failChapter('heat');
          }
        } else {
          this.overheatGraceTimer = 0;
        }
      }

      // Ch 3 Rakshasa Scouts
      for (const s of this.scouts) {
        if (!s.alive) continue;
        const wingAngle = Math.sin(nowSec * 8 + s.flapOffset) * 0.55;
        s.wingL.rotation.z = -wingAngle;
        s.wingR.rotation.z = wingAngle;
        s.fireTimer -= safeDt;
        const dist = s.pos.distanceTo(ps.position);
        if (dist < 78 && s.fireTimer <= 0) {
          s.fireTimer = 2.6;
          this.spawnProjectile(s.pos, ps.position, 32, 0xff3d3d);
        }
      }

      // Ch 4 Pushpak Boss AI
      if (this.chapter.hasBoss && this.bossGroup) {
        this.cameraPreset = 'boss_lockon';
        this.bossOrbitAngle += safeDt * (0.7 + this.bossPhase * 0.25);
        this.bossZ -= safeDt * 12;
        const targetBossPos = new THREE.Vector3(
          Math.sin(this.bossOrbitAngle) * 24,
          28 + Math.cos(this.bossOrbitAngle * 1.3) * 8,
          Math.min(this.bossZ, ps.position.z - 42)
        );
        this.bossGroup.position.lerp(targetBossPos, safeDt * 3);
        this.bossGroup.rotation.z = Math.sin(this.bossOrbitAngle) * 0.14;

        this.bossFireTimer -= safeDt;
        if (this.bossFireTimer <= 0) {
          this.bossFireTimer = Math.max(0.85, 1.85 - this.bossPhase * 0.32);
          const leadTarget = ps.position.clone().addScaledVector(ps.velocity, 0.38);
          this.spawnProjectile(this.bossGroup.position, leadTarget, 48 + this.bossPhase * 5, 0xff5522);
          if (this.bossPhase >= 2) {
            const spreadTarget = leadTarget.clone().add(new THREE.Vector3(this.bossPhase === 2 ? 6 : -6, 1.5, 0));
            this.spawnProjectile(this.bossGroup.position, spreadTarget, 46 + this.bossPhase * 5, 0xff7722);
          }
        }
      }

      // Projectiles Update
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= safeDt;
        pr.pos.addScaledVector(pr.vel, safeDt);
        pr.mesh.position.copy(pr.pos);

        if (!pr.deflected && pr.pos.distanceTo(ps.position) < 2.6) {
          this.hp = Math.max(0, this.hp - 18);
          this.audio.playHit();
          this.vfx.spawnSparkBurst(ps.position, 0xff4522, 14, 16);
          this.cameraShake = Math.max(this.cameraShake, 0.7);
          pr.life = 0;
          if (this.hp <= 0 && !this.chapter.noFailState) {
            this.failChapter('hp');
          }
        } else if (pr.deflected && this.bossGroup && pr.pos.distanceTo(this.bossGroup.position) < 6.5) {
          this.damageBoss(22);
          this.audio.playTalonStrike();
          this.vfx.spawnSparkBurst(this.bossGroup.position, 0xffaa33, 20, 24);
          this.cameraShake = Math.max(this.cameraShake, 0.55);
          pr.life = 0;
        }

        if (pr.life <= 0) {
          this.worldGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }

      const progress = this.computeChapterProgress();
      this.triggerDialogueByProgress(progress);

      // Finish Line Beacon Trigger (Chapters 1, 2, 3, 5)
      if (this.chapter.finishLine && this.finishPos) {
        const distToFinish = ps.position.distanceTo(this.finishPos);
        if (distToFinish < 18) {
          const minRings = this.chapter.finishLine.minRingsRequired;
          const minScouts = this.chapter.finishLine.minScoutsRequired ?? 0;
          if (this.ringsPassed >= minRings && this.scoutsDefeated >= minScouts) {
            if (this.chapter.index === 5) {
              // Play Shri Ram's Moksha blessing & golden burst before showing Victory modal
              this.playerRig.triggerAction('landing');
              this.triggerDialogueByProgress(0.96);
              this.vfx.spawnSparkBurst(this.finishPos, 0xffe484, 36, 14);
              this.mokshaOutroTimer = 3.8;
            } else {
              this.finishChapter();
            }
          } else if (this.requirementWarningTimer <= 0) {
            this.requirementWarningText =
              minScouts > 0
                ? this.lang === 'hi'
                  ? `पहले ${minRings} वायु-चक्र और ${minScouts} राक्षस पार करें!`
                  : `Pass ${minRings} Wind Rings & defeat ${minScouts} Scouts first!`
                : this.lang === 'hi'
                  ? `पहले कम से कम ${minRings} वायु-चक्र पार करें!`
                  : `Cross at least ${minRings} Wind Rings first!`;
            this.requirementWarningTimer = 2.6;
          }
        }
      }

      this.vfx.update(
        safeDt,
        ps.position,
        ps.velocity,
        ps.forwardSpeed,
        input.isDiving,
        this.chapter.biome !== 'surya_sky'
      );

      this.updateCamera(safeDt, input.isDiving);
    } else if (this.playerRig) {
      // Keep idle/preview animations & showcase camera smoothly active when paused
      const ps = this.physics.state;
      const previewAnim: JatayuAnimState = this.debugAnimOverride ?? 'idle';
      this.playerRig.updateAnimation(
        safeDt,
        previewAnim === 'flap',
        previewAnim === 'dive',
        previewAnim === 'flying' || previewAnim === 'glide' ? 24 : 0,
        0,
        previewAnim === 'dive' ? 0.85 : 0,
        previewAnim
      );
      if (this.sampatiRig) {
        const activePreset = this.debugCameraOverride ?? this.cameraPreset;
        if (activePreset === 'side_story') {
          this.sampatiRig.root.position.set(
            ps.position.x + Math.sin(nowSec * 0.8) * 0.7 + 4.8,
            ps.position.y + 1.2,
            ps.position.z - 7.8
          );
        }
        this.sampatiRig.updateAnimation(safeDt, false, false, 18, 0, 0);
      }
      this.sunLight.position.copy(ps.position).addScaledVector(this.sunPosition, 160);
      this.sunLight.target.position.copy(ps.position).add(new THREE.Vector3(0, 0, -10));
      this.updateCamera(safeDt, previewAnim === 'dive');
    }

    this.composer.render();
    return this.buildHudSnapshot();
  }

  private buildHudSnapshot(): HudSnapshot {

    // Compute Distance HUD + Off-Screen Waypoint Projection
    let distanceRemainingMeters = 0;
    let distanceProgress = 0;
    let waypointOffscreen = false;
    let waypointX = 0.5;
    let waypointY = 0.1;
    let waypointAngleDeg = 0;

    if (this.finishPos && this.chapter?.finishLine && this.totalStartDistance > 0) {
      const remaining = this.physics.state.position.distanceTo(this.finishPos);
      distanceRemainingMeters = Math.ceil(remaining);
      distanceProgress = THREE.MathUtils.clamp(1 - remaining / this.totalStartDistance, 0, 1);

      const projected = this.finishPos.clone().project(this.camera);
      const isBehind = projected.z > 1;
      let nx = projected.x;
      let ny = projected.y;
      if (isBehind) {
        nx = -nx;
        ny = -ny;
      }

      const onScreen = !isBehind && Math.abs(nx) <= 0.88 && Math.abs(ny) <= 0.86;
      waypointOffscreen = !onScreen;
      if (waypointOffscreen) {
        const len = Math.hypot(nx, ny) || 1;
        const dx = nx / len;
        const dy = ny / len;
        waypointX = THREE.MathUtils.clamp(0.5 + dx * 0.44, 0.08, 0.92);
        // Keep away from top 16% HUD bars
        waypointY = THREE.MathUtils.clamp(0.5 - dy * 0.38, 0.18, 0.86);
        waypointAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
      }
    }

    const scrollCollectedCount = this.scrolls.filter((s) => s.collected).length;
    return {
      speed: Math.round(this.physics.state.forwardSpeed),
      hp: this.hp,
      maxHp: this.maxHp,
      heat: Math.round(this.heat),
      flapCharges: this.physics.state.flapCharges,
      maxFlapCharges: this.character?.tuning.maxFlapCharges ?? 4,
      ringsPassed: this.ringsPassed,
      ringsTarget: this.chapter?.ringCount ?? 0,
      scrollsCollected: scrollCollectedCount,
      scrollsTotal: this.scrolls.length,
      bossPhase: this.bossPhase,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      bossPhaseLabel:
        this.bossPhase === 1
          ? 'Phase 1: Shatter Bow'
          : this.bossPhase === 2
            ? 'Phase 2: Break Chariot & Umbrella'
            : 'Phase 3: Final Dharma Stand',
      lockTargetActive: Boolean(this.chapter?.hasCombat && this.findLockTarget()),
      incomingThreatActive: Boolean(this.chapter?.hasCombat && this.hasIncomingThreat()),
      solarCharge: this.physics.state.solarCharge,
      inBoundaryWind: this.physics.state.inBoundaryWind,
      scrollHintTimer: Math.ceil(this.scrollHintTimer),
      activeDialogue: this.activeDialogue,
      endlessScore: this.endlessScore,
      shardsEarned: this.shardsEarned,
      hasFinishLine: Boolean(this.chapter?.finishLine),
      finishLabel: this.chapter?.finishLine ? this.chapter.finishLine.label[this.lang] : '',
      distanceRemainingMeters,
      distanceProgress,
      requirementWarning: this.requirementWarningText,
      waypointOffscreen,
      waypointX,
      waypointY,
      waypointAngleDeg
    };
  }

  private computeChapterProgress(): number {
    if (!this.chapter) return 0;
    if (this.chapter.hasBoss) {
      return (this.bossPhase - 1) / 3 + (1 - this.bossHp / this.bossMaxHp) / 3;
    }
    if (this.chapter.ringCount > 0 && !this.chapter.isEndless) {
      return Math.min(1, this.ringsPassed / this.chapter.ringCount);
    }
    return 0;
  }

  private populateScrolls(chapter: ChapterConfig, collectedIds: string[]): void {
    for (const def of chapter.scrolls) {
      const already = collectedIds.includes(def.id);
      const group = buildKathaScrollMesh();
      group.position.set(def.position[0], def.position[1], def.position[2]);
      group.visible = !already;
      this.worldGroup.add(group);
      this.scrolls.push({ def, mesh: group, collected: already });
    }
  }

  private updateCamera(dt: number, isDiving: boolean): void {
    const ps = this.physics.state;
    const basePreset = this.debugCameraOverride ?? this.cameraPreset;
    const preset: CameraPreset = isDiving && basePreset === 'chase' ? 'dive_wing' : basePreset;

    const quat = new THREE.Quaternion();
    this.physics.getOrientationQuaternion(quat);

    // Calibrate chase framing so Jatayu occupies ~20–30% viewport height across scales
    const charScale = this.character?.visuals.scale ?? 1.0;
    const camScale = 0.75 + 0.25 * charScale;

    let localOffset = new THREE.Vector3(0, 1.38 * camScale, 5.05 * camScale);
    let lookOffset = new THREE.Vector3(0, 0.55, -14);
    let targetFov = 58 + Math.max(0, ps.forwardSpeed - 18) * 0.55;

    if (preset === 'dive_wing') {
      localOffset = new THREE.Vector3(1.05 * camScale, 0.95 * camScale, 4.55 * camScale);
      lookOffset = new THREE.Vector3(0, 0.25, -16);
      targetFov = 80;
    } else if (preset === 'side_story') {
      localOffset = new THREE.Vector3(-4.6, 1.45, 4.65);
      targetFov = 56;
    } else if (preset === 'boss_lockon' && this.bossGroup) {
      localOffset = new THREE.Vector3(0, 2.2 * camScale, 7.6 * camScale);
      targetFov = 66;
    } else if (preset === 'moksha') {
      localOffset = new THREE.Vector3(0, 1.95 * camScale, 7.0 * camScale);
      targetFov = 56;
    } else if (preset === 'closeup') {
      localOffset = new THREE.Vector3(1.85 * charScale, 0.75 * charScale, -2.55 * charScale);
      lookOffset = new THREE.Vector3(0, 0.25 * charScale, -0.45 * charScale);
      targetFov = 42;
    }

    const worldOffset = localOffset.applyQuaternion(quat);
    const desiredPos = ps.position.clone().add(worldOffset);
    this.camPosCurrent.lerp(desiredPos, Math.min(1, dt * 6.8));
    this.camera.position.copy(this.camPosCurrent);
    if (this.cameraShake > 0.01) {
      const s = this.cameraShake * 0.55;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    let lookTarget = ps.position.clone().add(lookOffset.applyQuaternion(quat));
    if (preset === 'boss_lockon' && this.bossGroup) {
      lookTarget = ps.position.clone().lerp(this.bossGroup.position, 0.45);
    } else if (preset === 'side_story' && this.sampatiRig) {
      lookTarget = ps.position.clone().lerp(this.sampatiRig.root.position, 0.52);
      lookTarget.y += 0.4;
    }
    this.cameraLookAt.lerp(lookTarget, Math.min(1, dt * 8.0));
    this.camera.lookAt(this.cameraLookAt);

    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, Math.min(86, targetFov), Math.min(1, dt * 5));
    this.camera.updateProjectionMatrix();
  }
}
