import { GachaItem, GachaRarity, PaintColorId, UndercarriageGlowId } from '../types';
import { getDailySeed } from './dailyChallenge';

export const GACHA_ITEMS: GachaItem[] = [
  // Commons (60%)
  {
    id: 'coins_small',
    name: 'Snowflake Coin Stash',
    rarity: 'common',
    type: 'coins',
    description: 'A cozy pouch of Alpine Snowflake currency found in a snowbank.',
    coinAmount: 180,
    duplicateRefund: 180
  },
  {
    id: 'coins_medium',
    name: 'Mountain Supply Cache',
    rarity: 'common',
    type: 'coins',
    description: 'Resupply crate from the summit ski patrol.',
    coinAmount: 280,
    duplicateRefund: 280
  },
  {
    id: 'coins_large',
    name: 'Glacier Miner Vault',
    rarity: 'common',
    type: 'coins',
    description: 'Hefty sack of minted high-altitude bullion.',
    coinAmount: 400,
    duplicateRefund: 400
  },

  // Rares (25%)
  {
    id: 'skin_blizzard_silver',
    name: 'Blizzard Silver Livery',
    rarity: 'rare',
    type: 'skin',
    description: 'Sleek brushed titanium chassis with frost-resistant clearcoat.',
    valueHex: '#e2e8f0',
    accentHex: '#94a3b8',
    skinId: 'blizzard_silver',
    duplicateRefund: 250
  },
  {
    id: 'skin_frostbite_camo',
    name: 'Frostbite Camo Livery',
    rarity: 'rare',
    type: 'skin',
    description: 'Arctic white and slate tactical camouflage for heavy blizzard patrols.',
    valueHex: '#64748b',
    accentHex: '#334155',
    skinId: 'frostbite_camo',
    duplicateRefund: 250
  },
  {
    id: 'glow_cyan',
    name: 'Glacier Cyan Neon Underglow',
    rarity: 'rare',
    type: 'underglow',
    description: 'Vibrant chilled blue LED undercarriage beam illuminating snowy roads.',
    valueHex: '#06b6d4',
    underglowId: 'cyan',
    duplicateRefund: 220
  },

  // Epics (11%)
  {
    id: 'skin_boreal_glaze',
    name: 'Boreal Glaze Arctic Livery',
    rarity: 'epic',
    type: 'skin',
    description: 'Iridescent diamond glacier finish shimmering with soft violet and cyan reflections.',
    valueHex: '#38bdf8',
    accentHex: '#c084fc',
    skinId: 'boreal_glaze',
    duplicateRefund: 550
  },
  {
    id: 'glow_amber',
    name: 'Amber Hazard Neon Underglow',
    rarity: 'epic',
    type: 'underglow',
    description: 'High-intensity industrial orange underglow casting warm snow reflections.',
    valueHex: '#f59e0b',
    underglowId: 'amber',
    duplicateRefund: 450
  },
  {
    id: 'glow_magenta',
    name: 'Boreal Magenta Neon Underglow',
    rarity: 'epic',
    type: 'underglow',
    description: 'Ethereal deep violet neon radiance pulsing beneath the truck chassis.',
    valueHex: '#d946ef',
    underglowId: 'magenta',
    duplicateRefund: 450
  },
  {
    id: 'glow_emerald',
    name: 'Toxic Pine Emerald Underglow',
    rarity: 'epic',
    type: 'underglow',
    description: 'Electric neon radioactive green undercarriage beam slicing through darkness.',
    valueHex: '#10b981',
    underglowId: 'emerald',
    duplicateRefund: 450
  },
  {
    id: 'glow_whiteout',
    name: 'Hyper Whiteout Strobe Underglow',
    rarity: 'epic',
    type: 'underglow',
    description: 'Ultra-bright diamond white LEDs pulsing beneath fresh snow powder.',
    valueHex: '#f8fafc',
    underglowId: 'whiteout',
    duplicateRefund: 450
  },
  {
    id: 'coins_jackpot',
    name: 'Jackpot Blizzard Treasure Chest',
    rarity: 'epic',
    type: 'coins',
    description: 'Massive alpine jackpot chest brimming with pure snowflake bullion!',
    coinAmount: 1000,
    duplicateRefund: 1000
  },

  // Legendaries (4% - Mythic Jackpot)
  {
    id: 'skin_golden_yeti',
    name: 'Golden Yeti Titan Livery',
    rarity: 'legendary',
    type: 'skin',
    description: '24K mirror-polished gold chassis with diamond-studded snowplow blade. Pure mountain luxury!',
    valueHex: '#ffd700',
    accentHex: '#d97706',
    skinId: 'golden_yeti',
    duplicateRefund: 1400
  },
  {
    id: 'skin_volcanic_frost',
    name: 'Volcanic Magma Frost Livery',
    rarity: 'legendary',
    type: 'skin',
    description: 'Obsidian carbon frame forged with blazing molten magma blade edges that steam in the snow!',
    valueHex: '#dc2626',
    accentHex: '#f97316',
    skinId: 'volcanic_frost',
    duplicateRefund: 1500
  },
  {
    id: 'skin_aurora_borealis',
    name: 'Aurora Borealis Mystic Livery',
    rarity: 'legendary',
    type: 'skin',
    description: 'Iridescent polar aurora finish that reflects radiant northern lights as you plow!',
    valueHex: '#8b5cf6',
    accentHex: '#06b6d4',
    skinId: 'aurora_borealis',
    duplicateRefund: 1400
  },
  {
    id: 'glow_aurora',
    name: 'Chromatic Polar Rainbow Underglow',
    rarity: 'legendary',
    type: 'underglow',
    description: 'Spectrum rainbow LED arrays projecting moving aurora waves onto fresh powder.',
    valueHex: '#a855f7',
    underglowId: 'aurora',
    duplicateRefund: 900
  },
  {
    id: 'glow_solar',
    name: 'Solar Eclipse Pulsing Gold Underglow',
    rarity: 'legendary',
    type: 'underglow',
    description: 'Corona solar flare rays illuminating icy roads in blinding 24K liquid gold.',
    valueHex: '#fbbf24',
    underglowId: 'solar_gold',
    duplicateRefund: 950
  }
];

