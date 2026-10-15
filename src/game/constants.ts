import {
  MissionConfig,
  UpgradeCategoryDef,
  PaintColorDef,
  CoinPackDef,
  AdvantagePowerUpDef,
  WeatherIntensity,
  WeatherCondition
} from '../types';

export const WORLD_SIZE = 90; // -45 to +45 in X and Z
export const SNOW_GRID_RES = 140; // 140x140 snow cells = 19,600 cells

export const MISSIONS: MissionConfig[] = [
  {
    id: 'town_square',
    title: 'Level 1: Town Square Awakening',
    subtitle: 'Morning Village Center Patrol',
    description: 'Clear the snow around the Town Hall, bakery lane, and clock tower before the morning delivery trucks arrive.',
    targetPercent: 65,
    timeLimit: 120,
    targetParTime: 75,
    rewardCoins: 200,
    unlockedByDefault: true,
    snowDepthLabel: 'Light Fresh Powder'
  },
  {
    id: 'cottage_pass',
    title: 'Level 2: Cottage Ridge Way',
    subtitle: 'Residential Chalet Driveways',
    description: 'Plow the winding uphill driveways connecting the alpine chalets so villagers can safely reach the market.',
    targetPercent: 70,
    timeLimit: 140,
    targetParTime: 95,
    rewardCoins: 350,
    unlockedByDefault: true,
    snowDepthLabel: 'Moderate Snowfall'
  },
  {
    id: 'glacier_mill',
    title: 'Level 3: Glacier Timber Mill',
    subtitle: 'Frozen River Valley & Logging Camp',
    description: 'Clear heavy slush and river ice blocking the mountain lumber tracks. Watch out for stacked timber and frozen ponds!',
    targetPercent: 72,
    timeLimit: 150,
    targetParTime: 100,
    rewardCoins: 450,
    unlockedByDefault: false,
    unlockReq: { requiredScore: 1500, requiredCoins: 400, label: '1,500 Score or 400 ¢' },
    snowDepthLabel: 'Moderate Snowfall'
  },
  {
    id: 'alpine_summit',
    title: 'Level 4: Summit Hairpin Pass',
    subtitle: 'High Altitude Mountain Road',
    description: 'Brave heavy drifts and icy switchbacks on the summit road. Use boost wisely on the steep inclines!',
    targetPercent: 75,
    timeLimit: 160,
    targetParTime: 110,
    rewardCoins: 600,
    unlockedByDefault: false,
    unlockReq: { requiredScore: 3500, requiredCoins: 800, label: '3,500 Score or 800 ¢' },
    snowDepthLabel: 'Deep Blizzard Drifts'
  },
  {
    id: 'avalanche_gorge',
    title: 'Level 5: Avalanche Valley Gorge',
    subtitle: 'Extreme Canyon Rock Archway',
    description: 'A massive snowslide buried the high alpine canyon! Navigate around boulder obstacles and carve paths before the freeze.',
    targetPercent: 78,
    timeLimit: 180,
    targetParTime: 120,
    rewardCoins: 850,
    unlockedByDefault: false,
    unlockReq: { requiredScore: 7500, requiredCoins: 1500, label: '7,500 Score or 1,500 ¢' },
    snowDepthLabel: 'Deep Blizzard Drifts'
  },
  {
    id: 'frozen_lake',
    title: 'Level 6: Frozen Lake Drift Arena',
    subtitle: 'Sub-Zero Ice Rink Circuit',
    description: 'Pure frictionless ice with whipping winds! Power slide through deep snow banks around the frozen boathouses.',
    targetPercent: 80,
    timeLimit: 190,
    targetParTime: 130,
    rewardCoins: 1200,
    unlockedByDefault: false,
    unlockReq: { requiredScore: 12500, requiredCoins: 2500, label: '12,500 Score or 2,500 ¢' },
    snowDepthLabel: 'Deep Blizzard Drifts'
  },
  {
    id: 'yeti_observatory',
    title: 'Level 7: Yeti Peak Observatory',
    subtitle: 'Crown Summit Celestial Station',
    description: 'The pinnacle of mountain snow patrol! Carve out the telescope domes amidst howling hurricane whiteout blizzards.',
    targetPercent: 85,
    timeLimit: 210,
    targetParTime: 145,
    rewardCoins: 2000,
    unlockedByDefault: false,
    unlockReq: { requiredScore: 20000, requiredCoins: 4000, label: '20,000 Score or 4,000 ¢' },
    snowDepthLabel: 'Daily Blizzard Event'
  },
  {
    id: 'free_plow',
    title: 'Endless Winter Sanctuary',
    subtitle: 'Cozy Free-Plow Sandbox',
    description: 'No clocks, no rush. Listen to the gentle synth chords, enjoy infinite fresh snowfall, and clear snow at your own pace.',
    targetPercent: 90,
    timeLimit: 0,
    targetParTime: 0,
    rewardCoins: 150,
    unlockedByDefault: true,
    snowDepthLabel: 'Endless Flurry'
  }
];

