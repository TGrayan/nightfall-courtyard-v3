import * as THREE from 'three';
import { SkinId, ZombieKind } from '../game/types';
import {
  applyPlayerSkin,
  buildPlayerRig,
  buildZombieRig,
  disposeObject3DTree,
  PlayerRig,
  ZombieRig,
} from './models';

/**
 * Pooled wet-ground expanding puddle ripple rings for rain/storm & title diorama.
 */
export class PuddleRipplePool {
  private group = new THREE.Group();
  private slots: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    duration: number;
    maxScale: number;
  }> = [];
  private cursor = 0;
  private geo: THREE.RingGeometry;

  constructor(scene: THREE.Scene, count = 24) {
    this.geo = new THREE.RingGeometry(0.16, 0.24, 18);
    this.geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.slots.push({
        mesh,
        mat,
        active: false,
        age: 0,
        duration: 0.55,
        maxScale: 2.2,
      });
    }
    scene.add(this.group);
  }

  public spawn(x: number, z: number, colorHex = 0xbae6fd): void {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.slots.length;
    slot.active = true;
    slot.age = 0;
    slot.duration = 0.42 + Math.random() * 0.28;
    slot.maxScale = 1.6 + Math.random() * 1.4;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.46;
    slot.mesh.position.set(x, 0.022, z);
    slot.mesh.scale.setScalar(0.25);
    slot.mesh.visible = true;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const t = s.age / s.duration;
      const sc = 0.25 + (s.maxScale - 0.25) * (1 - (1 - t) * (1 - t));
      s.mesh.scale.setScalar(sc);
      s.mat.opacity = 0.44 * (1 - t);
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.geo.dispose();
    for (const s of this.slots) s.mat.dispose();
  }
}

/**
 * Pooled translucent cyan/amber ghost silhouette afterimages spawned during Tactical Dash.
 */
export class DashAfterimagePool {
  private group = new THREE.Group();
  private slots: Array<{
    root: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    duration: number;
  }> = [];
  private cursor = 0;
  private torsoGeo = new THREE.BoxGeometry(0.5, 0.72, 0.34);
  private headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  private legsGeo = new THREE.BoxGeometry(0.42, 0.56, 0.28);

  constructor(scene: THREE.Scene, count = 10) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const root = new THREE.Group();
      const legs = new THREE.Mesh(this.legsGeo, mat);
      legs.position.y = 0.28;
      const torso = new THREE.Mesh(this.torsoGeo, mat);
      torso.position.y = 0.92;
      const head = new THREE.Mesh(this.headGeo, mat);
      head.position.y = 1.48;
      root.add(legs, torso, head);
      root.visible = false;
      this.group.add(root);
      this.slots.push({
        root,
        mat,
        active: false,
        age: 0,
        duration: 0.28,
      });
    }
    scene.add(this.group);
  }

  public spawn(x: number, z: number, rotY: number, colorHex = 0x38bdf8): void {
    const s = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.slots.length;
    s.active = true;
    s.age = 0;
    s.duration = 0.28;
    s.mat.color.setHex(colorHex);
    s.mat.opacity = 0.52;
    s.root.position.set(x, 0, z);
    s.root.rotation.y = rotY;
    s.root.scale.setScalar(1);
    s.root.visible = true;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      const t = s.age / s.duration;
      s.mat.opacity = 0.52 * (1 - t);
      const sc = 1 - t * 0.14;
      s.root.scale.set(sc, 1 + t * 0.06, sc);
    }
  }

  public clear(): void {
    for (const s of this.slots) {
      s.active = false;
      s.root.visible = false;
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.torsoGeo.dispose();
    this.headGeo.dispose();
    this.legsGeo.dispose();
    for (const s of this.slots) s.mat.dispose();
  }
}

/**
 * Pooled magnetic glowing Scrap Shards dropped by defeated enemies that vacuum toward the player.
 */
export class ScrapShardPool {
  private group = new THREE.Group();
  private geo = new THREE.OctahedronGeometry(0.16, 0);
  private mat: THREE.MeshStandardMaterial;
  private slots: Array<{
    mesh: THREE.Mesh;
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    value: number;
    age: number;
    life: number;
    magnetized: boolean;
  }> = [];
  private cursor = 0;
  private streak = 0;
  private streakResetTimer = 0;

