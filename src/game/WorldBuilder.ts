import * as THREE from 'three';
import { WORLD_SIZE } from './constants';
import { TimeOfDay, WeatherIntensity } from '../types';
import { createPrng } from './dailyChallenge';

export interface WorldObstacle {
  x: number;
  z: number;
  radius: number;
  type: 'house' | 'tree' | 'lamp' | 'fence' | 'rock' | 'snowman';
}

export class WorldBuilder {
  public group: THREE.Group;
  public obstacles: WorldObstacle[] = [];
  public streetLights: THREE.PointLight[] = [];

  // Dynamic Weather & Falling Snow System
  private snowParticles: THREE.Points;
  private maxSnowCount: number = 3600;
  private activeSnowCount: number = 1900;
  private targetSnowCount: number = 1900;
  private currentSpeedMultiplier: number = 1.0;
  private targetSpeedMultiplier: number = 1.0;
  private currentWindGust: number = 0.2;
  private targetWindGust: number = 0.2;
  private targetParticleSize: number = 0.28;
  private targetOpacity: number = 0.82;
  public currentWeather: WeatherIntensity = 'steady';
  private snowGeo: THREE.BufferGeometry;
  private snowMat: THREE.PointsMaterial;
  private villageGroup: THREE.Group;

  constructor() {
    this.group = new THREE.Group();
    this.villageGroup = new THREE.Group();
    this.group.add(this.villageGroup);

    this.snowGeo = new THREE.BufferGeometry();
    this.snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.28,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    this.snowParticles = this.createSnowFlurries();
    this.group.add(this.snowParticles);

    this.buildAlpineVillage();
    this.buildMountainPerimeter();
  }

  public rebuildForSeed(seed: number | null) {
    // Clear previous village objects and lamps
    while (this.villageGroup.children.length > 0) {
      this.villageGroup.remove(this.villageGroup.children[0]);
    }
    this.streetLights = [];
    // Keep only mountain rocks in obstacles
    this.obstacles = this.obstacles.filter((o) => o.type === 'rock');

    if (seed === null || seed === undefined) {
      this.buildAlpineVillage();
    } else {
      this.buildProceduralDailyVillage(seed);
    }
  }

  private createSnowFlurries(): THREE.Points {
    const positions = new Float32Array(this.maxSnowCount * 3);
    const speeds = new Float32Array(this.maxSnowCount);

    for (let i = 0; i < this.maxSnowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (WORLD_SIZE * 1.35);
      positions[i * 3 + 1] = Math.random() * 28 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * (WORLD_SIZE * 1.35);
      speeds[i] = 1.2 + Math.random() * 2.4;
    }

    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snowGeo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
    this.snowGeo.setDrawRange(0, this.activeSnowCount);

    return new THREE.Points(this.snowGeo, this.snowMat);
  }

  /**
   * Builds the cozy alpine town: Chalets, Town Hall, Clock Tower, Lamp Posts, Pine Trees, Snowmen
   */
  private buildAlpineVillage() {
    // 1. Central Town Hall / Clock Tower (Center square: (0, 0) area has open plaza with tower at (0, -6))
    this.buildClockTower(0, -6);

    // 2. Cozy Chalets in residential zones
    const chaletPositions = [
      { x: -18, z: -16, rot: 0.2 },
      { x: 18, z: -16, rot: -0.3 },
      { x: -22, z: 12, rot: 1.4 },
      { x: 22, z: 14, rot: -1.3 },
      { x: -12, z: 28, rot: 3.1 },
      { x: 14, z: 28, rot: 3.0 },
      { x: -30, z: -2, rot: 0.8 },
      { x: 30, z: -2, rot: -0.9 }
    ];

    chaletPositions.forEach((pos, idx) => {
      this.buildChalet(pos.x, pos.z, pos.rot, idx % 2 === 0);
    });

    // 3. Street Lamps along roads
    const lampPositions = [
      { x: -8, z: -8 }, { x: 8, z: -8 },
      { x: -8, z: 8 }, { x: 8, z: 8 },
      { x: -16, z: 0 }, { x: 16, z: 0 },
      { x: 0, z: 18 }, { x: 0, z: -20 },
      { x: -22, z: 22 }, { x: 22, z: 22 }
    ];

    lampPositions.forEach((pos) => {
      this.buildStreetLamp(pos.x, pos.z);
    });

    // 4. Pine Trees dotted around village roads and gardens
    const treePositions = [
      { x: -10, z: -14, s: 1.1 }, { x: -14, z: -12, s: 0.9 },
      { x: 10, z: -14, s: 1.0 }, { x: 14, z: -12, s: 1.2 },
      { x: -14, z: 6, s: 1.0 }, { x: 14, z: 6, s: 0.95 },
      { x: -6, z: 22, s: 1.15 }, { x: 7, z: 22, s: 1.05 },
      { x: -26, z: -12, s: 1.3 }, { x: 26, z: -12, s: 1.25 },
      { x: -28, z: 18, s: 1.2 }, { x: 28, z: 18, s: 1.1 }
    ];

    treePositions.forEach((pos) => {
      this.buildPineTree(pos.x, pos.z, pos.s);
    });

    // 5. Snowmen in front yards!
    this.buildSnowman(-7, -4);
    this.buildSnowman(9, 5);
    this.buildSnowman(-15, 20);

    // 6. Frozen Pond with reflective ice (at x: -22, z: -26)
    this.buildFrozenPond(-20, -28, 7);

    // 7. Wooden rail fences along road curves
    this.buildFenceLine(-12, -2, -12, 10);
    this.buildFenceLine(12, -2, 12, 10);
  }