export const UPGRADE_CATEGORIES: UpgradeCategoryDef[] = [
  {
    id: 'bladeTier',
    name: 'Snow Plow Blade',
    icon: 'Snowflake',
    tiers: [
      {
        title: 'Standard Wedge (2.2m)',
        cost: 0,
        desc: 'Factory-issue angled plow blade suitable for clearing narrow lanes.',
        statBonus: 'Base width'
      },
      {
        title: 'V-Force Reversible (3.2m)',
        cost: 1400,
        desc: 'Wide V-geometry pushes snow cleanly into side banks with 45% wider clearing path.',
        statBonus: '+45% Plowing Width'
      },
      {
        title: 'Heavy Highway Wing (4.4m)',
        cost: 4200,
        desc: 'Commercial hydraulic wing extension. Slices massive paths through deep powder in a single sweep.',
        statBonus: '+100% Plowing Width'
      }
    ]
  },
  {
    id: 'engineTier',
    name: 'Diesel Powertrain',
    icon: 'Zap',
    tiers: [
      {
        title: 'Turbo Diesel 4-Cylinder',
        cost: 0,
        desc: 'Reliable stock engine with steady torque for flat roads.',
        statBonus: 'Base speed & torque'
      },
      {
        title: 'V8 Cold-Start Tuned',
        cost: 1500,
        desc: 'Increased low-end torque. Truck pushes heavy drifts without decelerating.',
        statBonus: '+30% Acceleration & Push'
      },
      {
        title: 'Twin-Turbo Summit Spec',
        cost: 4500,
        desc: 'Extreme mountain power. Powers through snow banks and steep grades effortlessly.',
        statBonus: '+60% Top Speed & Power'
      }
    ]
  },
  {
    id: 'spreaderTier',
    name: 'Salt Spreader & Heater',
    icon: 'Flame',
    tiers: [
      {
        title: 'Uninstalled',
        cost: 0,
        desc: 'Standard mechanical plow without rear de-icing spread.',
        statBonus: 'Plow blade only'
      },
      {
        title: 'Rear Salt Granulator',
        cost: 1200,
        desc: 'Spreads melting salt pellets behind the truck, clearing residual road slush in a trailing radius.',
        statBonus: 'Trailing +1.5m salt melt'
      },
      {
        title: 'Thermal Core Melter',
        cost: 3800,
        desc: 'Heated blade tips and high-capacity brine jets vaporize snow instantly on contact.',
        statBonus: 'Trailing +3.0m melt & ice immunity'
      }
    ]
  },
  {
    id: 'tractionTier',
    name: 'Winter Grip Tires',
    icon: 'CircleDot',
    tiers: [
      {
        title: 'All-Terrain M+S',
        cost: 0,
        desc: 'Standard factory all-season tires. Prone to minor drifting on sharp turns.',
        statBonus: 'Base handling'
      },
      {
        title: 'Studded Nordic Cleats',
        cost: 1300,
        desc: 'Carbide studs bite into packed snow for crisp steering response.',
        statBonus: '+40% Grip & Cornering'
      },
      {
        title: 'Diamond Steel Chains',
        cost: 4000,
        desc: 'Heavy-duty steel cross-chains. Zero slip on frozen lake ice and slick roads.',
        statBonus: '+90% Grip & Instant Braking'
      }
    ]
  },
  {
    id: 'boostTier',
    name: 'Turbo Snow-Blower',
    icon: 'Wind',
    tiers: [
      {
        title: 'Pneumatic Ram',
        cost: 0,
        desc: 'Short burst of nitrous snow displacement. 100 fuel tank.',
        statBonus: 'Base boost fuel'
      },
      {
        title: 'Twin Turbine Blower',
        cost: 1600,
        desc: 'Faster recharge rate and 50% larger boost tank capacity for extended sprints.',
        statBonus: '+50% Fuel, +50% Recharge'
      },
      {
        title: 'Cryo-Jet Vortex Thruster',
        cost: 4800,
        desc: 'High-thrust snow ejection thruster. Explodes deep drifts ahead with massive combo power!',
        statBonus: '+100% Fuel & Double Thrust'
      }
    ]
  }
];