  constructor(scene: THREE.Scene, count = 48) {
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.8,
    });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.geo, this.mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.slots.push({
        mesh,
        active: false,
        x: 0,
        y: 0.25,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        value: 1,
        age: 0,
        life: 16,
        magnetized: false,
      });
    }
    scene.add(this.group);
  }

  public spawnBurst(x: number, z: number, totalValue: number): void {
    const count = Math.min(4, Math.max(1, Math.ceil(totalValue / 2)));
    const perShard = Math.max(1, Math.round(totalValue / count));
    for (let i = 0; i < count; i++) {
      const s = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % this.slots.length;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.2;
      s.active = true;
      s.x = x;
      s.y = 0.55;
      s.z = z;
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.6 + Math.random() * 1.6;
      s.vz = Math.sin(ang) * spd;
      s.value = i === 0 ? Math.max(1, totalValue - perShard * (count - 1)) : perShard;
      s.age = 0;
      s.life = 16;
      s.magnetized = false;
      s.mesh.position.set(s.x, s.y, s.z);
      s.mesh.visible = true;
    }
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    magnetRadius: number,
    onCollect: (value: number, streak: number) => void,
  ): void {
    if (this.streakResetTimer > 0) {
      this.streakResetTimer -= dt;
      if (this.streakResetTimer <= 0) this.streak = 0;
    }

    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }

      const dx = playerX - s.x;
      const dz = playerZ - s.z;
      const dist = Math.hypot(dx, dz) || 0.001;

      if (s.age > 0.2 && dist <= magnetRadius) {
        s.magnetized = true;
      }

      if (s.magnetized) {
        const pullSpeed = 13.5 + Math.min(10, s.age * 3);
        s.x += (dx / dist) * pullSpeed * dt;
        s.z += (dz / dist) * pullSpeed * dt;
        s.y += (0.72 - s.y) * Math.min(1, dt * 10);
      } else {
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        s.vx *= Math.exp(-4.5 * dt);
        s.vz *= Math.exp(-4.5 * dt);
        s.vy -= 12 * dt;
        s.y += s.vy * dt;
        if (s.y < 0.24) {
          s.y = 0.24;
          s.vy = Math.abs(s.vy) > 0.9 ? -s.vy * 0.36 : 0;
        }
      }

      if (dist <= 0.85) {
        s.active = false;
        s.mesh.visible = false;
        this.streak += 1;
        this.streakResetTimer = 1.2;
        onCollect(s.value, this.streak);
        continue;
      }

      s.mesh.position.set(s.x, s.y + Math.sin(s.age * 6 + i) * 0.05, s.z);
      s.mesh.rotation.y += dt * 4.2;
      s.mesh.rotation.x += dt * 2.6;
    }
  }

  public clear(): void {
    for (const s of this.slots) {
      s.active = false;
      s.mesh.visible = false;
    }
    this.streak = 0;
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.geo.dispose();
    this.mat.dispose();
  }
}

/**
 * Interactive Shootable Arena EMP Shock Pylons (recharging crowd-control environment hazards).
 */
export interface ArenaShockPylon {
  x: number;
  z: number;
  root: THREE.Group;
  coilMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  charged: boolean;
  cooldown: number;
  maxCooldown: number;
}

