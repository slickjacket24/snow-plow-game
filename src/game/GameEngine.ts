import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GamePhase, MissionConfig, UpgradesState, PlayerStats, ComboState, TimeOfDay, ActiveAdvantages, WeatherIntensity } from '../types';
import { MISSIONS, UPGRADE_CATEGORIES, WEATHER_CONDITIONS } from './constants';
import { PlowVehicle } from './PlowVehicle';
import { SnowSystem, HiddenTreasure } from './SnowSystem';
import { WorldBuilder } from './WorldBuilder';
import { synthAudio } from '../audio/SynthAudio';
import { saveDailyRecord } from './dailyChallenge';
import { evaluateAchievements, loadAchievementsState } from './achievements';
import { AchievementDef } from '../types';

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  opacity: number;
  color: string;
}

export class GameEngine {
  private container: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Scene Components
  public vehicle: PlowVehicle;
  public snowSystem: SnowSystem;
  public world: WorldBuilder;

  // Lights & Environment
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private ambientLight: THREE.AmbientLight;

  // Input state
  private keysHeld: Record<string, boolean> = {};
  public touchInputs = { throttle: 0, steer: 0, boost: false, handbrake: false };

  // Game Loop
  private animFrameId: number | null = null;
  private lastTime: number = 0;
  private clock: THREE.Clock = new THREE.Clock();
  public phase: GamePhase = 'title';

  // Mission & Player State
  public currentMission: MissionConfig = MISSIONS[0];
  public upgrades: UpgradesState;
  public stats: PlayerStats;
  public combo: ComboState;
  public timeOfDay: TimeOfDay = 'morning';

  // Camera Shake & Hitstop
  private cameraShakeIntensity: number = 0;
  private hitstopTimer: number = 0;

  // UI Callback listeners (stored in ref/function pointers to avoid React re-renders)
  public onStatsChange?: (stats: PlayerStats, combo: ComboState) => void;
  public onMissionVictory?: (stats: PlayerStats) => void;
  public onMissionTimeUp?: (stats: PlayerStats) => void;
  public onFloatingText?: (text: FloatingText) => void;
  public onAchievementUnlocked?: (achievement: AchievementDef) => void;

  // Achievement state
  public achievementsState = loadAchievementsState();
  private continuousBoostDuration: number = 0;

  // Floating text counter
  private nextTextId: number = 0;

  // In-Game Active Advantages / Boosters
  public advantages: ActiveAdvantages = {
    doubleScoreTimer: 0,
    comboFreezeTimer: 0,
    overchargeBoostTimer: 0,
    relicRadarActive: false
  };

  // Dynamic Weather System State
  public weatherIntensity: WeatherIntensity = 'steady';
  private weatherTimer: number = 0;
  private weatherCycleDuration: number = 28;
  private weatherSequence: WeatherIntensity[] = ['steady', 'blizzard', 'steady', 'flurry'];
  private weatherSequenceIndex: number = 0;

  // Camera settings
  private cameraDist: number = 24;
  private cameraTarget: THREE.Vector3 = new THREE.Vector3();
  private titleOrbitAngle: number = 0;

  constructor(container: HTMLDivElement, initialUpgrades: UpgradesState) {
    this.container = container;
    this.upgrades = initialUpgrades;

    const savedHighScore = parseInt(localStorage.getItem('frostplow_alltime_highscore') || '0', 10) || 0;

    this.stats = {
      score: 0,
      highScore: savedHighScore,
      coins: 160, // starting pocket money
      snowCleared: 0,
      totalSnow: 1000,
      percentCleared: 0,
      topCombo: 1.0,
      boostFuel: 100,
      maxBoostFuel: 100,
      isBoosting: false,
      speed: 0,
      timeElapsed: 0,
      relicsFound: 0,
      totalRelics: 16,
      isDaily: false,
      dailyMultiplier: 1.0
    };

    this.combo = {
      multiplier: 1.0,
      streakTimer: 0,
      streakCount: 0,
      hyperMode: false,
      level: 1
    };

    // 1. Scene Setup
    this.scene = new THREE.Scene();
    this.applyAtmosphereMood(this.timeOfDay);

    // 2. Camera Setup (Cozy Isometric 3D Perspective)
    const aspect = container.clientWidth / (container.clientHeight || 1);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 300);
    this.camera.position.set(24, 28, 24);
    this.camera.lookAt(0, 0, 0);

