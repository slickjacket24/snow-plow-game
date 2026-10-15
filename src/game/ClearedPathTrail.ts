import * as THREE from 'three';

export type TrailPatternType = 'ridge' | 'vortex' | 'thermal_ember' | 'ground_dust';

interface TrailParticle {
  active: boolean;
  tier: number;
  pattern: TrailPatternType;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  baseScale: number;
  rot: number;
  rotSpeed: number;
  color: THREE.Color;
}

/**
 * High-performance Instanced Particle System Trail that visually traces out
 * the cleared snow path directly behind the plow blade.
 *
 * Provides unique colors, geometries, and physical patterns for each blade tier:
 * - Tier 0 (Standard Wedge 2.2m): Alpine Frost White & Icy Blue dual-berm wake with powdery ground motes.
 * - Tier 1 (V-Force Reversible 3.2m): Electric Glacier Cyan & Neon Azure twin vortex chevron plumes.
 * - Tier 2 (Heavy Highway Wing 4.4m): Molten Solar Gold & Amber triple-stream highway wake with buoyant thermal embers.
 */
export class ClearedPathTrail {
  public group: THREE.Group;

  // Maximum particle counts (single draw call each for peak 60fps performance)
  private maxCrystals: number = 320;
  private maxGlowMist: number = 320;

  // Instanced Meshes
  private crystalMesh: THREE.InstancedMesh;
  private glowMistMesh: THREE.InstancedMesh;

  // Particle Pools
  private crystalPool: TrailParticle[] = [];
  private glowPool: TrailParticle[] = [];
  private nextCrystalIdx: number = 0;
  private nextGlowIdx: number = 0;

  // Shared reusable Three.js objects
  private dummyMatrix: THREE.Matrix4 = new THREE.Matrix4();
  private dummyPos: THREE.Vector3 = new THREE.Vector3();
  private dummyScale: THREE.Vector3 = new THREE.Vector3();
  private dummyQuat: THREE.Quaternion = new THREE.Quaternion();
  private tempColor: THREE.Color = new THREE.Color();

  // Distance tracking for continuous trail without gaps
  private lastEmitPos: THREE.Vector3 = new THREE.Vector3(999, 999, 999);
  private distanceAccumulator: number = 0;

  constructor() {
    this.group = new THREE.Group();

    // 1. Faceted Ice Crystal / Ember Spark Geometry
    const crystalGeo = new THREE.OctahedronGeometry(0.13, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.7,
      transparent: true,
      opacity: 0.95
    });