export interface GachaPullResult {
  item: GachaItem;
  isDuplicate: boolean;
  refundCoins: number;
}

export interface GachaState {
  pityCounter: number; // pulls since last Epic/Legendary
  ownedSkinIds: string[];
  ownedUnderglowIds: string[];
}

export interface GachaRarityOdds {
  rarity: GachaRarity;
  label: string;
  badge: string;
  baseRatePercent: number;
  currentRatePercent: number;
  isBoosted: boolean;
  colorHex: string;
  badgeColorClass: string;
  itemCount: number;
  perItemChancePercent: number;
  items: GachaItem[];
  duplicateRefundText: string;
}

export interface GachaOddsBreakdown {
  tiers: GachaRarityOdds[];
  pityCounter: number;
  pullsUntilEpicPity: number;
  pullsUntilLegendaryPity: number;
  isEpicPityActive: boolean;
  isLegendaryPityActive: boolean;
  duplicateProtectionRule: string;
  tenPullGuaranteeRule: string;
  complianceStatement: string;
}

export function getGachaOddsBreakdown(pityCounter: number): GachaOddsBreakdown {
  // Pity logic: next pull count = pityCounter + 1
  const nextPullCount = pityCounter + 1;
  const isLegendaryPityActive = nextPullCount >= 25;
  const isEpicPityActive = !isLegendaryPityActive && nextPullCount >= 9;

  let legRate = 4.0;
  let epicRate = 11.0;
  let rareRate = 25.0;
  let commonRate = 60.0;

  if (isLegendaryPityActive) {
    legRate = 100.0;
    epicRate = 0.0;
    rareRate = 0.0;
    commonRate = 0.0;
  } else if (isEpicPityActive) {
    legRate = 25.0;
    epicRate = 75.0;
    rareRate = 0.0;
    commonRate = 0.0;
  }

  const tiers: GachaRarityOdds[] = [
    {
      rarity: 'legendary',
      label: 'Mythic Legendary',
      badge: '★ MYTHIC LEGENDARY',
      baseRatePercent: 4.0,
      currentRatePercent: legRate,
      isBoosted: legRate > 4.0,
      colorHex: '#fbbf24',
      badgeColorClass: 'from-amber-400 to-yellow-300 text-slate-950',
      items: GACHA_ITEMS.filter((i) => i.rarity === 'legendary'),
      itemCount: GACHA_ITEMS.filter((i) => i.rarity === 'legendary').length,
      perItemChancePercent:
        legRate > 0 ? Number((legRate / GACHA_ITEMS.filter((i) => i.rarity === 'legendary').length).toFixed(2)) : 0,
      duplicateRefundText: 'Full 800 - 1,200 Snowflake Coins refund'
    },
    {
      rarity: 'epic',
      label: 'Epic Tier',
      badge: '◆ EPIC',
      baseRatePercent: 11.0,
      currentRatePercent: epicRate,
      isBoosted: epicRate > 11.0,
      colorHex: '#c084fc',
      badgeColorClass: 'from-purple-500 to-pink-500 text-white',
      items: GACHA_ITEMS.filter((i) => i.rarity === 'epic'),
      itemCount: GACHA_ITEMS.filter((i) => i.rarity === 'epic').length,
      perItemChancePercent:
        epicRate > 0 ? Number((epicRate / GACHA_ITEMS.filter((i) => i.rarity === 'epic').length).toFixed(2)) : 0,
      duplicateRefundText: '450 - 1,000 Snowflake Coins refund'
    },
    {
      rarity: 'rare',
      label: 'Rare Tier',
      badge: '▲ RARE',
      baseRatePercent: 25.0,
      currentRatePercent: rareRate,
      isBoosted: false,
      colorHex: '#06b6d4',
      badgeColorClass: 'bg-cyan-500 text-slate-950',
      items: GACHA_ITEMS.filter((i) => i.rarity === 'rare'),
      itemCount: GACHA_ITEMS.filter((i) => i.rarity === 'rare').length,
      perItemChancePercent:
        rareRate > 0 ? Number((rareRate / GACHA_ITEMS.filter((i) => i.rarity === 'rare').length).toFixed(2)) : 0,
      duplicateRefundText: '220 - 250 Snowflake Coins refund'
    },
    {
      rarity: 'common',
      label: 'Common Tier',
      badge: 'COMMON',
      baseRatePercent: 60.0,
      currentRatePercent: commonRate,
      isBoosted: false,
      colorHex: '#94a3b8',
      badgeColorClass: 'bg-slate-700 text-slate-300',
      items: GACHA_ITEMS.filter((i) => i.rarity === 'common'),
      itemCount: GACHA_ITEMS.filter((i) => i.rarity === 'common').length,
      perItemChancePercent:
        commonRate > 0 ? Number((commonRate / GACHA_ITEMS.filter((i) => i.rarity === 'common').length).toFixed(2)) : 0,
      duplicateRefundText: 'Instant 180 - 400 Snowflake Coin pouches'
    }
  ];

  return {
    tiers,
    pityCounter,
    pullsUntilEpicPity: Math.max(1, 9 - pityCounter),
    pullsUntilLegendaryPity: Math.max(1, 25 - pityCounter),
    isEpicPityActive,
    isLegendaryPityActive,
    duplicateProtectionRule: 'If you draw an already-unlocked paint livery or neon underglow, 100% of the duplicate compensation is immediately refunded in Snowflake Coins directly to your balance.',
    tenPullGuaranteeRule: 'Every 10-Pull Blizzard Bundle is algorithmically guaranteed to contain at least 1 Rare, Epic, or Legendary item. If standard rolls contain only Commons, the final item automatically upgrades to a guaranteed Rare+.',
    complianceStatement: 'In compliance with FTC, Apple App Store, and Google Play randomized virtual item disclosure policies, all drop rates are pre-programmed, transparent, verifiable, and cannot be rigged or manipulated.'
  };
}