  /**
   * Composite 3-10 part Alpine Chalet
   */
  private buildChalet(x: number, z: number, rotationY: number, hasBalcony: boolean) {
    const chalet = new THREE.Group();
    chalet.position.set(x, 0, z);
    chalet.rotation.y = rotationY;

    // Foundation stone
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, 5.2), stoneMat);
    foundation.position.y = 0.3;
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    chalet.add(foundation);

    // Timber log walls (warm pine brown)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.8, 4.8), woodMat);
    walls.position.y = 2.0;
    walls.castShadow = true;
    walls.receiveShadow = true;
    chalet.add(walls);

    // Steep Alpine A-Frame Roof (Dark timber)
    const roofTimberMat = new THREE.MeshStandardMaterial({ color: 0x3e1f0e, roughness: 0.8 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.4, 4), roofTimberMat);
    roof.position.y = 4.6;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, 0.85);
    roof.castShadow = true;
    chalet.add(roof);

    // Snow Cap on Roof (Thick white snow layer)
    const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const snowRoof = new THREE.Mesh(new THREE.ConeGeometry(4.55, 2.3, 4), snowRoofMat);
    snowRoof.position.y = 4.8;
    snowRoof.rotation.y = Math.PI / 4;
    snowRoof.scale.set(1.02, 1.0, 0.87);
    snowRoof.castShadow = true;
    chalet.add(snowRoof);

    // Cozy Glowing Windows (Warm golden light)
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2
    });
    // Front windows
    const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), windowMat);
    win1.position.set(-1.4, 2.2, 2.42);
    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), windowMat);
    win2.position.set(1.4, 2.2, 2.42);
    chalet.add(win1, win2);

    // Cozy front door
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
    );
    door.position.set(0, 1.4, 2.42);
    chalet.add(door);

    // Stone Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.2, 0.7), stoneMat);
    chimney.position.set(1.8, 4.4, -0.8);
    chimney.castShadow = true;
    chalet.add(chimney);

    // Balcony if enabled
    if (hasBalcony) {
      const balcony = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.15, 0.8),
        woodMat
      );
      balcony.position.set(0, 2.1, 2.8);
      chalet.add(balcony);
    }

    this.villageGroup.add(chalet);

    // Register collision obstacle
    this.obstacles.push({
      x,
      z,
      radius: 3.4,
      type: 'house'
    });
  }

  /**
   * Alpine Town Hall Clock Tower
   */
  private buildClockTower(x: number, z: number) {
    const tower = new THREE.Group();
    tower.position.set(x, 0, z);

    // Base stone tiers
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 4.2), stoneMat);
    base.position.y = 1.5;
    base.castShadow = true;
    tower.add(base);

    const mid = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.0, 3.2), woodMat);
    mid.position.y = 5.5;
    mid.castShadow = true;
    tower.add(mid);

    // Clock faces (front & back)
    const clockMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.5
    });
    const clockMeshFront = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), clockMat);
    clockMeshFront.position.set(0, 6.5, 1.62);
    const clockMeshBack = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), clockMat);
    clockMeshBack.position.set(0, 6.5, -1.62);
    clockMeshBack.rotation.y = Math.PI;
    tower.add(clockMeshFront, clockMeshBack);

    // Spire
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.0, 4), roofMat);
    spire.position.y = 10.0;
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;
    tower.add(spire);

    // Snow peak
    const snowPeak = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.8, 4), snowMat);
    snowPeak.position.y = 10.8;
    snowPeak.rotation.y = Math.PI / 4;
    tower.add(snowPeak);

    this.villageGroup.add(tower);

    this.obstacles.push({
      x,
      z,
      radius: 2.5,
      type: 'house'
    });
  }

  /**
   * Street Lamp with warm light
   */
  private buildStreetLamp(x: number, z: number) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(x, 0, z);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2
    });

    // Post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), metalMat);
    post.position.y = 1.6;
    post.castShadow = true;
    lampGroup.add(post);

    // Lantern fixture
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.45, 6), glassMat);
    lantern.position.y = 3.2;
    lampGroup.add(lantern);

    // Lantern snow cap
    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    snowCap.position.y = 3.5;
    lampGroup.add(snowCap);

    // Warm street lamp light
    const pointLight = new THREE.PointLight(0xffedd5, 1.5, 14);
    pointLight.position.y = 3.2;
    lampGroup.add(pointLight);
    this.streetLights.push(pointLight);

    this.villageGroup.add(lampGroup);

    this.obstacles.push({
      x,
      z,
      radius: 0.4,
      type: 'lamp'
    });
  }

  /**
   * Pine Tree with 3 tiered branches and snow crowns
   */
  private buildPineTree(x: number, z: number, scale: number = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.set(scale, scale, scale);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.8 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.8, 8), trunkMat);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    tree.add(trunk);

    // 3 Foliage Tiers
    const tiers = [
      { r: 2.2, h: 2.2, y: 2.2 },
      { r: 1.7, h: 2.0, y: 3.5 },
      { r: 1.1, h: 1.8, y: 4.7 }
    ];

    tiers.forEach((tier) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), pineMat);
      cone.position.y = tier.y;
      cone.castShadow = true;
      tree.add(cone);

      // Snow collar on branch tier
      const snowCollar = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 1.02, tier.h * 0.4, 7), snowMat);
      snowCollar.position.y = tier.y + tier.h * 0.32;
      snowCollar.castShadow = true;
      tree.add(snowCollar);
    });

    this.villageGroup.add(tree);

    this.obstacles.push({
      x,
      z,
      radius: 0.8 * scale,
      type: 'tree'
    });
  }

  /**
   * Cute 3-sphere Snowman with carrot nose and top hat
   */
  private buildSnowman(x: number, z: number) {
    const snowman = new THREE.Group();
    snowman.position.set(x, 0, z);

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

    // Bottom sphere
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), snowMat);
    b1.position.y = 0.65;
    b1.castShadow = true;
    snowman.add(b1);

    // Middle sphere
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), snowMat);
    b2.position.y = 1.45;
    b2.castShadow = true;
    snowman.add(b2);

    // Head sphere
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), snowMat);
    b3.position.y = 2.05;
    b3.castShadow = true;
    snowman.add(b3);

    // Carrot nose
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 6), carrotMat);
    carrot.position.set(0, 2.05, 0.45);
    carrot.rotation.x = Math.PI / 2;
    snowman.add(carrot);

    // Coal eyes
    const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), coalMat);
    eye1.position.set(-0.1, 2.15, 0.32);
    const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), coalMat);
    eye2.position.set(0.1, 2.15, 0.32);
    snowman.add(eye1, eye2);

    // Cozy Scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 12), scarfMat);
    scarf.position.y = 1.78;
    scarf.rotation.x = Math.PI / 2;
    snowman.add(scarf);

    this.villageGroup.add(snowman);

    this.obstacles.push({
      x,
      z,
      radius: 0.65,
      type: 'snowman'
    });
  }

  /**
   * Frozen Pond with glossy ice
   */
  private buildFrozenPond(x: number, z: number, radius: number) {
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 24),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        roughness: 0.1,
        metalness: 0.4
      })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(x, 0.04, z); // Above ground plane to prevent z-fighting
    this.villageGroup.add(pond);
  }

  /**
   * Wooden Fence Line
   */
  private buildFenceLine(x1: number, z1: number, x2: number, z2: number) {
    const postsCount = 5;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 });

    for (let i = 0; i <= postsCount; i++) {
      const t = i / postsCount;
      const fx = THREE.MathUtils.lerp(x1, x2, t);
      const fz = THREE.MathUtils.lerp(z1, z2, t);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), woodMat);
      post.position.set(fx, 0.45, fz);
      post.castShadow = true;
      this.villageGroup.add(post);

      this.obstacles.push({
        x: fx,
        z: fz,
        radius: 0.3,
        type: 'fence'
      });
    }

    // Top horizontal rail
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, dist), woodMat);
    rail.position.set((x1 + x2) * 0.5, 0.7, (z1 + z2) * 0.5);
    rail.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    rail.castShadow = true;
    this.villageGroup.add(rail);
  }

  /**
   * Procedural Daily Village Generator (Seed-based)
   */
  private buildProceduralDailyVillage(seed: number) {
    const rnd = createPrng(seed);

    // 1. Procedural Clock Tower placement
    const towerAngle = rnd() * Math.PI * 2;
    const towerDist = 6 + rnd() * 8;
    this.buildClockTower(Math.cos(towerAngle) * towerDist, Math.sin(towerAngle) * towerDist);

    // 2. Procedural Chalets (8 to 11 chalets)
    const numChalets = 8 + Math.floor(rnd() * 4);
    for (let i = 0; i < numChalets; i++) {
      const angle = (i / numChalets) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
      const dist = 16 + rnd() * 16;
      this.buildChalet(Math.cos(angle) * dist, Math.sin(angle) * dist, rnd() * Math.PI * 2, rnd() > 0.4);
    }

    // 3. Street Lamps along roadways
    const numLamps = 12 + Math.floor(rnd() * 4);
    for (let i = 0; i < numLamps; i++) {
      const angle = (i / numLamps) * Math.PI * 2;
      const dist = 8 + rnd() * 16;
      this.buildStreetLamp(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }

    // 4. Pine Trees
    const numTrees = 20 + Math.floor(rnd() * 8);
    for (let i = 0; i < numTrees; i++) {
      const angle = rnd() * Math.PI * 2;
      const dist = 10 + rnd() * 22;
      this.buildPineTree(Math.cos(angle) * dist, Math.sin(angle) * dist, 0.85 + rnd() * 0.5);
    }

    // 5. Snowmen
    const numSnowmen = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < numSnowmen; i++) {
      const angle = rnd() * Math.PI * 2;
      const dist = 6 + rnd() * 18;
      this.buildSnowman(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }

    // 6. Frozen Ice Pond
    const pondAngle = rnd() * Math.PI * 2;
    const pondDist = 18 + rnd() * 10;
    this.buildFrozenPond(Math.cos(pondAngle) * pondDist, Math.sin(pondAngle) * pondDist, 6 + rnd() * 3);

    // 7. Fence lines
    this.buildFenceLine(-14, 4, -14, 18);
    this.buildFenceLine(14, -14, 14, 0);
  }

  /**
   * Mountain Perimeter:
   * Replaces any rectangular wall with towering snowy rock cliffs and dense alpine forests!
   */
  private buildMountainPerimeter() {
    const mountainRockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const mountainSnowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

    const perimeterRadius = WORLD_SIZE * 0.48;
    const numMountainPeaks = 28;

    for (let i = 0; i < numMountainPeaks; i++) {
      const angle = (i / numMountainPeaks) * Math.PI * 2;
      const r = perimeterRadius + (Math.sin(i * 3) * 4);
      const mx = Math.cos(angle) * r;
      const mz = Math.sin(angle) * r;

      const peakHeight = 14 + Math.sin(i * 5) * 6;
      const peakBase = 8 + Math.cos(i * 2) * 3;

      const peakGroup = new THREE.Group();
      peakGroup.position.set(mx, 0, mz);

      // Rock base
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(peakBase, peakHeight, 6),
        mountainRockMat
      );
      rock.position.y = peakHeight * 0.5;
      rock.castShadow = true;
      rock.receiveShadow = true;
      peakGroup.add(rock);

      // Snow cap
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(peakBase * 0.75, peakHeight * 0.45, 6),
        mountainSnowMat
      );
      snowCap.position.y = peakHeight * 0.75;
      snowCap.castShadow = true;
      peakGroup.add(snowCap);

      this.group.add(peakGroup);

      // Mountain collision barrier
      this.obstacles.push({
        x: mx,
        z: mz,
        radius: peakBase * 0.8,
        type: 'rock'
      });
    }

    // Dense outer pine grove rim
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      const r = perimeterRadius - 4 + Math.random() * 3;
      this.buildPineTree(Math.cos(angle) * r, Math.sin(angle) * r, 1.2 + Math.random() * 0.5);
    }
  }

  /**
   * Set dynamic weather intensity (flurry, steady, blizzard)
   */
  public setWeather(intensity: WeatherIntensity) {
    this.currentWeather = intensity;
    if (intensity === 'flurry') {
      this.targetSnowCount = 900;
      this.targetSpeedMultiplier = 0.85;
      this.targetWindGust = 0.08;
      this.targetParticleSize = 0.22;
      this.targetOpacity = 0.65;
    } else if (intensity === 'steady') {
      this.targetSnowCount = 1900;
      this.targetSpeedMultiplier = 1.15;
      this.targetWindGust = 0.22;
      this.targetParticleSize = 0.28;
      this.targetOpacity = 0.82;
    } else {
      // Whiteout Blizzard
      this.targetSnowCount = 3600;
      this.targetSpeedMultiplier = 1.85;
      this.targetWindGust = 0.65;
      this.targetParticleSize = 0.38;
      this.targetOpacity = 0.95;
    }
  }

  /**
   * Update falling snow flurries with dynamic density, wind gusts, and fall speeds
   */
  public update(dt: number) {
    // Smoothly transition active particle density without GPU stalls
    this.activeSnowCount = THREE.MathUtils.damp(this.activeSnowCount, this.targetSnowCount, 2.5, dt);
    const currentCount = Math.floor(this.activeSnowCount);
    this.snowGeo.setDrawRange(0, currentCount);

    // Smoothly transition speed, wind gust, size and opacity
    this.currentSpeedMultiplier = THREE.MathUtils.damp(this.currentSpeedMultiplier, this.targetSpeedMultiplier, 2.0, dt);
    this.currentWindGust = THREE.MathUtils.damp(this.currentWindGust, this.targetWindGust, 2.0, dt);
    this.snowMat.size = THREE.MathUtils.damp(this.snowMat.size, this.targetParticleSize, 2.0, dt);
    this.snowMat.opacity = THREE.MathUtils.damp(this.snowMat.opacity, this.targetOpacity, 2.0, dt);

    const positions = this.snowGeo.attributes.position.array as Float32Array;
    const speeds = this.snowGeo.attributes.speed.array as Float32Array;

    const time = performance.now() * 0.001;

    for (let i = 0; i < currentCount; i++) {
      positions[i * 3 + 1] -= speeds[i] * this.currentSpeedMultiplier * dt;
      // Dynamic wind drift + swirling gusts
      positions[i * 3] += (Math.sin(positions[i * 3 + 1] * 0.25 + time * 1.5) * 0.12 + this.currentWindGust) * dt;
      positions[i * 3 + 2] += (Math.cos(positions[i * 3 + 1] * 0.2 + time) * 0.08 + this.currentWindGust * 0.3) * dt;

      // Wrap around top
      if (positions[i * 3 + 1] < 0.2) {
        positions[i * 3 + 1] = 27;
        positions[i * 3] = (Math.random() - 0.5) * (WORLD_SIZE * 1.3);
        positions[i * 3 + 2] = (Math.random() - 0.5) * (WORLD_SIZE * 1.3);
      }
    }

    this.snowGeo.attributes.position.needsUpdate = true;
  }

  /**
   * Adjust streetlight intensities based on time of day
   */
  public setTimeOfDay(mood: TimeOfDay) {
    const intensity = mood === 'twilight' ? 2.2 : mood === 'sunset' ? 1.4 : 0.2;
    this.streetLights.forEach((light) => {
      light.intensity = intensity;
    });
  }
}
