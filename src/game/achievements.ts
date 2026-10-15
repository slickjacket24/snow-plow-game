import {
  AchievementDef,
  AchievementId,
  AchievementProgress,
  AchievementsState,
  PlayerStats,
  ComboState,
  UpgradesState
} from '../types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_snow',
    title: 'First Flurry',
    description: 'Plow your first 100m² of fresh alpine snow.',
    category: 'plowing',
    icon: 'Snowflake',
    targetValue: 100,
    unitLabel: 'm²',
    rewardCoins: 100,
    rarity: 'bronze'
  },
  {
    id: 'plow_1000',
    title: 'Alpine Bulldozer',
    description: 'Clear 1,000m² of snow in a single patrol shift.',
    category: 'plowing',
    icon: 'Truck',
    targetValue: 1000,
    unitLabel: 'm²',
    rewardCoins: 300,
    rarity: 'silver'
  },
  {
    id: 'plow_5000_total',
    title: 'Glacier Sculptor',
    description: 'Plow 5,000m² total snow across all mountain shifts.',
    category: 'plowing',
    icon: 'Mountain',
    targetValue: 5000,
    unitLabel: 'm²',
    rewardCoins: 500,
    rarity: 'gold'
  },
  {
    id: 'combo_3x',
    title: 'Plow Flow',
    description: 'Build up a 3.0x combo streak without losing momentum.',
    category: 'combo',
    icon: 'Flame',
    targetValue: 3,
    unitLabel: 'x',
    rewardCoins: 150,
    rarity: 'bronze'
  },
  {
    id: 'combo_5x',
    title: 'Hyper Churn',
    description: 'Achieve the max 5.0x Hyper Churn combo multiplier!',
    category: 'combo',
    icon: 'Zap',
    targetValue: 5,
    unitLabel: 'x',
    rewardCoins: 400,
    rarity: 'diamond'
  },
  {
    id: 'relic_hunter',
    title: 'Relic Explorer',
    description: 'Uncover 5 hidden golden snowflake relics buried in drifts.',
    category: 'exploration',
    icon: 'Compass',
    targetValue: 5,
    unitLabel: 'relics',
    rewardCoins: 250,
    rarity: 'silver'
  },
  {
    id: 'turbo_blast',
    title: 'Sound Barrier',
    description: 'Maintain continuous Turbo Snow-Blower boost for 5 seconds.',
    category: 'progression',
    icon: 'Wind',
    targetValue: 5,
    unitLabel: 'sec',
    rewardCoins: 200,
    rarity: 'bronze'
  },
  {
    id: 'daily_conqueror',
    title: 'Daily Shift Master',
    description: 'Successfully conquer a procedurally generated Daily Challenge.',
    category: 'exploration',
    icon: 'Calendar',
    targetValue: 1,
    unitLabel: 'shifts',
    rewardCoins: 500,
    rarity: 'gold'
  },
  {
    id: 'snow_globe_enthusiast',
    title: 'Lucky Yeti',
    description: 'Crack open a Lucky Snow Globe in the Gacha shop.',
    category: 'progression',
    icon: 'Gift',
    targetValue: 1,
    unitLabel: 'pulls',
    rewardCoins: 200,
    rarity: 'silver'
  },
  {
    id: 'high_scorer_50k',
    title: 'Summit Legend',
    description: 'Score over 50,000 points in a single patrol run.',
    category: 'combo',
    icon: 'Trophy',
    targetValue: 50000,
    unitLabel: 'pts',
    rewardCoins: 750,
    rarity: 'gold'
  },
  {
    id: 'clean_sweep_90',
    title: 'Perfectionist',
    description: 'Clear 90% or more snow in any alpine district.',
    category: 'plowing',
    icon: 'Award',
    targetValue: 90,
    unitLabel: '%',
    rewardCoins: 500,
    rarity: 'diamond'
  },
  {
    id: 'garage_tuner',
    title: 'Alpine Mechanic',
    description: 'Upgrade any plow component to Tier 3 in the Garage.',
    category: 'progression',
    icon: 'Wrench',
    targetValue: 1,
    unitLabel: 'parts',
    rewardCoins: 350,
    rarity: 'silver'
  }
];

const STORAGE_KEY = 'frostplow_achievements_v2';

export function loadAchievementsState(): AchievementsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Ensure all current achievements exist in progress map
      ACHIEVEMENTS.forEach((ach) => {
        if (!parsed.progress[ach.id]) {
          parsed.progress[ach.id] = {
            id: ach.id,
            currentValue: 0,
            unlocked: false,
            claimed: false
          };
        }
      });
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to load achievements state', e);
  }

  // Initial state
  const progress: Record<string, AchievementProgress> = {};
  ACHIEVEMENTS.forEach((ach) => {
    progress[ach.id] = {
      id: ach.id,
      currentValue: 0,
      unlocked: false,
      claimed: false
    };
  });

  return {
    progress: progress as Record<AchievementId, AchievementProgress>,
    lifetimeStats: {
      totalSnowPlowed: 0,
      maxSingleRunSnow: 0,
      maxComboAchieved: 0,
      relicsCollectedTotal: 0,
      dailyChallengesCompleted: 0,
      gachaPullsCompleted: 0,
      highestSingleRunScore: 0,
      maxCleanSweepPercent: 0,
      maxUpgradesTierCount: 0
    }
  };
}

