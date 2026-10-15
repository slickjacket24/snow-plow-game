import * as THREE from 'three';
import { UpgradesState, PaintColorId } from '../types';
import { PAINT_COLORS } from './constants';

export class PlowVehicle {
  public group: THREE.Group;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  public rotationY: number = 0;
  public speed: number = 0;
  public steeringAngle: number = 0;

  // Visual parts
  private bodyMesh: THREE.Mesh | null = null;
  private bladeGroup: THREE.Group;
  private wheels: THREE.Mesh[] = [];
  private beaconLight: THREE.PointLight | null = null;
  private beaconMesh: THREE.Mesh | null = null;
  private headlightLeft: THREE.SpotLight | null = null;
  private headlightRight: THREE.SpotLight | null = null;
  private spreaderMesh: THREE.Mesh | null = null;
  private exhaustEmitter: THREE.Vector3 = new THREE.Vector3();
  private underglowLight: THREE.PointLight | null = null;
  private underglowMesh: THREE.Mesh | null = null;

  // Suspension & tilt
  private pitchTilt: number = 0;
  private rollTilt: number = 0;

  // Upgrades
  private upgrades: UpgradesState;
  public bladeWidth: number = 2.2;
  public maxSpeed: number = 18;
  public acceleration: number = 24;
  public handlingGrip: number = 0.88;
  public weatherTractionModifier: number = 1.0;
  public isBoosting: boolean = false;

  public setWeatherTraction(modifier: number) {
    this.weatherTractionModifier = modifier;
  }

  constructor(initialUpgrades: UpgradesState) {
    this.upgrades = initialUpgrades;
    this.group = new THREE.Group();
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.bladeGroup = new THREE.Group();

    this.applyUpgradesConfig(this.upgrades);
    this.buildVehicleModel();
  }

  public applyUpgradesConfig(upgrades: UpgradesState) {
    this.upgrades = upgrades;

    // Blade width
    if (upgrades.bladeTier === 0) this.bladeWidth = 2.2;
    else if (upgrades.bladeTier === 1) this.bladeWidth = 3.2;
    else this.bladeWidth = 4.4;

    // Engine speed
    if (upgrades.engineTier === 0) {
      this.maxSpeed = 16;
      this.acceleration = 22;
    } else if (upgrades.engineTier === 1) {
      this.maxSpeed = 21;
      this.acceleration = 28;
    } else {
      this.maxSpeed = 26;
      this.acceleration = 36;
    }

    // Traction
    if (upgrades.tractionTier === 0) this.handlingGrip = 0.84;
    else if (upgrades.tractionTier === 1) this.handlingGrip = 0.92;
    else this.handlingGrip = 0.97;

    // Rebuild blade geometry if blade tier or paint changed
    this.updateMaterialsAndBlade();
  }

  private getPaintColors(): { main: THREE.Color; blade: THREE.Color } {
    const config = PAINT_COLORS.find(c => c.id === this.upgrades.paintColor) || PAINT_COLORS[0];
    return {
      main: new THREE.Color(config.hex),
      blade: new THREE.Color(config.bladeHex)
    };
  }

