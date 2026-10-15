export type GamePhase = 'title' | 'playing' | 'paused' | 'shop' | 'gacha' | 'coin_store' | 'achievements' | 'victory' | 'gameover';

export type MissionId =
  | 'town_square'
  | 'cottage_pass'
  | 'glacier_mill'
  | 'alpine_summit'
  | 'avalanche_gorge'
  | 'frozen_lake'
  | 'yeti_observatory'
  | 'free_plow'
  | 'daily_challenge';

export type TimeOfDay = 'morning' | 'sunset' | 'twilight';

export interface MissionUnlockReq {
  requiredScore?: number;
  requiredCoins?: number;
  label?: string;
}

export interface MissionConfig {
  id: MissionId;
  title: string;
  subtitle: string;
  description: string;
  targetPercent: number;
  timeLimit: number; // in seconds, 0 for unlimited
  targetParTime: number;
  rewardCoins: number;
  unlockedByDefault: boolean;
  unlockReq?: MissionUnlockReq;
  snowDepthLabel: 'Light Fresh Powder' | 'Moderate Snowfall' | 'Deep Blizzard Drifts' | 'Endless Flurry' | 'Daily Blizzard Event';
  isDaily?: boolean;
  dailyMultiplier?: number;
  dailyDateKey?: string;
  dailyModifiers?: string[];
  seed?: number;
  dailyTheme?: string;
}

export interface DailyChallengeRecord {
  dateKey: string;
  bestScore: number;
  bestPercent: number;
  completed: boolean;
  completedAt?: string;
}

export type PaintColorId =
  | 'yellow'
  | 'arctic'
  | 'cherry'
  | 'emerald'
  | 'midnight'
  | 'cyber_neon'
  | 'sunset_blaze'
  | 'carbon_stealth'
  | 'blizzard_silver'
  | 'frostbite_camo'
  | 'boreal_glaze'
  | 'aurora_borealis'
  | 'golden_yeti'
  | 'volcanic_frost';

export type UndercarriageGlowId =
  | 'none'
  | 'cyan'
  | 'amber'
  | 'magenta'
  | 'emerald'
  | 'whiteout'
  | 'aurora'
  | 'solar_gold';

export interface UpgradesState {
  bladeTier: number;    // 0..2 (Blade width & clearance)
  engineTier: number;   // 0..2 (Speed & push torque)
  spreaderTier: number; // 0..2 (Salt hopper radius)
  tractionTier: number; // 0..2 (Handling & drift grip)
  boostTier: number;    // 0..2 (Boost capacity & recharge)
  paintColor: PaintColorId;
  underglow: UndercarriageGlowId;
}

export interface ActiveAdvantages {
  doubleScoreTimer: number;    // seconds remaining
  comboFreezeTimer: number;    // seconds remaining (prevents combo drop)
  overchargeBoostTimer: number; // infinite nitro seconds remaining
  relicRadarActive: boolean;
}

export interface ComboState {
  multiplier: number;
  streakTimer: number;
  streakCount: number;
  hyperMode: boolean;
  level: number; // 1 to 5
}

export type WeatherIntensity = 'flurry' | 'steady' | 'blizzard';

export interface WeatherCondition {
  intensity: WeatherIntensity;
  name: string;
  icon: string;
  description: string;
  particleDensity: number;
  tractionModifier: number;
}

export interface PlayerStats {
  score: number;
  highScore: number;
  coins: number;
  snowCleared: number;
  totalSnow: number;
  percentCleared: number;
  topCombo: number;
  boostFuel: number;
  maxBoostFuel: number;
  isBoosting: boolean;
  speed: number;
  timeElapsed: number;
  relicsFound: number;
  totalRelics: number;
  isDaily: boolean;
  dailyMultiplier: number;
  weather?: WeatherIntensity;
  weatherTraction?: number;
}

export interface UpgradeTierDef {
  title: string;
  cost: number;
  desc: string;
  statBonus: string;
}

export interface UpgradeCategoryDef {
  id: keyof Omit<UpgradesState, 'paintColor' | 'underglow'>;
  name: string;
  icon: string;
  tiers: UpgradeTierDef[];
}

export interface PaintColorDef {
  id: PaintColorId;
  name: string;
  hex: string;
  bladeHex: string;
  unlocked: boolean;
  cost: number;
  isGachaExclusive?: boolean;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
}

// Gacha Types
export type GachaRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface GachaItem {
  id: string;
  name: string;
  rarity: GachaRarity;
  type: 'skin' | 'underglow' | 'coins';
  description: string;
  valueHex?: string;
  accentHex?: string;
  skinId?: PaintColorId;
  underglowId?: UndercarriageGlowId;
  coinAmount?: number;
  duplicateRefund: number;
}

// Coin Shop & Advantage Bundles
export interface CoinPackDef {
  id: string;
  title: string;
  coins: number;
  bonusCoins: number;
  priceLabel: string;
  badge?: string;
  popular?: boolean;
}

export interface AdvantagePowerUpDef {
  id: 'double_score' | 'combo_freeze' | 'turbo_overcharge' | 'relic_radar';
  name: string;
  cost: number;
  durationSec: number;
  description: string;
  icon: string;
  advantageType: keyof ActiveAdvantages;
}

// Achievements System
export type AchievementId =
  | 'first_snow'
  | 'plow_1000'
  | 'plow_5000_total'
  | 'combo_3x'
  | 'combo_5x'
  | 'relic_hunter'
  | 'turbo_blast'
  | 'daily_conqueror'
  | 'snow_globe_enthusiast'
  | 'high_scorer_50k'
  | 'clean_sweep_90'
  | 'garage_tuner';

export type AchievementCategory = 'plowing' | 'combo' | 'exploration' | 'progression';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  category: AchievementCategory;
  icon: string;
  targetValue: number;
  unitLabel?: string;
  rewardCoins: number;
  rarity: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export interface AchievementProgress {
  id: AchievementId;
  currentValue: number;
  unlocked: boolean;
  unlockedAt?: string;
  claimed: boolean;
}

export interface AchievementsState {
  progress: Record<AchievementId, AchievementProgress>;
  lifetimeStats: {
    totalSnowPlowed: number;
    maxSingleRunSnow: number;
    maxComboAchieved: number;
    relicsCollectedTotal: number;
    dailyChallengesCompleted: number;
    gachaPullsCompleted: number;
    highestSingleRunScore: number;
    maxCleanSweepPercent: number;
    maxUpgradesTierCount: number;
  };
}
