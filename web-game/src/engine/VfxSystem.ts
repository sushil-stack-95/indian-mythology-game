import * as THREE from 'three';

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface WindStreak {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  vel: THREE.Vector3;
}

/**
 * High-impact 3D VFX system for flight & combat "game juice":
 * - Spark/splinter bursts on Talon Strike & Boss phase breaks
 * - Expanding Wing Gust & Ring Pass shockwaves
 * - High-speed rushing wind streaks during Sun Dive & high velocity
 * - Water skim spray droplets when flying close above the river
 */
export class VfxSystem {
  private parent: THREE.Object3D;
  private particles: BurstParticle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private streaks: WindStreak[] = [];
  private streakSpawnTimer = 0;
  private waterSprayTimer = 0;

  private sharedBoxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.75);
  private sharedDropGeo = new THREE.SphereGeometry(0.22, 6, 5);
  private sharedRingGeo = new THREE.TorusGeometry(1.0, 0.12, 6, 24);
  private sharedStreakGeo = new THREE.BoxGeometry(0.06, 0.06, 4.2);

  constructor(parent: THREE.Object3D) {
    this.parent = parent;
  }

  public clear(): void {
    for (const p of this.particles) this.parent.remove(p.mesh);
    for (const s of this.shockwaves) this.parent.remove(s.mesh);
    for (const w of this.streaks) this.parent.remove(w.mesh);
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.streaks.length = 0;
  }

  public spawnSparkBurst(origin: THREE.Vector3, colorHex: number, count = 16, speed = 22): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this.sharedBoxGeo, mat);
      mesh.position.copy(origin);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.sin(phi) * spd + 4,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      mesh.lookAt(origin.clone().add(vel));
      this.parent.add(mesh);

      this.particles.push({
        mesh,
        vel,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 18,
        baseScale: 0.7 + Math.random() * 0.9
      });
    }
  }

  public spawnWaterSpray(origin: THREE.Vector3, count = 5): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 0.75
      });
      const mesh = new THREE.Mesh(this.sharedDropGeo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 3.5,
        0.4,
        origin.z + (Math.random() - 0.5) * 2.5
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        4 + Math.random() * 5,
        (Math.random() - 0.5) * 6
      );
      this.parent.add(mesh);
      this.particles.push({
        mesh,
        vel,
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65,
        gravity: 16,
        baseScale: 0.8 + Math.random() * 0.7
      });
    }
  }

  public spawnShockwave(origin: THREE.Vector3, forwardDir: THREE.Vector3, colorHex: number, maxScale = 12): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(this.sharedRingGeo, mat);
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(forwardDir));
    mesh.scale.setScalar(0.8);
    this.parent.add(mesh);

    this.shockwaves.push({
      mesh,
      life: 0.42,
      maxLife: 0.42,
      maxScale
    });
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    speed: number,
    isDiving: boolean,
    hasWaterBelow: boolean
  ): void {
    // 1. Update Spark / Debris / Spray Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.parent.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = THREE.MathUtils.clamp(p.life / p.maxLife, 0, 1);
      p.mesh.scale.setScalar(p.baseScale * t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }

    // 2. Update Expanding Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.parent.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      const scale = THREE.MathUtils.lerp(1.0, s.maxScale, progress);
      s.mesh.scale.setScalar(scale);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.85;
    }

    // 3. High-Speed Wind Streaks (during fast flight or Sun Dive)
    if (speed > 26 || isDiving) {
      this.streakSpawnTimer -= dt;
      const interval = isDiving ? 0.035 : 0.075;
      if (this.streakSpawnTimer <= 0 && this.streaks.length < 28) {
        this.streakSpawnTimer = interval;
        const dir = playerVel.lengthSq() > 0.1 ? playerVel.clone().normalize() : new THREE.Vector3(0, 0, -1);
        const spawnCenter = playerPos.clone().addScaledVector(dir, 26);
        const mat = new THREE.MeshBasicMaterial({
          color: isDiving ? 0xffd27a : 0xeef8ff,
          transparent: true,
          opacity: isDiving ? 0.65 : 0.42
        });
        const mesh = new THREE.Mesh(this.sharedStreakGeo, mat);
        mesh.position.set(
          spawnCenter.x + (Math.random() - 0.5) * 18,
          spawnCenter.y + (Math.random() - 0.5) * 10,
          spawnCenter.z + (Math.random() - 0.5) * 12
        );
        mesh.lookAt(mesh.position.clone().add(dir));
        this.parent.add(mesh);
        this.streaks.push({
          mesh,
          life: 0.45,
          maxLife: 0.45,
          vel: dir.clone().multiplyScalar(-speed * 0.9)
        });
      }
    }

    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const w = this.streaks[i];
      w.life -= dt;
      if (w.life <= 0) {
        this.parent.remove(w.mesh);
        (w.mesh.material as THREE.Material).dispose();
        this.streaks.splice(i, 1);
        continue;
      }
      w.mesh.position.addScaledVector(w.vel, dt);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = (w.life / w.maxLife) * 0.55;
    }

    // 4. Water Skim Spray when flying close over river
    if (hasWaterBelow && playerPos.y < 10.5 && Math.abs(playerPos.x) < 35) {
      this.waterSprayTimer -= dt;
      if (this.waterSprayTimer <= 0) {
        this.waterSprayTimer = 0.06;
        this.spawnWaterSpray(playerPos, 3);
      }
    }
  }
}