export class ArenaShockPylonManager {
  public pylons: ArenaShockPylon[] = [];
  private group = new THREE.Group();

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public rebuild(coords: Array<[number, number]>): void {
    this.clear();
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.78,
    });
    const postGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.55, 8);
    const orbGeo = new THREE.OctahedronGeometry(0.28, 1);
    const ringGeo = new THREE.RingGeometry(0.65, 0.82, 22);
    ringGeo.rotateX(-Math.PI / 2);

    for (const [x, z] of coords) {
      const root = new THREE.Group();
      root.position.set(x, 0, z);

      const post = new THREE.Mesh(postGeo, baseMat);
      post.position.y = 0.78;
      post.castShadow = true;
      root.add(post);

      const coilMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.1,
        roughness: 0.2,
        metalness: 0.5,
      });
      const orb = new THREE.Mesh(orbGeo, coilMat);
      orb.position.y = 1.85;
      orb.name = 'orb';
      root.add(orb);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.03;
      root.add(ring);

      this.group.add(root);
      this.pylons.push({
        x,
        z,
        root,
        coilMat,
        ringMat,
        charged: true,
        cooldown: 0,
        maxCooldown: 16,
      });
    }
  }

  public update(dt: number, elapsedSec: number): void {
    for (let i = 0; i < this.pylons.length; i++) {
      const p = this.pylons[i];
      if (!p.charged) {
        p.cooldown -= dt;
        if (p.cooldown <= 0) {
          p.charged = true;
          p.cooldown = 0;
        }
      }
      const orb = p.root.getObjectByName('orb');
      if (orb) {
        orb.rotation.y += dt * (p.charged ? 3.2 : 0.6);
        orb.position.y = 1.85 + Math.sin(elapsedSec * 4 + i) * 0.08;
      }
      if (p.charged) {
        p.coilMat.emissive.setHex(0x38bdf8);
        p.coilMat.emissiveIntensity = 1.8 + Math.sin(elapsedSec * 7 + i) * 0.45;
        p.ringMat.color.setHex(0x38bdf8);
        p.ringMat.opacity = 0.42 + Math.sin(elapsedSec * 5 + i) * 0.14;
      } else {
        p.coilMat.emissive.setHex(0x334155);
        p.coilMat.emissiveIntensity = 0.35;
        p.ringMat.color.setHex(0x475569);
        p.ringMat.opacity = 0.2;
      }
    }
  }

  public trigger(pylon: ArenaShockPylon): void {
    pylon.charged = false;
    pylon.cooldown = pylon.maxCooldown;
  }

  public clear(): void {
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      disposeObject3DTree(child);
    }
    this.pylons = [];
  }

  public dispose(scene: THREE.Scene): void {
    this.clear();
    scene.remove(this.group);
  }
}

/**
 * Spinning 3D plasma Orbital Sawblade Drone mesh for the Legendary `orbital_sawblade` perk.
 */
export class OrbitalSawbladeVisual {
  public root = new THREE.Group();
  private bladeMesh: THREE.Group;
  private angle = 0;
  public worldX = 0;
  public worldZ = 0;
  public readonly orbitRadius = 2.45;
  public hitCooldowns = new Map<number, number>();

  constructor(scene: THREE.Scene) {
    this.bladeMesh = new THREE.Group();
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.85,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12),
      coreMat,
    );
    this.bladeMesh.add(disc);
    const toothGeo = new THREE.BoxGeometry(0.26, 0.06, 0.14);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, coreMat);
      tooth.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
      tooth.rotation.y = -a + 0.4;
      this.bladeMesh.add(tooth);
    }
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 20), ringMat);
    halo.rotation.x = -Math.PI / 2;
    this.bladeMesh.add(halo);

    this.root.add(this.bladeMesh);
    this.root.visible = false;
    scene.add(this.root);
  }

  public update(dt: number, active: boolean, playerX: number, playerZ: number): void {
    this.root.visible = active;
    if (!active) return;
    this.angle += dt * 3.4;
    this.worldX = playerX + Math.cos(this.angle) * this.orbitRadius;
    this.worldZ = playerZ + Math.sin(this.angle) * this.orbitRadius;
    this.root.position.set(this.worldX, 0.88, this.worldZ);
    this.bladeMesh.rotation.y -= dt * 18;

    for (const [id, cd] of this.hitCooldowns) {
      const next = cd - dt;
      if (next <= 0) this.hitCooldowns.delete(id);
      else this.hitCooldowns.set(id, next);
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.root);
    disposeObject3DTree(this.root);
  }
}

interface DioramaSurvivor {
  rig: PlayerRig;
  x: number;
  z: number;
  homeAngle: number;
  orbitRadius: number;
  aimAngle: number;
  fireCooldown: number;
  flashTimer: number;
  walkPhase: number;
}

interface DioramaZombie {
  rig: ZombieRig;
  kind: ZombieKind;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlashTimer: number;
  walkPhase: number;
}

/**
 * Live 3D Title Diorama: AI survivors actively battle zombies in the rain-slicked Courtyard
 * with real muzzle flashes, neon tracers, hit-flashes, and sparks while the title camera orbits.
 */
