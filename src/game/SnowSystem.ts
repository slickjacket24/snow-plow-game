import * as THREE from 'three';
import { WORLD_SIZE, SNOW_GRID_RES } from './constants';
import { PlowVehicle } from './PlowVehicle';
import { createPrng } from './dailyChallenge';
import { ClearedPathTrail } from './ClearedPathTrail';

export interface HiddenTreasure {
  id: number;
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

export class SnowSystem {
  public group: THREE.Group;
  public trail: ClearedPathTrail;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  public groundMesh: THREE.Mesh;

  // Snow density grid (0.0 = cleared, 1.0 = deep snow)
  private grid: Float32Array;
  private initialTotalSnowCells: number = 0;
  private clearedSnowCells: number = 0;

  // 3D Snow Spray Particle Pool
  private sprayParticles: THREE.InstancedMesh;
  private maxSprayParticles: number = 240;
  private particlePositions: Float32Array;
  private particleVelocities: Float32Array;
  private particleScales: Float32Array;
  private particleAges: Float32Array;
  private particleLife: Float32Array;
  private nextParticleIdx: number = 0;

  // Exhaust smoke particle pool
  private smokeParticles: THREE.InstancedMesh;
  private maxSmokeParticles: number = 40;
  private smokePositions: Float32Array;
  private smokeVelocities: Float32Array;
  private smokeAges: Float32Array;
  private nextSmokeIdx: number = 0;

  // Hidden treasures (Snowflake Coins embedded in drifts)
  public treasures: HiddenTreasure[] = [];

  // Reusable matrix for instanced meshes
  private dummyMatrix: THREE.Matrix4 = new THREE.Matrix4();
  private dummyScale: THREE.Vector3 = new THREE.Vector3();
  private dummyPos: THREE.Vector3 = new THREE.Vector3();
  private dummyRot: THREE.Quaternion = new THREE.Quaternion();

  private dirtyCanvas: boolean = false;
  private updateCanvasTimer: number = 0;