export const PAINT_COLORS: PaintColorDef[] = [
  {
    id: 'yellow',
    name: 'Alpine Amber',
    hex: '#F59E0B',
    bladeHex: '#D97706',
    unlocked: true,
    cost: 0
  },
  {
    id: 'arctic',
    name: 'Glacier Cyan',
    hex: '#06B6D4',
    bladeHex: '#0891B2',
    unlocked: false,
    cost: 1250
  },
  {
    id: 'cherry',
    name: 'Mountain Rescue',
    hex: '#EF4444',
    bladeHex: '#B91C1C',
    unlocked: false,
    cost: 1850
  },
  {
    id: 'emerald',
    name: 'Pine Frost',
    hex: '#10B981',
    bladeHex: '#047857',
    unlocked: false,
    cost: 2600
  },
  {
    id: 'midnight',
    name: 'Midnight Aurora',
    hex: '#6366F1',
    bladeHex: '#4338CA',
    unlocked: false,
    cost: 3900
  },
  {
    id: 'cyber_neon',
    name: 'Cyberpunk Neon',
    hex: '#ec4899',
    bladeHex: '#06b6d4',
    unlocked: false,
    cost: 2900
  },
  {
    id: 'sunset_blaze',
    name: 'Sunset Blaze',
    hex: '#f97316',
    bladeHex: '#eab308',
    unlocked: false,
    cost: 3400
  },
  {
    id: 'carbon_stealth',
    name: 'Carbon Stealth',
    hex: '#18181b',
    bladeHex: '#3f3f46',
    unlocked: false,
    cost: 4200
  },
  {
    id: 'blizzard_silver',
    name: 'Blizzard Silver',
    hex: '#e2e8f0',
    bladeHex: '#94a3b8',
    unlocked: false,
    cost: 5000,
    isGachaExclusive: true,
    rarity: 'rare'
  },
  {
    id: 'frostbite_camo',
    name: 'Frostbite Camo',
    hex: '#475569',
    bladeHex: '#1e293b',
    unlocked: false,
    cost: 5000,
    isGachaExclusive: true,
    rarity: 'rare'
  },
  {
    id: 'boreal_glaze',
    name: 'Boreal Glaze',
    hex: '#38bdf8',
    bladeHex: '#c084fc',
    unlocked: false,
    cost: 6500,
    isGachaExclusive: true,
    rarity: 'epic'
  },
  {
    id: 'aurora_borealis',
    name: 'Aurora Borealis',
    hex: '#8b5cf6',
    bladeHex: '#06b6d4',
    unlocked: false,
    cost: 8500,
    isGachaExclusive: true,
    rarity: 'legendary'
  },
  {
    id: 'golden_yeti',
    name: 'Golden Yeti Titan',
    hex: '#ffd700',
    bladeHex: '#d97706',
    unlocked: false,
    cost: 15000,
    isGachaExclusive: true,
    rarity: 'legendary'
  },
  {
    id: 'volcanic_frost',
    name: 'Volcanic Magma Frost',
    hex: '#dc2626',
    bladeHex: '#f97316',
    unlocked: false,
    cost: 18000,
    isGachaExclusive: true,
    rarity: 'legendary'
  }
];