  private buildVehicleModel() {
    // Clear previous children if any
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.wheels = [];

    const { main: mainColor, blade: bladeColor } = this.getPaintColors();

    // 1. Chassis Frame (Dark rugged steel)
    const chassisGeo = new THREE.BoxGeometry(1.6, 0.45, 3.4);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.8,
      metalness: 0.5
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.group.add(chassis);

    // 2. Main Cabin Body (Cozy truck cab)
    const cabGeo = new THREE.BoxGeometry(1.5, 1.1, 1.8);
    const cabMat = new THREE.MeshStandardMaterial({
      color: mainColor,
      roughness: 0.35,
      metalness: 0.45
    });
    this.bodyMesh = new THREE.Mesh(cabGeo, cabMat);
    this.bodyMesh.position.set(0, 1.25, 0.3);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.group.add(this.bodyMesh);

    // 3. Engine Hood (Front slope)
    const hoodGeo = new THREE.BoxGeometry(1.45, 0.65, 1.1);
    const hood = new THREE.Mesh(hoodGeo, cabMat);
    hood.position.set(0, 0.95, 1.6);
    hood.castShadow = true;
    this.group.add(hood);

    // 4. Cabin Windshield & Windows
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.1,
      metalness: 0.85
    });
    // Front windshield
    const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.55, 0.08), glassMat);
    frontWindshield.position.set(0, 1.45, 1.22);
    frontWindshield.rotation.x = -0.15;
    this.group.add(frontWindshield);

    // Side windows
    const sideGlassGeo = new THREE.BoxGeometry(0.06, 0.45, 0.85);
    const leftWindow = new THREE.Mesh(sideGlassGeo, glassMat);
    leftWindow.position.set(-0.76, 1.42, 0.3);
    const rightWindow = new THREE.Mesh(sideGlassGeo, glassMat);
    rightWindow.position.set(0.76, 1.42, 0.3);
    this.group.add(leftWindow, rightWindow);

    // 5. Emergency Amber Beacon Bar on Roof
    const beaconBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.12, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 })
    );
    beaconBase.position.set(0, 1.85, 0.3);
    this.group.add(beaconBase);

    const beaconGeo = new THREE.BoxGeometry(0.65, 0.15, 0.18);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.2
    });
    this.beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    this.beaconMesh.position.set(0, 1.95, 0.3);
    this.group.add(this.beaconMesh);

    this.beaconLight = new THREE.PointLight(0xf59e0b, 1.2, 8);
    this.beaconLight.position.set(0, 2.2, 0.3);
    this.group.add(this.beaconLight);

    // 6. Rugged Heavy Wheels (4 wheels)
    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.38, 18);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.85,
      metalness: 0.2
    });
    const hubcapMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.3,
      metalness: 0.8
    });

    const wheelPositions = [
      { x: -0.9, y: 0.48, z: 1.3, isFront: true },  // Front Left
      { x: 0.9, y: 0.48, z: 1.3, isFront: true },   // Front Right
      { x: -0.9, y: 0.48, z: -1.1, isFront: false }, // Rear Left
      { x: 0.9, y: 0.48, z: -1.1, isFront: false }   // Rear Right
    ];

    wheelPositions.forEach((pos) => {
      const wheelMount = new THREE.Group();
      wheelMount.position.set(pos.x, pos.y, pos.z);

      const tire = new THREE.Mesh(wheelGeo, wheelMat);
      tire.castShadow = true;
      wheelMount.add(tire);

      // Silver Hubcap
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.4, 12),
        hubcapMat
      );
      hub.rotation.z = Math.PI / 2;
      wheelMount.add(hub);

      this.group.add(wheelMount);
      this.wheels.push(tire); // Track for rotation
    });

    // 7. Exhaust Stack (Smoking pipe)
    const exhaustGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 10);
    const exhaustMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.8,
      roughness: 0.4
    });
    const exhaust = new THREE.Mesh(exhaustGeo, exhaustMat);
    exhaust.position.set(0.72, 1.8, -0.6);
    this.group.add(exhaust);

    // Tip curve
    const exhaustTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10),
      exhaustMat
    );
    exhaustTip.position.set(0.72, 2.45, -0.68);
    exhaustTip.rotation.x = -0.4;
    this.group.add(exhaustTip);
    this.exhaustEmitter.set(0.72, 2.55, -0.75);

    // 8. Front Headlights with Light Cones
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 1.0
    });
    const lampGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12);
    lampGeo.rotateX(Math.PI / 2);

    const leftLamp = new THREE.Mesh(lampGeo, headlightMat);
    leftLamp.position.set(-0.55, 0.95, 2.15);
    const rightLamp = new THREE.Mesh(lampGeo, headlightMat);
    rightLamp.position.set(0.55, 0.95, 2.15);
    this.group.add(leftLamp, rightLamp);

    // Headlight SpotLights
    this.headlightLeft = new THREE.SpotLight(0xfffbeb, 4, 18, Math.PI / 5, 0.5, 1);
    this.headlightLeft.position.set(-0.55, 0.95, 2.2);
    this.headlightLeft.target.position.set(-0.55, 0, 10);
    this.group.add(this.headlightLeft);
    this.group.add(this.headlightLeft.target);

    this.headlightRight = new THREE.SpotLight(0xfffbeb, 4, 18, Math.PI / 5, 0.5, 1);
    this.headlightRight.position.set(0.55, 0.95, 2.2);
    this.headlightRight.target.position.set(0.55, 0, 10);
    this.group.add(this.headlightRight);
    this.group.add(this.headlightRight.target);

    // 9. Rear Salt Spreader / Hopper
    this.buildRearSpreader();

    // 10. Front Plow Blade (Hydraulic & Dynamic width)
    this.group.add(this.bladeGroup);
    this.buildBladeModel(bladeColor);

    // Add soft contact shadow plane beneath truck to ground it
    const contactShadowGeo = new THREE.PlaneGeometry(2.4, 4.4);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050e18,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.03;
    this.group.add(contactShadow);

    // Neon Undercarriage Glow (Cosmetic Gacha Unlock)
    this.setupUnderglow();
  }

  private setupUnderglow() {
    const underglowId = this.upgrades.underglow || 'none';
    if (underglowId === 'none') return;

    let glowColorHex = 0x06b6d4;
    if (underglowId === 'amber') glowColorHex = 0xf59e0b;
    else if (underglowId === 'magenta') glowColorHex = 0xd946ef;
    else if (underglowId === 'emerald') glowColorHex = 0x10b981;
    else if (underglowId === 'whiteout') glowColorHex = 0xf8fafc;
    else if (underglowId === 'solar_gold') glowColorHex = 0xfbbf24;
    else if (underglowId === 'aurora') glowColorHex = 0xa855f7;

    const underglowGeo = new THREE.PlaneGeometry(2.2, 3.8);
    const underglowMat = new THREE.MeshBasicMaterial({
      color: glowColorHex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.underglowMesh = new THREE.Mesh(underglowGeo, underglowMat);
    this.underglowMesh.rotation.x = -Math.PI / 2;
    this.underglowMesh.position.y = 0.06;
    this.group.add(this.underglowMesh);

    this.underglowLight = new THREE.PointLight(glowColorHex, 2.5, 6);
    this.underglowLight.position.set(0, 0.25, 0);
    this.group.add(this.underglowLight);
  }

  private buildRearSpreader() {
    if (this.upgrades.spreaderTier === 0) return;

    const hopperGeo = new THREE.BoxGeometry(1.3, 0.85, 0.9);
    const hopperMat = new THREE.MeshStandardMaterial({
      color: 0x374151,
      metalness: 0.5,
      roughness: 0.6
    });
    const hopper = new THREE.Mesh(hopperGeo, hopperMat);
    hopper.position.set(0, 1.1, -1.35);
    hopper.castShadow = true;
    this.group.add(hopper);

    // Spinner disc
    const discGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 12);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      metalness: 0.8,
      roughness: 0.3
    });
    this.spreaderMesh = new THREE.Mesh(discGeo, discMat);
    this.spreaderMesh.position.set(0, 0.5, -1.7);
    this.group.add(this.spreaderMesh);
  }

  private buildBladeModel(bladeColor: THREE.Color) {
    while (this.bladeGroup.children.length > 0) {
      this.bladeGroup.remove(this.bladeGroup.children[0]);
    }

    const tier = this.upgrades.bladeTier;
    const width = this.bladeWidth;

    // Hydraulic Pistons connecting chassis to blade
    const pistonMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.85,
      roughness: 0.2
    });
    const leftPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), pistonMat);
    leftPiston.rotation.x = Math.PI / 3;
    leftPiston.position.set(-0.45, 0.55, 1.95);
    const rightPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), pistonMat);
    rightPiston.rotation.x = Math.PI / 3;
    rightPiston.position.set(0.45, 0.55, 1.95);
    this.bladeGroup.add(leftPiston, rightPiston);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: bladeColor,
      roughness: 0.3,
      metalness: 0.65
    });
    const wearEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.3
    });

    if (tier === 0) {
      // Standard Wedge Blade
      const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.65, 0.18), bladeMat);
      bladeMesh.position.set(0, 0.45, 2.35);
      bladeMesh.castShadow = true;
      this.bladeGroup.add(bladeMesh);

      // Rubber wear edge at bottom
      const wear = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.22), wearEdgeMat);
      wear.position.set(0, 0.15, 2.35);
      this.bladeGroup.add(wear);
    } else if (tier === 1) {
      // V-Plow Blade (Two angled wings meeting in center prow)
      const halfW = width * 0.52;
      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(halfW, 0.75, 0.18), bladeMat);
      leftWing.position.set(-halfW * 0.45, 0.48, 2.25);
      leftWing.rotation.y = 0.35;
      leftWing.castShadow = true;

      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(halfW, 0.75, 0.18), bladeMat);
      rightWing.position.set(halfW * 0.45, 0.48, 2.25);
      rightWing.rotation.y = -0.35;
      rightWing.castShadow = true;

      this.bladeGroup.add(leftWing, rightWing);

      // Center wedge joiner
      const centerProw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.25), wearEdgeMat);
      centerProw.position.set(0, 0.48, 2.45);
      this.bladeGroup.add(centerProw);
    } else {
      // Tier 2: Heavy Highway Wing Blade with warning stripes & side wing flares
      const centerBlade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.75, 0.85, 0.2), bladeMat);
      centerBlade.position.set(0, 0.52, 2.38);
      centerBlade.castShadow = true;
      this.bladeGroup.add(centerBlade);

      // Left flare wing
      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.25, 0.95, 0.18), bladeMat);
      leftWing.position.set(-width * 0.45, 0.55, 2.2);
      leftWing.rotation.y = 0.5;
      leftWing.castShadow = true;

      // Right flare wing
      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.25, 0.95, 0.18), bladeMat);
      rightWing.position.set(width * 0.45, 0.55, 2.2);
      rightWing.rotation.y = -0.5;
      rightWing.castShadow = true;

      this.bladeGroup.add(leftWing, rightWing);

      // Hazard warning edge
      const hazardEdge = new THREE.Mesh(new THREE.BoxGeometry(width * 1.05, 0.12, 0.24), wearEdgeMat);
      hazardEdge.position.set(0, 0.16, 2.38);
      this.bladeGroup.add(hazardEdge);
    }
  }

  public updateMaterialsAndBlade() {
    const { main, blade } = this.getPaintColors();
    if (this.bodyMesh) {
      (this.bodyMesh.material as THREE.MeshStandardMaterial).color = main;
    }
    this.buildBladeModel(blade);
  }

  /**
   * Physics step with smooth damping, steering, drift, and acceleration
   */
  public update(
    dt: number,
    inputs: { throttle: number; steer: number; handbrake: boolean; boost: boolean },
    isPlowingSnow: boolean
  ) {
    this.isBoosting = inputs.boost;

    // Beacon rotation and pulsing
    if (this.beaconLight && this.beaconMesh) {
      const time = performance.now() * 0.006;
      const pulse = 0.8 + 0.4 * Math.sin(time * 3);
      (this.beaconMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
      this.beaconLight.intensity = pulse * 1.5;
    }

    // Spreader disk spinning
    if (this.spreaderMesh && Math.abs(this.speed) > 0.5) {
      this.spreaderMesh.rotation.y += dt * 15;
    }

    // Acceleration & Braking
    const boostMultiplier = this.isBoosting ? 1.6 : 1.0;
    const effectiveMaxSpeed = this.maxSpeed * boostMultiplier;
    const effectiveAccel = this.acceleration * boostMultiplier;

    // Resistance from pushing snow
    const snowDrag = isPlowingSnow ? 0.88 : 1.0;
    const effectiveTraction = this.handlingGrip * this.weatherTractionModifier;

    if (inputs.throttle !== 0) {
      this.speed += inputs.throttle * effectiveAccel * dt * snowDrag;
      this.speed = THREE.MathUtils.clamp(this.speed, -this.maxSpeed * 0.4, effectiveMaxSpeed);
    } else {
      // Natural rolling resistance (extended stopping distance during icy blizzard conditions)
      const friction = (inputs.handbrake ? 8.0 : 4.0) * (0.65 + 0.35 * this.weatherTractionModifier);
      this.speed = THREE.MathUtils.damp(this.speed, 0, friction, dt);
    }

    // Steering with speed sensitivity
    const speedFactor = Math.min(1.0, Math.abs(this.speed) / 6.0);
    const steerSpeed = 3.2 * (0.8 + 0.2 * this.weatherTractionModifier);
    this.steeringAngle = THREE.MathUtils.damp(
      this.steeringAngle,
      inputs.steer * 0.55 * (this.speed < -0.1 ? -1 : 1),
      steerSpeed,
      dt
    );

    // Apply rotation based on steering and speed with effective weather traction
    if (Math.abs(this.speed) > 0.05) {
      const turnRate = (this.speed / 2.6) * Math.tan(this.steeringAngle);
      this.rotationY += turnRate * dt * effectiveTraction;
    }

    // Forward direction vector
    const forwardX = Math.sin(this.rotationY);
    const forwardZ = Math.cos(this.rotationY);

    // Lateral drift calculation with weather modifier
    const forwardVec = new THREE.Vector2(forwardX, forwardZ);
    const vel2D = new THREE.Vector2(this.velocity.x, this.velocity.z);

    const targetVelX = forwardX * this.speed;
    const targetVelZ = forwardZ * this.speed;

    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVelX, 10 * effectiveTraction, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVelZ, 10 * effectiveTraction, dt);

    // Update position
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    // Update 3D Group transform
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotationY;

    // Wheels rotation
    const wheelRotDelta = (this.speed * dt) / 0.48;
    this.wheels.forEach((wheel) => {
      wheel.rotation.x += wheelRotDelta;
    });

    // Suspension tilt (roll & pitch)
    const targetPitch = (inputs.throttle * 0.04) - (this.speed * 0.002);
    const targetRoll = -this.steeringAngle * Math.min(1.0, Math.abs(this.speed) / 10) * 0.08;
    this.pitchTilt = THREE.MathUtils.damp(this.pitchTilt, targetPitch, 8, dt);
    this.rollTilt = THREE.MathUtils.damp(this.rollTilt, targetRoll, 8, dt);

    this.group.rotation.x = this.pitchTilt;
    this.group.rotation.z = this.rollTilt;
  }

  /**
   * Get world position of the plow blade center
   */
  public getBladeCenter(): THREE.Vector3 {
    const forward = new THREE.Vector3(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    return this.position.clone().add(forward.multiplyScalar(2.35));
  }

  /**
   * Get world position of the blade left wing tip
   */
  public getBladeLeft(): THREE.Vector3 {
    const forward = new THREE.Vector3(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    const right = new THREE.Vector3(Math.cos(this.rotationY), 0, -Math.sin(this.rotationY));
    return this.position.clone()
      .add(forward.clone().multiplyScalar(2.25))
      .add(right.clone().multiplyScalar(-this.bladeWidth * 0.5));
  }

  /**
   * Get world position of the blade right wing tip
   */
  public getBladeRight(): THREE.Vector3 {
    const forward = new THREE.Vector3(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    const right = new THREE.Vector3(Math.cos(this.rotationY), 0, -Math.sin(this.rotationY));
    return this.position.clone()
      .add(forward.clone().multiplyScalar(2.25))
      .add(right.clone().multiplyScalar(this.bladeWidth * 0.5));
  }

  /**
   * Get exhaust emitter world position for smoke particles
   */
  public getExhaustWorldPos(): THREE.Vector3 {
    const pos = this.exhaustEmitter.clone();
    pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotationY);
    return pos.add(this.position);
  }
}