  constructor() {
    this.group = new THREE.Group();

    // 0. Initialize Cleared Path Particle Trail (unique per blade tier)
    this.trail = new ClearedPathTrail();
    this.group.add(this.trail.group);

    // 1. Initialize Canvas for Ground Texture
    const canvasRes = 1024;
    this.canvas = document.createElement('canvas');
    this.canvas.width = canvasRes;
    this.canvas.height = canvasRes;
    this.ctx = this.canvas.getContext('2d')!;

    this.renderBaseGroundCanvas();

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    // 2. Ground Terrain Mesh
    const groundGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 32, 32);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.texture,
      roughness: 0.85,
      metalness: 0.1
    });

    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.y = 0;
    this.groundMesh.receiveShadow = true;
    this.group.add(this.groundMesh);

    // 3. Snow Density Grid Setup
    this.grid = new Float32Array(SNOW_GRID_RES * SNOW_GRID_RES);
    this.initSnowGrid();

    // 4. Particle Systems
    this.particlePositions = new Float32Array(this.maxSprayParticles * 3);
    this.particleVelocities = new Float32Array(this.maxSprayParticles * 3);
    this.particleScales = new Float32Array(this.maxSprayParticles);
    this.particleAges = new Float32Array(this.maxSprayParticles);
    this.particleLife = new Float32Array(this.maxSprayParticles);

    const snowParticleGeo = new THREE.DodecahedronGeometry(0.18, 1);
    const snowParticleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0.1
    });
    this.sprayParticles = new THREE.InstancedMesh(snowParticleGeo, snowParticleMat, this.maxSprayParticles);
    this.sprayParticles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sprayParticles.frustumCulled = false;
    this.sprayParticles.castShadow = true;

    // Initialize all spray particles off-screen
    for (let i = 0; i < this.maxSprayParticles; i++) {
      this.dummyPos.set(0, -999, 0);
      this.dummyScale.set(0, 0, 0);
      this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
      this.sprayParticles.setMatrixAt(i, this.dummyMatrix);
      this.particleAges[i] = 999;
    }
    this.sprayParticles.instanceMatrix.needsUpdate = true;
    this.group.add(this.sprayParticles);

    // Smoke Particles
    this.smokePositions = new Float32Array(this.maxSmokeParticles * 3);
    this.smokeVelocities = new Float32Array(this.maxSmokeParticles * 3);
    this.smokeAges = new Float32Array(this.maxSmokeParticles);

    const smokeGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });
    this.smokeParticles = new THREE.InstancedMesh(smokeGeo, smokeMat, this.maxSmokeParticles);
    this.smokeParticles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.smokeParticles.frustumCulled = false;

    for (let i = 0; i < this.maxSmokeParticles; i++) {
      this.dummyPos.set(0, -999, 0);
      this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
      this.smokeParticles.setMatrixAt(i, this.dummyMatrix);
      this.smokeAges[i] = 999;
    }
    this.smokeParticles.instanceMatrix.needsUpdate = true;
    this.group.add(this.smokeParticles);

    // 5. Spawn Hidden Coins
    this.spawnHiddenTreasures();
  }

  /**
   * Pre-renders the ground texture:
   * Base cobblestone / dark asphalt roads underneath, covered with a thick white snow coating
   */
  private renderBaseGroundCanvas() {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Draw full white snow top coat
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(0, 0, w, h);

    // Subtle cozy snow texture flecks
    this.ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 4000; i++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      this.ctx.fillRect(rx, ry, 2, 2);
    }
  }

  /**
   * Set up snow density values on the grid based on road layout
   */
  public initSnowGrid(snowCoverageRatio: number = 0.95) {
    this.initialTotalSnowCells = 0;
    this.clearedSnowCells = 0;

    for (let z = 0; z < SNOW_GRID_RES; z++) {
      for (let x = 0; x < SNOW_GRID_RES; x++) {
        const idx = z * SNOW_GRID_RES + x;
        // World coordinates from grid indices
        const wx = ((x / SNOW_GRID_RES) - 0.5) * WORLD_SIZE;
        const wz = ((z / SNOW_GRID_RES) - 0.5) * WORLD_SIZE;

        // Keep outermost mountain rim clear of plowing missions
        const distFromCenter = Math.sqrt(wx * wx + wz * wz);
        if (distFromCenter < WORLD_SIZE * 0.44 && Math.random() < snowCoverageRatio) {
          this.grid[idx] = 1.0;
          this.initialTotalSnowCells++;
        } else {
          this.grid[idx] = 0.0;
        }
      }
    }
  }

  /**
   * Spawn spinning gold snowflake tokens hidden in snow drifts
   */
  public spawnHiddenTreasures(seed?: number) {
    // Remove old meshes from group
    for (const t of this.treasures) {
      if (t.mesh && t.mesh.parent === this.group) {
        this.group.remove(t.mesh);
      }
    }
    this.treasures = [];

    const rnd = seed !== undefined ? createPrng(seed + 99) : Math.random;
    const count = seed !== undefined ? 14 : 16;
    const coinGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 8);
    coinGeo.rotateX(Math.PI / 2);
    const starGeo = new THREE.OctahedronGeometry(0.35);

    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
      metalness: 0.9,
      roughness: 0.2
    });

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
      const dist = 9 + rnd() * 26;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;

      const coinGroup = new THREE.Group();
      coinGroup.position.set(tx, 0.55, tz);

      const coinMesh = new THREE.Mesh(coinGeo, coinMat);
      coinMesh.castShadow = true;
      coinGroup.add(coinMesh);

      const starMesh = new THREE.Mesh(starGeo, coinMat);
      starMesh.position.y = 0.35;
      coinGroup.add(starMesh);

      this.group.add(coinGroup);
      this.treasures.push({
        id: i,
        x: tx,
        z: tz,
        collected: false,
        mesh: coinGroup
      });
    }
  }

  /**
   * Plow snow along blade span and salt spreader
   * Returns: number of snow units freshly plowed this frame
   */
  public plowSnow(
    bladeLeft: THREE.Vector3,
    bladeRight: THREE.Vector3,
    bladeCenter: THREE.Vector3,
    spreaderPos: THREE.Vector3 | null,
    spreaderRadius: number,
    truckSpeed: number,
    isBoosting: boolean,
    bladeTier: number = 0,
    truckVelocity?: THREE.Vector3,
    comboLevel: number = 1
  ): { newlyCleared: number; hitTreasures: HiddenTreasure[] } {
    let newlyClearedCount = 0;
    const hitTreasures: HiddenTreasure[] = [];

    // Interpolate points along the blade width
    const samples = 8;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Begin drawing freshly cleared asphalt tracks on canvas
    this.ctx.save();

    for (let s = 0; s <= samples; s++) {
      const t = s / samples;
      const px = THREE.MathUtils.lerp(bladeLeft.x, bladeRight.x, t);
      const pz = THREE.MathUtils.lerp(bladeLeft.z, bladeRight.z, t);

      // Grid indices
      const gx = Math.floor(((px / WORLD_SIZE) + 0.5) * SNOW_GRID_RES);
      const gz = Math.floor(((pz / WORLD_SIZE) + 0.5) * SNOW_GRID_RES);

      // Clear snow within a small radius around blade sample point
      const clearRadiusCells = isBoosting ? 3 : 2;

      for (let dz = -clearRadiusCells; dz <= clearRadiusCells; dz++) {
        for (let dx = -clearRadiusCells; dx <= clearRadiusCells; dx++) {
          const cx = gx + dx;
          const cz = gz + dz;
          if (cx >= 0 && cx < SNOW_GRID_RES && cz >= 0 && cz < SNOW_GRID_RES) {
            const idx = cz * SNOW_GRID_RES + cx;
            if (this.grid[idx] > 0.05) {
              newlyClearedCount += this.grid[idx];
              this.grid[idx] = 0.0;
              this.clearedSnowCells++;
            }
          }
        }
      }

      // Canvas coordinates
      const u = (px / WORLD_SIZE) + 0.5;
      const v = (pz / WORLD_SIZE) + 0.5;
      const canX = u * w;
      const canY = (1.0 - v) * h;

      // Draw dark cleared asphalt path with cobblestone edges
      const brushSize = (WORLD_SIZE / SNOW_GRID_RES) * (w / WORLD_SIZE) * (isBoosting ? 2.4 : 1.6);
      this.ctx.fillStyle = '#27272a'; // Clean dark stone pavement
      this.ctx.beginPath();
      this.ctx.arc(canX, canY, brushSize, 0, Math.PI * 2);
      this.ctx.fill();

      // Tire tread track accents
      this.ctx.fillStyle = '#18181b';
      this.ctx.beginPath();
      this.ctx.arc(canX, canY, brushSize * 0.45, 0, Math.PI * 2);
      this.ctx.fill();

      this.dirtyCanvas = true;
    }

    // Rear salt spreader melting
    if (spreaderPos && spreaderRadius > 0) {
      const u = (spreaderPos.x / WORLD_SIZE) + 0.5;
      const v = (spreaderPos.z / WORLD_SIZE) + 0.5;
      const canX = u * w;
      const canY = (1.0 - v) * h;
      const brushSize = (spreaderRadius / WORLD_SIZE) * w;

      this.ctx.fillStyle = '#3f3f46';
      this.ctx.beginPath();
      this.ctx.arc(canX, canY, brushSize, 0, Math.PI * 2);
      this.ctx.fill();
      this.dirtyCanvas = true;
    }

    this.ctx.restore();

    // Check hidden treasures near blade center
    for (const item of this.treasures) {
      if (!item.collected) {
        const dist = Math.hypot(item.x - bladeCenter.x, item.z - bladeCenter.z);
        if (dist < 2.5) {
          item.collected = true;
          item.mesh.visible = false;
          hitTreasures.push(item);
        }
      }
    }

    // Emit snow spray particles from blade edges
    if (newlyClearedCount > 0 && Math.abs(truckSpeed) > 1.2) {
      const sprayCount = isBoosting ? 6 : 3;
      for (let i = 0; i < sprayCount; i++) {
        // Emit from left and right blade tips
        const isLeft = Math.random() > 0.5;
        const origin = isLeft ? bladeLeft : bladeRight;
        const dir = isLeft ? -1 : 1;

        this.emitSprayParticle(
          origin.x + (Math.random() - 0.5) * 0.4,
          0.3 + Math.random() * 0.4,
          origin.z + (Math.random() - 0.5) * 0.4,
          dir * (2.5 + Math.random() * 3.5),
          2.0 + Math.random() * 3.0,
          truckSpeed * 0.4 + (Math.random() - 0.5) * 1.5,
          isBoosting
        );
      }
    }

    // Emit dedicated cleared snow path particle trail behind the plow
    this.trail.emitTrail(
      bladeLeft,
      bladeRight,
      bladeCenter,
      bladeTier,
      truckVelocity || new THREE.Vector3(),
      truckSpeed,
      isBoosting,
      comboLevel
    );

    return { newlyCleared: newlyClearedCount, hitTreasures };
  }

  /**
   * Emit snow spray particles into instance pool
   */
  private emitSprayParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    isBoosting: boolean
  ) {
    const idx = this.nextParticleIdx;
    this.nextParticleIdx = (this.nextParticleIdx + 1) % this.maxSprayParticles;

    this.particlePositions[idx * 3] = x;
    this.particlePositions[idx * 3 + 1] = y;
    this.particlePositions[idx * 3 + 2] = z;

    this.particleVelocities[idx * 3] = vx * (isBoosting ? 1.8 : 1.0);
    this.particleVelocities[idx * 3 + 1] = vy * (isBoosting ? 1.6 : 1.0);
    this.particleVelocities[idx * 3 + 2] = vz;

    this.particleScales[idx] = (isBoosting ? 1.6 : 1.0) * (0.8 + Math.random() * 0.6);
    this.particleAges[idx] = 0;
    this.particleLife[idx] = 0.55 + Math.random() * 0.35;
  }

  /**
   * Emit exhaust smoke puff
   */
  public emitExhaustSmoke(pos: THREE.Vector3, speed: number) {
    if (Math.random() > 0.6) return;
    const idx = this.nextSmokeIdx;
    this.nextSmokeIdx = (this.nextSmokeIdx + 1) % this.maxSmokeParticles;

    this.smokePositions[idx * 3] = pos.x;
    this.smokePositions[idx * 3 + 1] = pos.y;
    this.smokePositions[idx * 3 + 2] = pos.z;

    this.smokeVelocities[idx * 3] = (Math.random() - 0.5) * 0.5;
    this.smokeVelocities[idx * 3 + 1] = 1.2 + Math.random() * 0.8;
    this.smokeVelocities[idx * 3 + 2] = -speed * 0.2 + (Math.random() - 0.5) * 0.5;

    this.smokeAges[idx] = 0;
  }

  /**
   * Simulation step for spray particles, smoke, and texture upload
   */
  public update(dt: number) {
    // 1. Update spray particles
    for (let i = 0; i < this.maxSprayParticles; i++) {
      if (this.particleAges[i] < this.particleLife[i]) {
        this.particleAges[i] += dt;
        const progress = this.particleAges[i] / this.particleLife[i];

        // Apply gravity & velocity
        this.particleVelocities[i * 3 + 1] -= 12 * dt; // gravity
        this.particlePositions[i * 3] += this.particleVelocities[i * 3] * dt;
        this.particlePositions[i * 3 + 1] += this.particleVelocities[i * 3 + 1] * dt;
        this.particlePositions[i * 3 + 2] += this.particleVelocities[i * 3 + 2] * dt;

        // Ground collision
        if (this.particlePositions[i * 3 + 1] < 0.1) {
          this.particlePositions[i * 3 + 1] = 0.1;
          this.particleVelocities[i * 3] *= 0.5;
          this.particleVelocities[i * 3 + 2] *= 0.5;
        }

        const scale = this.particleScales[i] * (1.0 - progress * 0.7);

        this.dummyPos.set(
          this.particlePositions[i * 3],
          this.particlePositions[i * 3 + 1],
          this.particlePositions[i * 3 + 2]
        );
        this.dummyScale.set(scale, scale, scale);
        this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
        this.sprayParticles.setMatrixAt(i, this.dummyMatrix);
      } else {
        // Hide
        this.dummyPos.set(0, -999, 0);
        this.dummyScale.set(0, 0, 0);
        this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
        this.sprayParticles.setMatrixAt(i, this.dummyMatrix);
      }
    }
    this.sprayParticles.instanceMatrix.needsUpdate = true;

    // 2. Update smoke particles
    for (let i = 0; i < this.maxSmokeParticles; i++) {
      if (this.smokeAges[i] < 1.0) {
        this.smokeAges[i] += dt * 1.5;
        this.smokePositions[i * 3] += this.smokeVelocities[i * 3] * dt;
        this.smokePositions[i * 3 + 1] += this.smokeVelocities[i * 3 + 1] * dt;
        this.smokePositions[i * 3 + 2] += this.smokeVelocities[i * 3 + 2] * dt;

        const scale = 0.8 + this.smokeAges[i] * 1.8;
        this.dummyPos.set(
          this.smokePositions[i * 3],
          this.smokePositions[i * 3 + 1],
          this.smokePositions[i * 3 + 2]
        );
        this.dummyScale.set(scale, scale, scale);
        this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
        this.smokeParticles.setMatrixAt(i, this.dummyMatrix);
      } else {
        this.dummyPos.set(0, -999, 0);
        this.dummyScale.set(0, 0, 0);
        this.dummyMatrix.compose(this.dummyPos, this.dummyRot, this.dummyScale);
        this.smokeParticles.setMatrixAt(i, this.dummyMatrix);
      }
    }
    this.smokeParticles.instanceMatrix.needsUpdate = true;

    // 3. Spin hidden coin meshes
    const time = performance.now() * 0.003;
    for (const item of this.treasures) {
      if (!item.collected) {
        item.mesh.rotation.y = time * 2;
        item.mesh.position.y = 0.55 + Math.sin(time * 4) * 0.12;
      }
    }

    // 4. Throttled Texture Upload (every ~45ms when dirty)
    this.updateCanvasTimer += dt;
    if (this.dirtyCanvas && this.updateCanvasTimer > 0.045) {
      this.texture.needsUpdate = true;
      this.dirtyCanvas = false;
      this.updateCanvasTimer = 0;
    }

    // 5. Update Cleared Path Particle Trail
    this.trail.update(dt);
  }

  /**
   * Percentage of snow cleared so far (0% to 100%)
   */
  public getPercentCleared(): number {
    if (this.initialTotalSnowCells === 0) return 0;
    const raw = (this.clearedSnowCells / this.initialTotalSnowCells) * 100;
    if (raw <= 0) return 0;
    // One decimal so a visible cleared patch is not floored down to 0%.
    const rounded = Math.round(raw * 10) / 10;
    if (rounded === 0) return 0.1;
    return Math.min(100, rounded);
  }

  public resetSnow(snowCoverageRatio: number = 0.95, seed?: number) {
    this.trail.clear();
    this.renderBaseGroundCanvas();
    this.texture.needsUpdate = true;
    this.initSnowGrid(snowCoverageRatio);
    this.spawnHiddenTreasures(seed);
  }

  public dispose() {
    this.trail.dispose();
  }
}