export const WEATHER_CONDITIONS: Record<WeatherIntensity, WeatherCondition> = {
  flurry: {
    intensity: 'flurry',
    name: 'Light Flurry',
    icon: 'Snowflake',
    description: 'Crisp alpine air and gentle flurries. Optimal tire traction and high visibility.',
    particleDensity: 900,
    tractionModifier: 1.0
  },
  steady: {
    intensity: 'steady',
    name: 'Steady Snowfall',
    icon: 'CloudSnow',
    description: 'Standard mountain snowfall. Minor road packing with 92% handling grip.',
    particleDensity: 1900,
    tractionModifier: 0.92
  },
  blizzard: {
    intensity: 'blizzard',
    name: 'Whiteout Blizzard',
    icon: 'Wind',
    description: 'Severe winter tempest! Low visibility and icy roads (82% grip). Upgraded tires essential!',
    particleDensity: 3200,
    tractionModifier: 0.82
  }
};

export const COIN_PACKS: CoinPackDef[] = [
  {
    id: 'pack_starter',
    title: 'Snowflake Stash',
    coins: 600,
    bonusCoins: 0,
    priceLabel: 'FREE DAILY CLAIM'
  },
  {
    id: 'pack_alpine',
    title: 'Alpine Pouch',
    coins: 1600,
    bonusCoins: 300,
    priceLabel: '$2.99',
    badge: '+20% BONUS'
  },
  {
    id: 'pack_summit',
    title: 'Summit Strongbox',
    coins: 4500,
    bonusCoins: 1200,
    priceLabel: '$6.99',
    badge: 'MOST POPULAR',
    popular: true
  },
  {
    id: 'pack_glacier',
    title: 'Glacier Vault Tycoon',
    coins: 12000,
    bonusCoins: 4000,
    priceLabel: '$14.99',
    badge: 'BEST VALUE'
  }
];

export const ADVANTAGE_POWERUPS: AdvantagePowerUpDef[] = [
  {
    id: 'double_score',
    name: '2X Score Doubler',
    cost: 150,
    durationSec: 45,
    description: 'Double all snow plowing points and combo score payouts for 45 seconds!',
    icon: 'Sparkles',
    advantageType: 'doubleScoreTimer'
  },
  {
    id: 'combo_freeze',
    name: 'Perma-Frost Combo Lock',
    cost: 120,
    durationSec: 40,
    description: 'Prevents the Plow Flow combo meter from decaying or dropping on crashes for 40 seconds!',
    icon: 'Snowflake',
    advantageType: 'comboFreezeTimer'
  },
  {
    id: 'turbo_overcharge',
    name: 'Nitro Turbo Overcharge',
    cost: 100,
    durationSec: 30,
    description: 'Infinite Turbo Snow-Blower boost fuel with enhanced push torque for 30 seconds!',
    icon: 'Zap',
    advantageType: 'overchargeBoostTimer'
  },
  {
    id: 'relic_radar',
    name: 'Relic Radar Ping',
    cost: 80,
    durationSec: 60,
    description: 'Reveals all hidden golden snowflake relics and snow drift treasures on your map!',
    icon: 'Compass',
    advantageType: 'relicRadarActive'
  }
];