export class TitleDioramaController {
  private group = new THREE.Group();
  private survivors: DioramaSurvivor[] = [];
  private zombies: DioramaZombie[] = [];
  private initialized = false;
  private active = false;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    this.group.visible = false;
    scene.add(this.group);
  }

  private ensureBuilt(shadowTex: THREE.CanvasTexture): void {
    if (this.initialized) return;
    this.initialized = true;

    const survivorSpecs: Array<{
      skin: SkinId;
      weapon: 'rifle' | 'shotgun' | 'gauss_carbine';
      angle: number;
      radius: number;
    }> = [
      { skin: 'nightwatch', weapon: 'rifle', angle: 0.4, radius: 2.3 },
      { skin: 'cyber_ronin', weapon: 'gauss_carbine', angle: 2.5, radius: 2.6 },
      { skin: 'crimson_recon', weapon: 'shotgun', angle: 4.6, radius: 2.4 },
    ];

    for (const spec of survivorSpecs) {
      const rig = buildPlayerRig(shadowTex, false);
      applyPlayerSkin(rig, spec.skin);
      for (const [wid, model] of Object.entries(rig.weaponModels)) {
        model.visible = wid === spec.weapon;
      }
      rig.flashlightSpot.intensity = 0;
      rig.flashlightCone.visible = false;
      const sx = Math.cos(spec.angle) * spec.radius;
      const sz = Math.sin(spec.angle) * spec.radius;
      rig.root.position.set(sx, 0, sz);
      this.group.add(rig.root);
      this.survivors.push({
        rig,
        x: sx,
        z: sz,
        homeAngle: spec.angle,
        orbitRadius: spec.radius,
        aimAngle: spec.angle,
        fireCooldown: 0.2 + Math.random() * 0.4,
        flashTimer: 0,
        walkPhase: Math.random() * 6,
      });
    }

    const zombieRoster: ZombieKind[] = [
      'walker',
      'runner',
      'walker',
      'brute',
      'spitter',
      'bomber',
      'runner',
      'breacher',
    ];
    for (let i = 0; i < zombieRoster.length; i++) {
      const kind = zombieRoster[i];
      const rig = buildZombieRig(kind, shadowTex);
      const a = (i / zombieRoster.length) * Math.PI * 2 + 0.3;
      const r = 8.5 + (i % 3) * 2.4;
      const zx = Math.cos(a) * r;
      const zz = Math.sin(a) * r;
      rig.root.position.set(zx, 0, zz);
      rig.hpBarGroup.visible = false;
      this.group.add(rig.root);
      const maxHp = kind === 'brute' || kind === 'breacher' ? 140 : 60;
      this.zombies.push({
        rig,
        kind,
        x: zx,
        z: zz,
        hp: maxHp,
        maxHp,
        speed: kind === 'runner' ? 3.2 : kind === 'brute' ? 1.5 : 2.1,
        hitFlashTimer: 0,
        walkPhase: Math.random() * 6,
      });
    }
  }

  public setActive(active: boolean, shadowTex: THREE.CanvasTexture): void {
    this.active = active;
    if (active) {
      this.ensureBuilt(shadowTex);
    }
    this.group.visible = active;
  }

  public update(
    dt: number,
    callbacks: {
      spawnTracer: (
        x: number,
        y: number,
        z: number,
        angle: number,
        dist: number,
        color: number,
      ) => void;
      spawnSparks: (
        x: number,
        y: number,
        z: number,
        count: number,
        color: number,
        speed: number,
      ) => void;
      spawnFlashRing: (
        x: number,
        z: number,
        radius: number,
        color: number,
        duration: number,
      ) => void;
    },
  ): void {
    if (!this.active || !this.initialized) return;
    this.elapsed += dt;

    // Move zombies inward toward survivors, respawning at perimeter when defeated
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      const target = this.survivors[i % this.survivors.length];
      const dx = target.x - z.x;
      const dz = target.z - z.z;
      const dist = Math.hypot(dx, dz) || 0.001;

      if (dist > 3.2) {
        z.x += (dx / dist) * z.speed * dt;
        z.z += (dz / dist) * z.speed * dt;
      }

      z.walkPhase += dt * (z.kind === 'runner' ? 10 : 6.5);
      z.rig.root.position.set(z.x, 0, z.z);
      z.rig.root.rotation.y = Math.atan2(-dx, -dz);
      z.rig.bodyGroup.position.y = Math.abs(Math.sin(z.walkPhase)) * 0.08;
      z.rig.leftArm.rotation.x = -0.9 + Math.sin(z.walkPhase) * 0.25;
      z.rig.rightArm.rotation.x = -0.9 - Math.sin(z.walkPhase) * 0.25;

      if (z.hitFlashTimer > 0) {
        z.hitFlashTimer = Math.max(0, z.hitFlashTimer - dt);
        const intense = z.hitFlashTimer > 0 ? 1.6 : 0;
        for (const mat of z.rig.hitFlashMaterials) {
          mat.emissive.setHex(z.hitFlashTimer > 0 ? 0xffffff : 0x000000);
          mat.emissiveIntensity = intense;
        }
      }
    }

    // Survivors strafe smoothly in formation, acquire nearest zombie, and fire glowing bursts
    for (let i = 0; i < this.survivors.length; i++) {
      const s = this.survivors[i];
      const orbitA = s.homeAngle + Math.sin(this.elapsed * 0.45 + i * 2) * 0.45;
      const targetX = Math.cos(orbitA) * s.orbitRadius;
      const targetZ = Math.sin(orbitA) * s.orbitRadius;
      s.x += (targetX - s.x) * Math.min(1, dt * 3.5);
      s.z += (targetZ - s.z) * Math.min(1, dt * 3.5);

      let nearest: DioramaZombie | null = null;
      let nearestDist = Infinity;
      for (const z of this.zombies) {
        const d = Math.hypot(z.x - s.x, z.z - s.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z;
        }
      }

      if (nearest) {
        const dx = nearest.x - s.x;
        const dz = nearest.z - s.z;
        const desiredAngle = Math.atan2(-dx, -dz);
        let diff = desiredAngle - s.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.aimAngle += diff * Math.min(1, dt * 10);
      }

      s.walkPhase += dt * 7;
      s.rig.root.position.set(s.x, 0, s.z);
      s.rig.root.rotation.y = s.aimAngle;
      s.rig.leftLeg.rotation.x = Math.sin(s.walkPhase) * 0.45;
      s.rig.rightLeg.rotation.x = -Math.sin(s.walkPhase) * 0.45;

      if (s.flashTimer > 0) {
        s.flashTimer = Math.max(0, s.flashTimer - dt);
        s.rig.muzzleFlash.visible = s.flashTimer > 0;
      } else {
        s.rig.muzzleFlash.visible = false;
      }

      s.fireCooldown -= dt;
      if (s.fireCooldown <= 0 && nearest && nearestDist < 16) {
        s.fireCooldown = i === 1 ? 0.34 : i === 2 ? 0.62 : 0.24;
        s.flashTimer = 0.055;
        s.rig.muzzleFlash.visible = true;
        s.rig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;

        const dirX = -Math.sin(s.aimAngle);
        const dirZ = -Math.cos(s.aimAngle);
        const muzzleX = s.x + dirX * 0.72;
        const muzzleZ = s.z + dirZ * 0.72;
        const tracerColor = i === 1 ? 0x38bdf8 : i === 2 ? 0xf97316 : 0xfbbf24;

        callbacks.spawnTracer(
          muzzleX,
          0.95,
          muzzleZ,
          s.aimAngle,
          Math.max(1.2, nearestDist - 0.5),
          tracerColor,
        );
        callbacks.spawnSparks(nearest.x, 1.0, nearest.z, 5, tracerColor, 5.2);

        nearest.hp -= i === 2 ? 32 : 20;
        nearest.hitFlashTimer = 0.065;
        nearest.x += dirX * 0.32;
        nearest.z += dirZ * 0.32;

        if (nearest.hp <= 0) {
          callbacks.spawnSparks(
            nearest.x,
            0.95,
            nearest.z,
            12,
            nearest.kind === 'bomber' ? 0xf97316 : 0xef4444,
            6.5,
          );
          if (nearest.kind === 'bomber') {
            callbacks.spawnFlashRing(nearest.x, nearest.z, 3.2, 0xf97316, 0.32);
          }
          // Respawn freshly around the rain-slicked courtyard perimeter
          const respA = Math.random() * Math.PI * 2;
          const respR = 12.5 + Math.random() * 4.5;
          nearest.x = Math.cos(respA) * respR;
          nearest.z = Math.sin(respA) * respR;
          nearest.hp = nearest.maxHp;
          nearest.hitFlashTimer = 0;
          for (const mat of nearest.rig.hitFlashMaterials) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    disposeObject3DTree(this.group);
    this.survivors = [];
    this.zombies = [];
  }
}