export function saveAchievementsState(state: AchievementsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to save achievements state', e);
  }
}

export function claimAchievementReward(achievementId: AchievementId): {
  state: AchievementsState;
  rewardCoins: number;
} {
  const state = loadAchievementsState();
  const achDef = ACHIEVEMENTS.find((a) => a.id === achievementId);
  const prog = state.progress[achievementId];

  if (!achDef || !prog || !prog.unlocked || prog.claimed) {
    return { state, rewardCoins: 0 };
  }

  prog.claimed = true;
  saveAchievementsState(state);
  return { state, rewardCoins: achDef.rewardCoins };
}

export interface EvaluateParams {
  stats: PlayerStats;
  combo: ComboState;
  continuousBoostDuration?: number;
  upgrades?: UpgradesState;
  event?: 'daily_win' | 'gacha_pull' | 'run_end';
  snowDelta?: number;
}

/**
 * Checks all milestone conditions, increments lifetime metrics, and returns any freshly unlocked achievements.
 */
export function evaluateAchievements(
  currentState: AchievementsState,
  params: EvaluateParams
): { newlyUnlocked: AchievementDef[]; updatedState: AchievementsState } {
  const { stats, combo, continuousBoostDuration = 0, upgrades, event, snowDelta = 0 } = params;
  const state = { ...currentState };
  const newlyUnlocked: AchievementDef[] = [];
  const nowIso = new Date().toISOString();

  // 1. Update Lifetime Metrics
  if (snowDelta > 0) {
    state.lifetimeStats.totalSnowPlowed += snowDelta;
  }
  state.lifetimeStats.maxSingleRunSnow = Math.max(state.lifetimeStats.maxSingleRunSnow, stats.snowCleared);
  state.lifetimeStats.maxComboAchieved = Math.max(state.lifetimeStats.maxComboAchieved, combo.multiplier);
  state.lifetimeStats.highestSingleRunScore = Math.max(state.lifetimeStats.highestSingleRunScore, stats.score);
  state.lifetimeStats.maxCleanSweepPercent = Math.max(state.lifetimeStats.maxCleanSweepPercent, stats.percentCleared);

  if (event === 'daily_win') {
    state.lifetimeStats.dailyChallengesCompleted += 1;
  }
  if (event === 'gacha_pull') {
    state.lifetimeStats.gachaPullsCompleted += 1;
  }

  // Check garage tier 3
  if (upgrades) {
    const hasTier3 =
      upgrades.bladeTier >= 2 ||
      upgrades.engineTier >= 2 ||
      upgrades.spreaderTier >= 2 ||
      upgrades.tractionTier >= 2 ||
      upgrades.boostTier >= 2;
    if (hasTier3) {
      state.lifetimeStats.maxUpgradesTierCount = Math.max(state.lifetimeStats.maxUpgradesTierCount, 1);
    }
  }

  // 2. Evaluate Each Achievement
  ACHIEVEMENTS.forEach((ach) => {
    const prog = state.progress[ach.id];
    if (!prog) return;

    let currentVal = prog.currentValue;

    switch (ach.id) {
      case 'first_snow':
        currentVal = Math.max(currentVal, state.lifetimeStats.totalSnowPlowed);
        break;
      case 'plow_1000':
        currentVal = Math.max(currentVal, stats.snowCleared);
        break;
      case 'plow_5000_total':
        currentVal = Math.max(currentVal, state.lifetimeStats.totalSnowPlowed);
        break;
      case 'combo_3x':
      case 'combo_5x':
        currentVal = Math.max(currentVal, combo.multiplier);
        break;
      case 'relic_hunter':
        currentVal = Math.max(currentVal, stats.relicsFound);
        break;
      case 'turbo_blast':
        currentVal = Math.max(currentVal, continuousBoostDuration);
        break;
      case 'daily_conqueror':
        currentVal = Math.max(currentVal, state.lifetimeStats.dailyChallengesCompleted);
        break;
      case 'snow_globe_enthusiast':
        currentVal = Math.max(currentVal, state.lifetimeStats.gachaPullsCompleted);
        break;
      case 'high_scorer_50k':
        currentVal = Math.max(currentVal, stats.score);
        break;
      case 'clean_sweep_90':
        currentVal = Math.max(currentVal, stats.percentCleared);
        break;
      case 'garage_tuner':
        currentVal = Math.max(currentVal, state.lifetimeStats.maxUpgradesTierCount);
        break;
    }

    prog.currentValue = currentVal;

    // Check unlocking
    if (!prog.unlocked && currentVal >= ach.targetValue) {
      prog.unlocked = true;
      prog.unlockedAt = nowIso;
      newlyUnlocked.push(ach);
    }
  });

  if (newlyUnlocked.length > 0 || snowDelta > 0 || event) {
    saveAchievementsState(state);
  }

  return { newlyUnlocked, updatedState: state };
}