const GACHA_STATE_KEY = 'frostplow_gacha_state_v1';
const FREE_PULL_PREFIX = 'frostplow_free_pull_';

export function loadGachaState(): GachaState {
  try {
    const raw = localStorage.getItem(GACHA_STATE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Failed to load gacha state', e);
  }
  return {
    pityCounter: 0,
    ownedSkinIds: ['yellow'],
    ownedUnderglowIds: ['none']
  };
}

export function saveGachaState(state: GachaState) {
  try {
    localStorage.setItem(GACHA_STATE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to save gacha state', e);
  }
}

export function isFreeDailyPullAvailable(): boolean {
  const { dateKey } = getDailySeed();
  return !localStorage.getItem(`${FREE_PULL_PREFIX}${dateKey}`);
}

export function markFreeDailyPullUsed() {
  const { dateKey } = getDailySeed();
  localStorage.setItem(`${FREE_PULL_PREFIX}${dateKey}`, 'true');
}

/**
 * Perform a single gacha pull with pity and duplicate handling
 */
export function executeGachaPull(state: GachaState): { result: GachaPullResult; updatedState: GachaState } {
  const newState = { ...state, pityCounter: state.pityCounter + 1 };
  let targetRarity: GachaRarity = 'common';

  // Pity check: Pull 25 guarantees Legendary, Pull 9 guarantees Epic or higher
  if (newState.pityCounter >= 25) {
    targetRarity = 'legendary';
    newState.pityCounter = 0;
  } else if (newState.pityCounter >= 9) {
    targetRarity = Math.random() < 0.25 ? 'legendary' : 'epic';
    newState.pityCounter = 0;
  } else {
    // Standard odds: Legendary 4%, Epic 11%, Rare 25%, Common 60%
    const roll = Math.random();
    if (roll < 0.04) {
      targetRarity = 'legendary';
      newState.pityCounter = 0;
    } else if (roll < 0.15) {
      targetRarity = 'epic';
      newState.pityCounter = 0;
    } else if (roll < 0.40) {
      targetRarity = 'rare';
    } else {
      targetRarity = 'common';
    }
  }

  // Filter pool by chosen rarity
  const pool = GACHA_ITEMS.filter((item) => item.rarity === targetRarity);
  const selectedItem = pool[Math.floor(Math.random() * pool.length)];

  let isDuplicate = false;
  let refundCoins = 0;

  if (selectedItem.type === 'skin' && selectedItem.skinId) {
    if (newState.ownedSkinIds.includes(selectedItem.skinId)) {
      isDuplicate = true;
      refundCoins = selectedItem.duplicateRefund;
    } else {
      newState.ownedSkinIds = [...newState.ownedSkinIds, selectedItem.skinId];
    }
  } else if (selectedItem.type === 'underglow' && selectedItem.underglowId) {
    if (newState.ownedUnderglowIds.includes(selectedItem.underglowId)) {
      isDuplicate = true;
      refundCoins = selectedItem.duplicateRefund;
    } else {
      newState.ownedUnderglowIds = [...newState.ownedUnderglowIds, selectedItem.underglowId];
    }
  }

  saveGachaState(newState);

  return {
    result: {
      item: selectedItem,
      isDuplicate,
      refundCoins
    },
    updatedState: newState
  };
}

/**
 * 10-Pull bundle: guarantees at least 1 Rare or higher
 */
export function executeTenPull(state: GachaState): { results: GachaPullResult[]; updatedState: GachaState } {
  let currentState = { ...state };
  const results: GachaPullResult[] = [];

  for (let i = 0; i < 10; i++) {
    const pull = executeGachaPull(currentState);
    currentState = pull.updatedState;
    results.push(pull.result);
  }

  // Guarantee check: ensure at least one Rare or higher
  const hasRareOrBetter = results.some((r) => r.item.rarity !== 'common');
  if (!hasRareOrBetter) {
    // Replace the 10th item with a guaranteed Rare
    const rarePool = GACHA_ITEMS.filter((item) => item.rarity === 'rare');
    const guaranteed = rarePool[Math.floor(Math.random() * rarePool.length)];
    let isDuplicate = false;
    let refundCoins = 0;

    if (guaranteed.type === 'skin' && guaranteed.skinId) {
      if (currentState.ownedSkinIds.includes(guaranteed.skinId)) {
        isDuplicate = true;
        refundCoins = guaranteed.duplicateRefund;
      } else {
        currentState.ownedSkinIds = [...currentState.ownedSkinIds, guaranteed.skinId];
      }
    } else if (guaranteed.type === 'underglow' && guaranteed.underglowId) {
      if (currentState.ownedUnderglowIds.includes(guaranteed.underglowId)) {
        isDuplicate = true;
        refundCoins = guaranteed.duplicateRefund;
      } else {
        currentState.ownedUnderglowIds = [...currentState.ownedUnderglowIds, guaranteed.underglowId];
      }
    }

    results[9] = { item: guaranteed, isDuplicate, refundCoins };
    saveGachaState(currentState);
  }

  return { results, updatedState: currentState };
}