    // 3. Renderer Setup (PBR, sRGB, Soft Shadows)
    const isHeadless = navigator.webdriver || /HeadlessChrome/i.test(navigator.userAgent);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(isHeadless ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !isHeadless;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 4. Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.7);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    this.dirLight.position.set(35, 45, 25);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 120;
    const shadowSize = 35;
    this.dirLight.shadow.camera.left = -shadowSize;
    this.dirLight.shadow.camera.right = shadowSize;
    this.dirLight.shadow.camera.top = shadowSize;
    this.dirLight.shadow.camera.bottom = -shadowSize;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    // 6. Subsystems
    this.world = new WorldBuilder();
    this.scene.add(this.world.group);

    this.snowSystem = new SnowSystem();
    this.scene.add(this.snowSystem.group);

    this.vehicle = new PlowVehicle(this.upgrades);
    this.scene.add(this.vehicle.group);

    // 7. Inputs & Listeners
    this.bindEvents();

    // 8. Pre-warm shaders
    this.renderer.compile(this.scene, this.camera);

    // 9. Start Loop
    this.clock.start();
    this.lastTime = performance.now();
    this.tick();
  }

  private applyAtmosphereMood(mood: TimeOfDay) {
    this.timeOfDay = mood;
    if (mood === 'morning') {
      const fogColor = new THREE.Color(0xdbeafe);
      this.scene.background = fogColor;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.012);
      if (this.dirLight) {
        this.dirLight.color.setHex(0xfff7ed);
        this.dirLight.intensity = 1.4;
      }
      if (this.hemiLight) this.hemiLight.intensity = 0.7;
    } else if (mood === 'sunset') {
      const fogColor = new THREE.Color(0xfbcfe8);
      this.scene.background = fogColor;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.014);
      if (this.dirLight) {
        this.dirLight.color.setHex(0xfb923c);
        this.dirLight.intensity = 1.5;
      }
      if (this.hemiLight) this.hemiLight.intensity = 0.6;
    } else {
      // Twilight
      const fogColor = new THREE.Color(0x0f172a);
      this.scene.background = fogColor;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.018);
      if (this.dirLight) {
        this.dirLight.color.setHex(0x60a5fa);
        this.dirLight.intensity = 0.4;
      }
      if (this.hemiLight) this.hemiLight.intensity = 0.4;
    }

    if (this.world) {
      this.world.setTimeOfDay(mood);
    }
  }

  public setTimeOfDayMood(mood: TimeOfDay) {
    this.applyAtmosphereMood(mood);
  }

  public applyUpgrades(newUpgrades: UpgradesState) {
    this.upgrades = newUpgrades;
    this.vehicle.applyUpgradesConfig(newUpgrades);

    // Update boost capacity
    if (newUpgrades.boostTier === 0) this.stats.maxBoostFuel = 100;
    else if (newUpgrades.boostTier === 1) this.stats.maxBoostFuel = 150;
    else this.stats.maxBoostFuel = 200;
  }

  public startMission(mission: MissionConfig) {
    this.currentMission = mission;
    this.phase = 'playing';

    // Reset vehicle to start position
    this.vehicle.position.set(0, 0, 0);
    this.vehicle.velocity.set(0, 0, 0);
    this.vehicle.rotationY = 0;
    this.vehicle.speed = 0;

    // Reset stats
    this.stats.score = 0;
    this.stats.snowCleared = 0;
    this.stats.percentCleared = 0;
    this.stats.timeElapsed = 0;
    this.stats.boostFuel = this.stats.maxBoostFuel;
    this.stats.relicsFound = 0;

    // Reset combo
    this.combo = {
      multiplier: 1.0,
      streakTimer: 0,
      streakCount: 0,
      hyperMode: false,
      level: 1
    };

    // Rebuild world for daily challenge or standard mission
    if (mission.isDaily && mission.seed !== undefined) {
      this.world.rebuildForSeed(mission.seed);
      this.snowSystem.resetSnow(0.95, mission.seed);
      this.stats.isDaily = true;
      this.stats.dailyMultiplier = mission.dailyMultiplier || 2.5;
      if (mission.dailyTheme) {
        this.setTimeOfDayMood(mission.dailyTheme as TimeOfDay);
      }
    } else {
      this.world.rebuildForSeed(null);
      const ratio = mission.id === 'alpine_summit' ? 0.98 : mission.id === 'cottage_pass' ? 0.92 : 0.88;
      this.snowSystem.resetSnow(ratio);
      this.stats.isDaily = false;
      this.stats.dailyMultiplier = 1.0;
    }

    this.stats.totalRelics = this.snowSystem.treasures.length;

    // Initialize Weather according to mission
    const initialWeather: WeatherIntensity =
      mission.id === 'alpine_summit' ? 'blizzard' : mission.id === 'town_square' ? 'flurry' : 'steady';
    this.weatherTimer = 0;
    this.weatherCycleDuration = 25 + Math.random() * 15;
    this.weatherSequenceIndex = this.weatherSequence.indexOf(initialWeather);
    if (this.weatherSequenceIndex < 0) this.weatherSequenceIndex = 0;
    this.setWeatherState(initialWeather, false);

    synthAudio.ensureRunning();
  }

  public activateAdvantage(type: keyof ActiveAdvantages, duration: number) {
    if (type === 'relicRadarActive') {
      this.advantages.relicRadarActive = true;
    } else {
      this.advantages[type] = duration;
    }
    synthAudio.playUpgrade();
  }

  public resetCurrentShift() {
    this.startMission(this.currentMission);
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keysHeld[e.code] = true;

    // Start on Space or Enter if in title screen
    if (this.phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      this.startMission(this.currentMission);
      return;
    }

    // Toggle pause on Escape
    if (e.code === 'Escape') {
      if (this.phase === 'playing') this.phase = 'paused';
      else if (this.phase === 'paused') this.phase = 'playing';
    }

    // Quick reset truck on R key if flipped or stuck
    if (e.code === 'KeyR' && this.phase === 'playing') {
      this.vehicle.position.y = 0.5;
      this.vehicle.rotationY = 0;
      this.vehicle.speed = 0;
      this.vehicle.velocity.set(0, 0, 0);
      this.triggerFloatingText('Truck Repositioned!', '#38bdf8');
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld[e.code] = false;
  };

  private handleBlur = () => {
    this.keysHeld = {};
    this.touchInputs = { throttle: 0, steer: 0, boost: false, handbrake: false };
  };

  private handleResize = () => {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / (h || 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public setTouchInputs(throttle: number, steer: number, boost: boolean, handbrake: boolean) {
    this.touchInputs = { throttle, steer, boost, handbrake };
  }

  /**
   * Main Simulation Loop
   */
  private tick = () => {
    this.animFrameId = requestAnimationFrame(this.tick);

    const rawDt = this.clock.getDelta();
    // Clamp frame delta time to prevent physics explosions on background tab
    const dt = Math.min(rawDt, 0.05);

    // Hitstop freeze handling
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.phase === 'title') {
      this.updateTitleScreen(dt);
    } else if (this.phase === 'playing') {
      const clockDt = Math.min(rawDt, 1.0);
      this.updateSimulation(dt, clockDt);
    }

    this.renderer.render(this.scene, this.camera);
  };

  /**
   * Cinematic orbit pan on title screen
   */
  private updateTitleScreen(dt: number) {
    this.titleOrbitAngle += dt * 0.18;
    const r = 28;
    const camX = Math.cos(this.titleOrbitAngle) * r;
    const camZ = Math.sin(this.titleOrbitAngle) * r;

    this.camera.position.set(camX, 18, camZ);
    this.camera.lookAt(0, 1.2, 0);

    this.world.update(dt);
    this.snowSystem.update(dt);
    synthAudio.updateEngine(0, false, false);
  }

  /**
   * Active Game Simulation
   */
  private updateSimulation(dt: number, clockDt: number = dt) {
    this.stats.timeElapsed += clockDt;

    // 0. Update Active Advantage Timers
    if (this.advantages.doubleScoreTimer > 0) {
      this.advantages.doubleScoreTimer = Math.max(0, this.advantages.doubleScoreTimer - dt);
    }
    if (this.advantages.comboFreezeTimer > 0) {
      this.advantages.comboFreezeTimer = Math.max(0, this.advantages.comboFreezeTimer - dt);
      // Keep streak timer locked to maximum so combo never decays!
      this.combo.streakTimer = 2.4;
    }
    if (this.advantages.overchargeBoostTimer > 0) {
      this.advantages.overchargeBoostTimer = Math.max(0, this.advantages.overchargeBoostTimer - dt);
      // Infinite boost
      this.stats.boostFuel = this.stats.maxBoostFuel;
    }

    // 0.5. Update Dynamic Weather Shifts & Traction Modifiers
    this.updateWeather(dt);

    // 1. Gather Controls (Keyboard + Touch inputs)
    let throttle = 0;
    if (this.keysHeld['KeyW'] || this.keysHeld['ArrowUp']) throttle += 1.0;
    if (this.keysHeld['KeyS'] || this.keysHeld['ArrowDown']) throttle -= 0.8;
    if (this.touchInputs.throttle !== 0) throttle = this.touchInputs.throttle;

    let steer = 0;
    if (this.keysHeld['KeyA'] || this.keysHeld['ArrowLeft']) steer += 1.0;
    if (this.keysHeld['KeyD'] || this.keysHeld['ArrowRight']) steer -= 1.0;
    if (this.touchInputs.steer !== 0) steer = this.touchInputs.steer;

    const handbrake = !!this.keysHeld['ShiftLeft'] || this.touchInputs.handbrake;
    let boost = (!!this.keysHeld['Space'] || this.touchInputs.boost) && (this.stats.boostFuel > 5 || this.advantages.overchargeBoostTimer > 0);

    // Boost fuel management
    if (boost) {
      this.continuousBoostDuration += dt;
      if (this.advantages.overchargeBoostTimer <= 0) {
        this.stats.boostFuel = Math.max(0, this.stats.boostFuel - dt * 38);
        if (this.stats.boostFuel <= 0) boost = false;
      }
      if (Math.random() > 0.4) synthAudio.playBoost();
    } else {
      this.continuousBoostDuration = 0;
      // Natural boost recharge
      const rechargeRate = this.upgrades.boostTier === 2 ? 22 : this.upgrades.boostTier === 1 ? 16 : 10;
      this.stats.boostFuel = Math.min(this.stats.maxBoostFuel, this.stats.boostFuel + dt * rechargeRate);
    }
    this.stats.isBoosting = boost;

    // 2. Physics & Vehicle Update
    const isPlowing = this.combo.streakTimer > 0;
    this.vehicle.update(dt, { throttle, steer, handbrake, boost }, isPlowing);
    this.stats.speed = Math.abs(this.vehicle.speed);

    // Sound engine modulation
    const normSpeed = Math.min(1.0, this.stats.speed / this.vehicle.maxSpeed);
    synthAudio.updateEngine(normSpeed, throttle > 0, isPlowing);

    // Exhaust smoke puffs
    if (throttle > 0 || boost) {
      this.snowSystem.emitExhaustSmoke(this.vehicle.getExhaustWorldPos(), this.vehicle.speed);
    }

    // 3. Obstacle Collisions
    this.checkCollisions();

    // 4. Snow Clearing & Plowing
    const bladeLeft = this.vehicle.getBladeLeft();
    const bladeRight = this.vehicle.getBladeRight();
    const bladeCenter = this.vehicle.getBladeCenter();

    // Salt spreader radius
    const spreaderRadius = this.upgrades.spreaderTier === 2 ? 3.2 : this.upgrades.spreaderTier === 1 ? 1.8 : 0;
    const spreaderPos = spreaderRadius > 0 ? this.vehicle.position.clone() : null;

    const { newlyCleared, hitTreasures } = this.snowSystem.plowSnow(
      bladeLeft,
      bladeRight,
      bladeCenter,
      spreaderPos,
      spreaderRadius,
      this.vehicle.speed,
      boost,
      this.upgrades.bladeTier,
      this.vehicle.velocity,
      this.combo.level
    );

    // 5. Combo & Scoring Logic
    if (newlyCleared > 0.5) {
      this.combo.streakTimer = 2.4; // 2.4 seconds window
      this.combo.streakCount += newlyCleared;

      // Calculate combo tier
      const prevLevel = this.combo.level;
      if (this.combo.streakCount < 20) {
        this.combo.multiplier = 1.0;
        this.combo.level = 1;
      } else if (this.combo.streakCount < 50) {
        this.combo.multiplier = 1.5;
        this.combo.level = 2;
      } else if (this.combo.streakCount < 100) {
        this.combo.multiplier = 2.0;
        this.combo.level = 3;
      } else if (this.combo.streakCount < 170) {
        this.combo.multiplier = 3.0;
        this.combo.level = 4;
      } else {
        this.combo.multiplier = 5.0;
        this.combo.level = 5;
        this.combo.hyperMode = true;
      }

      if (this.combo.level > prevLevel) {
        synthAudio.playComboChime(this.combo.level, this.combo.multiplier);
        this.triggerFloatingText(`COMBO ${this.combo.multiplier}x!`, '#fbbf24');
      }

      // Add score scaled by combo multiplier, daily challenge multiplier, and double score advantage
      const dailyMult = this.stats.isDaily ? this.stats.dailyMultiplier : 1.0;
      const advScoreMult = this.advantages.doubleScoreTimer > 0 ? 2.0 : 1.0;
      const points = Math.floor(newlyCleared * 12 * this.combo.multiplier * dailyMult * advScoreMult);

      this.stats.score += points;
      this.stats.snowCleared += newlyCleared;

      // Update personal all-time high score
      if (this.stats.score > this.stats.highScore) {
        this.stats.highScore = this.stats.score;
        try {
          localStorage.setItem('frostplow_alltime_highscore', String(this.stats.highScore));
        } catch (e) {
          // ignore
        }
      }

      if (this.combo.multiplier > this.stats.topCombo) {
        this.stats.topCombo = this.combo.multiplier;
      }
    } else {
      // Countdown streak timer only if combo freeze is not active
      if (this.combo.streakTimer > 0 && this.advantages.comboFreezeTimer <= 0) {
        this.combo.streakTimer -= dt;
        if (this.combo.streakTimer <= 0) {
          // Reset combo streak gracefully
          this.combo.multiplier = 1.0;
          this.combo.streakCount = 0;
          this.combo.level = 1;
          this.combo.hyperMode = false;
        }
      }
    }

    // 6. Coin / Treasure Collection
    for (const treasure of hitTreasures) {
      synthAudio.playCoin();
      this.stats.relicsFound++;
      const dailyMult = this.stats.isDaily ? this.stats.dailyMultiplier : 1.0;
      const coinReward = Math.floor(25 * this.combo.multiplier * dailyMult);
      this.stats.coins += coinReward;
      this.stats.score += Math.floor(250 * dailyMult);

      this.triggerFloatingText(`+${coinReward} Snowflake Coins!`, '#38bdf8');
    }

    // 7. Update Subsystems
    this.snowSystem.update(dt);
    this.world.update(dt);

    // Percentage Cleared Update
    this.stats.percentCleared = this.snowSystem.getPercentCleared();

    // 7b. Check Achievements & Milestones
    const { newlyUnlocked, updatedState } = evaluateAchievements(this.achievementsState, {
      stats: this.stats,
      combo: this.combo,
      continuousBoostDuration: this.continuousBoostDuration,
      upgrades: this.upgrades,
      snowDelta: newlyCleared
    });
    this.achievementsState = updatedState;
    if (newlyUnlocked.length > 0) {
      newlyUnlocked.forEach((ach) => {
        synthAudio.playVictory();
        this.triggerFloatingText(`🏆 BADGE UNLOCKED: ${ach.title}!`, '#facc15');
        this.onAchievementUnlocked?.(ach);
      });
    }

    // 8. Check Victory Condition
    if (this.stats.percentCleared >= this.currentMission.targetPercent && this.phase === 'playing') {
      this.handleVictory();
    }

    // 8b. Check Shift Timer Expiration
    if (
      this.currentMission.timeLimit > 0 &&
      this.stats.timeElapsed >= this.currentMission.timeLimit &&
      this.phase === 'playing'
    ) {
      this.stats.timeElapsed = this.currentMission.timeLimit;
      this.handleTimeUp();
    }

    // 9. Camera Follow (Cozy Isometric Tracking with Damping & Shake)
    this.updateCameraFollow(dt);

    // 10. Notify React UI
    if (this.onStatsChange) {
      this.onStatsChange({ ...this.stats }, { ...this.combo });
    }
  }

  /**
   * Collision detection with world obstacles (houses, trees, lamps, rocks)
   */
  private checkCollisions() {
    const truckPos = this.vehicle.position;
    const truckRadius = 1.4;

    for (const obs of this.world.obstacles) {
      const dist = Math.hypot(truckPos.x - obs.x, truckPos.z - obs.z);
      const minDist = truckRadius + obs.radius;

      if (dist < minDist) {
        // Collision response
        const overlap = minDist - dist;
        const nx = (truckPos.x - obs.x) / (dist || 1);
        const nz = (truckPos.z - obs.z) / (dist || 1);

        // Push truck back
        truckPos.x += nx * overlap;
        truckPos.z += nz * overlap;

        // Bounce speed
        const impactSpeed = Math.abs(this.vehicle.speed);
        if (impactSpeed > 2.0) {
          synthAudio.playBump(Math.min(2.0, impactSpeed / 8.0));
          this.cameraShakeIntensity = Math.min(1.2, impactSpeed * 0.08);

          // Brief 30-50ms simulation hitstop on heavy impact
          if (impactSpeed > 10.0) {
            this.hitstopTimer = 0.045;
          }

          // Reset combo on heavy crash
          if (impactSpeed > 7.0 && this.combo.multiplier > 1.5) {
            this.combo.multiplier = 1.0;
            this.combo.streakCount = 0;
            this.combo.level = 1;
            this.triggerFloatingText('CRASH! Combo Reset', '#ef4444');
          }
        }

        this.vehicle.speed = -this.vehicle.speed * 0.35;
        this.vehicle.velocity.set(0, 0, 0);
      }
    }
  }

  /**
   * Isometric camera follow with smooth damping & shake
   */
  private updateCameraFollow(dt: number) {
    const target = this.vehicle.position;

    // Smoothly damp target point
    this.cameraTarget.x = THREE.MathUtils.damp(this.cameraTarget.x, target.x, 6, dt);
    this.cameraTarget.y = THREE.MathUtils.damp(this.cameraTarget.y, target.y, 6, dt);
    this.cameraTarget.z = THREE.MathUtils.damp(this.cameraTarget.z, target.z, 6, dt);

    // Isometric offset (e.g. diagonal 45 degrees, elevated)
    const isoOffset = new THREE.Vector3(18, 22, 18);
    const desiredPos = this.cameraTarget.clone().add(isoOffset);

    // Camera shake decay
    if (this.cameraShakeIntensity > 0) {
      this.cameraShakeIntensity = THREE.MathUtils.damp(this.cameraShakeIntensity, 0, 10, dt);
      const shakeX = (Math.random() - 0.5) * this.cameraShakeIntensity * 1.5;
      const shakeY = (Math.random() - 0.5) * this.cameraShakeIntensity * 1.5;
      const shakeZ = (Math.random() - 0.5) * this.cameraShakeIntensity * 1.5;
      desiredPos.add(new THREE.Vector3(shakeX, shakeY, shakeZ));
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredPos.x, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredPos.y, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredPos.z, 8, dt);

    this.camera.lookAt(this.cameraTarget);
  }

  private handleVictory() {
    this.phase = 'victory';
    synthAudio.playVictory();

    // Reward coins with daily multiplier if applicable
    const victoryCoins = Math.floor(this.currentMission.rewardCoins * (this.stats.isDaily ? this.stats.dailyMultiplier : 1.0));
    this.stats.coins += victoryCoins;

    if (this.stats.isDaily && this.currentMission.dailyDateKey) {
      saveDailyRecord({
        dateKey: this.currentMission.dailyDateKey,
        bestScore: this.stats.score,
        bestPercent: this.stats.percentCleared,
        completed: true
      });
    }

    if (this.onMissionVictory) {
      this.onMissionVictory({ ...this.stats });
    }
  }

  private handleTimeUp() {
    this.phase = 'gameover';
    this.vehicle.speed = 0;
    this.vehicle.velocity.set(0, 0, 0);

    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
    }

    if (this.stats.isDaily && this.currentMission.dailyDateKey) {
      saveDailyRecord({
        dateKey: this.currentMission.dailyDateKey,
        bestScore: this.stats.score,
        bestPercent: this.stats.percentCleared,
        completed: false
      });
    }

    if (this.onMissionTimeUp) {
      this.onMissionTimeUp({ ...this.stats });
    }
  }

  /**
   * Periodically changes snowfall intensity during a shift
   */
  private updateWeather(dt: number) {
    this.weatherTimer += dt;
    if (this.weatherTimer >= this.weatherCycleDuration) {
      this.weatherTimer = 0;
      // Randomize next shift duration slightly between 24 and 38 seconds
      this.weatherCycleDuration = 24 + Math.random() * 14;
      this.weatherSequenceIndex = (this.weatherSequenceIndex + 1) % this.weatherSequence.length;
      const nextWeather = this.weatherSequence[this.weatherSequenceIndex];
      this.setWeatherState(nextWeather, true);
    }
  }

  /**
   * Set and apply weather state across particle density, traction, and fog
   */
  public setWeatherState(intensity: WeatherIntensity, announce: boolean = true) {
    this.weatherIntensity = intensity;
    const weatherDef = WEATHER_CONDITIONS[intensity];

    // 1. Update World Falling Snow Particle System Density & Wind Gusts
    this.world.setWeather(intensity);

    // 2. Update Vehicle Traction Difficulty Modifier
    this.vehicle.setWeatherTraction(weatherDef.tractionModifier);

    // 3. Update Player Stats
    this.stats.weather = intensity;
    this.stats.weatherTraction = weatherDef.tractionModifier;

    // 4. Atmospheric Fog Adjustment
    this.adjustAtmosphereForWeather(intensity);

    // 5. Sound & On-Screen Announcements
    if (announce && this.phase === 'playing') {
      if (intensity === 'blizzard') {
        synthAudio.playBoost();
        this.triggerFloatingText("⚠️ BLIZZARD! Dense snowfall & slick roads (82% Grip)!", "#38bdf8");
      } else if (intensity === 'flurry') {
        synthAudio.playCoin();
        this.triggerFloatingText("🌤️ Flurry: Skies clearing, maximum road traction (100% Grip)!", "#bae6fd");
      } else {
        this.triggerFloatingText("🌨️ Steady Snowfall: Moderate conditions (92% Grip)", "#e2e8f0");
      }
    }
  }

  private adjustAtmosphereForWeather(intensity: WeatherIntensity) {
    if (!this.scene.fog || !(this.scene.fog instanceof THREE.FogExp2)) return;
    const baseDensity = this.timeOfDay === 'twilight' ? 0.016 : this.timeOfDay === 'sunset' ? 0.013 : 0.011;
    if (intensity === 'blizzard') {
      this.scene.fog.density = baseDensity * 1.9;
    } else if (intensity === 'flurry') {
      this.scene.fog.density = baseDensity * 0.7;
    } else {
      this.scene.fog.density = baseDensity;
    }
  }

  public triggerFloatingText(text: string, color: string = '#fef08a') {
    if (this.onFloatingText) {
      this.onFloatingText({
        id: ++this.nextTextId,
        text,
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.45,
        opacity: 1,
        color
      });
    }
  }

  public dispose() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);

    this.renderer.dispose();
    if (this.container && this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    synthAudio.dispose();
  }
}