    this.crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, this.maxCrystals);
    this.crystalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.crystalMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxCrystals * 3), 3);
    this.crystalMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.crystalMesh.frustumCulled = false;
    this.group.add(this.crystalMesh);

    // 2. Soft Glowing Ground Wake / Vapor Mist
    const glowTex = this.createSoftGlowTexture();
    const glowGeo = new THREE.PlaneGeometry(0.75, 0.75);
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.glowMistMesh = new THREE.InstancedMesh(glowGeo, glowMat, this.maxGlowMist);
    this.glowMistMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.glowMistMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxGlowMist * 3), 3);
    this.glowMistMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.glowMistMesh.frustumCulled = false;
    this.group.add(this.glowMistMesh);

    // Initialize Pools
    for (let i = 0; i < this.maxCrystals; i++) {
      this.crystalPool.push({
        active: false,
        tier: 0,
        pattern: 'ground_dust',
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        age: 999,
        life: 2.0,
        baseScale: 1.0,
        rot: 0,
        rotSpeed: 0,
        color: new THREE.Color(0xffffff)
      });
      this.hideInstance(this.crystalMesh, i);
    }

    for (let i = 0; i < this.maxGlowMist; i++) {
      this.glowPool.push({
        active: false,
        tier: 0,
        pattern: 'ground_dust',
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        age: 999,
        life: 2.5,
        baseScale: 1.0,
        rot: 0,
        rotSpeed: 0,
        color: new THREE.Color(0xffffff)
      });
      this.hideInstance(this.glowMistMesh, i);
    }

    this.crystalMesh.instanceMatrix.needsUpdate = true;
    this.glowMistMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Generates a smooth, procedural Gaussian radial glow texture
   */
  private createSoftGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.7)');
    grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private hideInstance(mesh: THREE.InstancedMesh, idx: number) {
    this.dummyPos.set(0, -999, 0);
    this.dummyScale.set(0, 0, 0);
    this.dummyQuat.identity();
    this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
    mesh.setMatrixAt(idx, this.dummyMatrix);
  }

  /**
   * Emit trail particles along the cleared path behind the blade
   */
  public emitTrail(
    bladeLeft: THREE.Vector3,
    bladeRight: THREE.Vector3,
    bladeCenter: THREE.Vector3,
    bladeTier: number,
    truckVelocity: THREE.Vector3,
    truckSpeed: number,
    isBoosting: boolean,
    comboLevel: number
  ) {
    const speed = Math.abs(truckSpeed);
    if (speed < 0.4) return;

    // Check distance traveled since last emission to ensure continuous, gap-free ribbon
    if (this.lastEmitPos.y > 900) {
      this.lastEmitPos.copy(bladeCenter);
    }
    const dist = bladeCenter.distanceTo(this.lastEmitPos);
    this.distanceAccumulator += dist;
    this.lastEmitPos.copy(bladeCenter);

    const emitThreshold = isBoosting ? 0.35 : 0.45;
    if (this.distanceAccumulator < emitThreshold) return;
    this.distanceAccumulator = 0;

    // Forward & Right vectors
    const bladeSpan = new THREE.Vector3().subVectors(bladeRight, bladeLeft);
    const bladeWidth = bladeSpan.length();
    const rightNorm = bladeSpan.clone().normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const forward = new THREE.Vector3().crossVectors(rightNorm, up).normalize();

    // Trailing offset: place trail just behind the plow blade on the cleared ground
    const trailOrigin = bladeCenter.clone().sub(forward.clone().multiplyScalar(0.7));

    // ==========================================
    // TIER 0: Standard Wedge (2.2m)
    // Pattern: Dual Frosted Ridge Lines & Inner Powder Carpet
    // Colors: Pure Snow White & Diamond Ice Blue
    // ==========================================
    if (bladeTier === 0) {
      // Left and right boundary ridge markers
      const offsets = [-bladeWidth * 0.46, bladeWidth * 0.46, 0];
      offsets.forEach((offsetRatio, idx) => {
        const isEdge = idx < 2;
        const pPos = trailOrigin.clone().add(rightNorm.clone().multiplyScalar(offsetRatio));
        pPos.y = 0.12 + Math.random() * 0.08;

        // Ice crystal
        const cColor = isEdge
          ? (Math.random() > 0.4 ? 0xffffff : 0xbae6fd)
          : (Math.random() > 0.5 ? 0xe0f2fe : 0x38bdf8);

        const edgeDir = offsetRatio > 0 ? 1 : -1;
        const vel = new THREE.Vector3(
          isEdge ? rightNorm.x * edgeDir * (0.8 + Math.random() * 0.8) : (Math.random() - 0.5) * 0.4,
          0.3 + Math.random() * 0.4,
          isEdge ? rightNorm.z * edgeDir * (0.8 + Math.random() * 0.8) : (Math.random() - 0.5) * 0.4
        );

        this.spawnCrystal(pPos, vel, 0, 'ridge', cColor, 1.8 + Math.random() * 0.8, isBoosting, comboLevel);

        // Ground glow mist along the wake
        if (Math.random() > 0.35) {
          this.spawnGlowMist(pPos, vel.clone().multiplyScalar(0.3), 0, 'ground_dust', 0xcffafe, 2.2 + Math.random() * 0.8, isBoosting);
        }
      });
    }

    // ==========================================
    // TIER 1: V-Force Reversible (3.2m)
    // Pattern: V-Chevron Swirl & Dual Hydro-Vortex Spirals
    // Colors: Electric Glacier Cyan, Aurora Aqua & Brilliant Azure
    // ==========================================
    else if (bladeTier === 1) {
      const samplePoints = 4;
      for (let s = 0; s < samplePoints; s++) {
        const t = (s / (samplePoints - 1)) - 0.5; // -0.5 to 0.5
        const offset = t * bladeWidth * 0.94;
        const pPos = trailOrigin.clone().add(rightNorm.clone().multiplyScalar(offset));
        pPos.y = 0.14 + Math.random() * 0.12;

        // V-chevron outward spiral velocity
        const sign = t >= 0 ? 1 : -1;
        const outwardMag = 1.4 + Math.abs(t) * 1.8;
        const vel = new THREE.Vector3(
          rightNorm.x * sign * outwardMag + (Math.random() - 0.5) * 0.5,
          0.5 + Math.random() * 0.6,
          rightNorm.z * sign * outwardMag + (Math.random() - 0.5) * 0.5
        );

        // Electric cyan / neon azure palette
        const palette = [0x00f5ff, 0x06b6d4, 0x38bdf8, 0x67e8f9, 0xa5f3fc];
        const col = palette[Math.floor(Math.random() * palette.length)];

        this.spawnCrystal(pPos, vel, 1, 'vortex', col, 2.2 + Math.random() * 0.9, isBoosting, comboLevel);

        if (s % 2 === 0) {
          this.spawnGlowMist(pPos, vel.clone().multiplyScalar(0.35), 1, 'vortex', 0x06b6d4, 2.6 + Math.random() * 0.8, isBoosting);
        }
      }
    }

    // ==========================================
    // TIER 2: Heavy Highway Wing (4.4m)
    // Pattern: Massive Triple-Stream Highway Wing with Rising Thermal Embers!
    // Colors: Solar Flare Gold, Molten Amber, Superheated Crimson & Starfire
    // ==========================================
    else {
      // 1. Center Thermal Core Embers (rising upward with warm buoyant shimmer)
      const centerPos = trailOrigin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.18, (Math.random() - 0.5) * 0.8));
      const centerVel = new THREE.Vector3(
        (Math.random() - 0.5) * 0.6,
        1.2 + Math.random() * 1.4, // Buoyant rise into cold air
        (Math.random() - 0.5) * 0.6
      );
      const emberColors = [0xfbbf24, 0xf59e0b, 0xf97316, 0xfef08a, 0xfffbeb];
      const emberCol = emberColors[Math.floor(Math.random() * emberColors.length)];
      this.spawnCrystal(centerPos, centerVel, 2, 'thermal_ember', emberCol, 2.6 + Math.random() * 1.0, isBoosting, comboLevel);
      this.spawnGlowMist(centerPos, centerVel.clone().multiplyScalar(0.4), 2, 'thermal_ember', 0xf59e0b, 3.0 + Math.random() * 0.9, isBoosting);

      // 2. Wide Highway Wingtip Arcs (Extending to outer 4.4m boundary)
      const wingOffsets = [-bladeWidth * 0.48, bladeWidth * 0.48];
      wingOffsets.forEach((wOffset) => {
        const wingPos = trailOrigin.clone().add(rightNorm.clone().multiplyScalar(wOffset));
        wingPos.y = 0.16 + Math.random() * 0.1;

        const wSign = wOffset > 0 ? 1 : -1;
        const wingVel = new THREE.Vector3(
          rightNorm.x * wSign * (2.2 + Math.random() * 1.5),
          0.6 + Math.random() * 0.8,
          rightNorm.z * wSign * (2.2 + Math.random() * 1.5)
        );

        const wingCol = Math.random() > 0.5 ? 0xfbbf24 : 0xf97316;
        this.spawnCrystal(wingPos, wingVel, 2, 'ground_dust', wingCol, 2.4 + Math.random() * 0.8, isBoosting, comboLevel);
        this.spawnGlowMist(wingPos, wingVel.clone().multiplyScalar(0.3), 2, 'ground_dust', 0xf59e0b, 2.8 + Math.random() * 0.8, isBoosting);
      });
    }
  }

  private spawnCrystal(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    tier: number,
    pattern: TrailPatternType,
    colorHex: number,
    life: number,
    isBoosting: boolean,
    comboLevel: number
  ) {
    const idx = this.nextCrystalIdx;
    this.nextCrystalIdx = (this.nextCrystalIdx + 1) % this.maxCrystals;

    const p = this.crystalPool[idx];
    p.active = true;
    p.tier = tier;
    p.pattern = pattern;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.age = 0;
    p.life = life;
    p.rot = Math.random() * Math.PI * 2;
    p.rotSpeed = (Math.random() - 0.5) * 8;
    p.color.setHex(colorHex);

    const boostBonus = isBoosting ? 1.6 : 1.0;
    const comboBonus = comboLevel >= 4 ? 1.4 : 1.0;
    p.baseScale = (0.8 + Math.random() * 0.6) * boostBonus * comboBonus;

    if (this.crystalMesh.instanceColor) {
      this.crystalMesh.setColorAt(idx, p.color);
    }
  }

  private spawnGlowMist(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    tier: number,
    pattern: TrailPatternType,
    colorHex: number,
    life: number,
    isBoosting: boolean
  ) {
    const idx = this.nextGlowIdx;
    this.nextGlowIdx = (this.nextGlowIdx + 1) % this.maxGlowMist;

    const p = this.glowPool[idx];
    p.active = true;
    p.tier = tier;
    p.pattern = pattern;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.age = 0;
    p.life = life;
    p.rot = Math.random() * Math.PI * 2;
    p.rotSpeed = (Math.random() - 0.5) * 1.5;
    p.color.setHex(colorHex);

    const boostBonus = isBoosting ? 1.5 : 1.0;
    p.baseScale = (1.2 + Math.random() * 0.7) * boostBonus;

    if (this.glowMistMesh.instanceColor) {
      this.glowMistMesh.setColorAt(idx, p.color);
    }
  }

  /**
   * Simulation frame: update physical drifting, settling, rotation, and decay
   */
  public update(dt: number) {
    // 1. Update Crystals
    for (let i = 0; i < this.maxCrystals; i++) {
      const p = this.crystalPool[i];
      if (p.active) {
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          this.hideInstance(this.crystalMesh, i);
          continue;
        }

        const progress = p.age / p.life;

        // Dynamics depending on pattern type
        if (p.pattern === 'thermal_ember') {
          // Buoyant upward motion with sinusoidal thermal turbulence
          p.vel.y += 0.4 * dt;
          p.pos.x += Math.sin(p.age * 5 + i) * 0.02;
          p.pos.z += Math.cos(p.age * 4 + i) * 0.02;
        } else if (p.pattern === 'vortex') {
          // Tangential outward swirling
          p.vel.y -= 3.5 * dt; // light gravity
          p.vel.x *= 0.94;
          p.vel.z *= 0.94;
        } else {
          // Ridge / ground dust: soft settling
          p.vel.y -= 5.0 * dt;
          p.vel.x *= 0.88;
          p.vel.z *= 0.88;
        }

        p.pos.addScaledVector(p.vel, dt);

        // Ground clamping
        if (p.pos.y < 0.06) {
          p.pos.y = 0.06;
          p.vel.set(0, 0, 0);
        }

        p.rot += p.rotSpeed * dt;

        // Scale curve: quick pop in, stay gleaming, gradual dissolve
        let scaleFactor = 1.0;
        if (progress < 0.1) {
          scaleFactor = progress / 0.1;
        } else {
          scaleFactor = Math.max(0, 1.0 - Math.pow((progress - 0.1) / 0.9, 1.6));
        }

        // Shimmer twinkle
        const twinkle = 1.0 + Math.sin(p.age * 12 + i) * 0.2;
        const currentScale = p.baseScale * scaleFactor * twinkle;

        this.dummyPos.copy(p.pos);
        this.dummyScale.set(currentScale, currentScale, currentScale);
        this.dummyQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.crystalMesh.setMatrixAt(i, this.dummyMatrix);
      }
    }
    this.crystalMesh.instanceMatrix.needsUpdate = true;
    if (this.crystalMesh.instanceColor) this.crystalMesh.instanceColor.needsUpdate = true;

    // 2. Update Ground Glow Mist
    for (let i = 0; i < this.maxGlowMist; i++) {
      const p = this.glowPool[i];
      if (p.active) {
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          this.hideInstance(this.glowMistMesh, i);
          continue;
        }

        const progress = p.age / p.life;
        p.pos.addScaledVector(p.vel, dt);
        p.vel.multiplyScalar(0.92);

        // Ground hug
        p.pos.y = Math.max(0.04, p.pos.y);

        // Gradual expansion and fade
        const scaleFactor = p.baseScale * (1.0 + progress * 1.4);
        const alpha = Math.max(0, 1.0 - progress);

        this.dummyPos.copy(p.pos);
        this.dummyScale.set(scaleFactor, scaleFactor, scaleFactor);
        // Lie flat along ground
        this.dummyQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.glowMistMesh.setMatrixAt(i, this.dummyMatrix);

        // Dim color as it ages
        if (this.glowMistMesh.instanceColor) {
          this.tempColor.copy(p.color).multiplyScalar(alpha);
          this.glowMistMesh.setColorAt(i, this.tempColor);
        }
      }
    }
    this.glowMistMesh.instanceMatrix.needsUpdate = true;
    if (this.glowMistMesh.instanceColor) this.glowMistMesh.instanceColor.needsUpdate = true;
  }

  public clear() {
    for (let i = 0; i < this.maxCrystals; i++) {
      this.crystalPool[i].active = false;
      this.hideInstance(this.crystalMesh, i);
    }
    for (let i = 0; i < this.maxGlowMist; i++) {
      this.glowPool[i].active = false;
      this.hideInstance(this.glowMistMesh, i);
    }
    this.crystalMesh.instanceMatrix.needsUpdate = true;
    this.glowMistMesh.instanceMatrix.needsUpdate = true;
    this.lastEmitPos.set(999, 999, 999);
    this.distanceAccumulator = 0;
  }

  public dispose() {
    this.crystalMesh.geometry.dispose();
    (this.crystalMesh.material as THREE.Material).dispose();
    this.glowMistMesh.geometry.dispose();
    (this.glowMistMesh.material as THREE.Material).dispose();
  }
}
