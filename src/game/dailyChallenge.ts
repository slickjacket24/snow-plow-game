import { MissionConfig, DailyChallengeRecord, TimeOfDay } from '../types';

/**
 * Seeded PRNG (Mulberry32)
 */
export function createPrng(seed: number) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns today's date key (YYYY-MM-DD) and deterministic integer seed
 */
export function getDailySeed(date: Date = new Date()): { dateKey: string; seed: number } {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;

  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = ((hash << 5) - hash) + dateKey.charCodeAt(i);
    hash |= 0;
  }

  return { dateKey, seed: Math.abs(hash) + 1337 };
}

const TITLE_PREFIXES = [
  'Operation',
  'Project',
  'Storm',
  'Blizzard',
  'Alpine',
  'Glacier',
  'Apex',
  'Frostbite',
  'Crystal',
  'Aurora'
];

const TITLE_REGIONS = [
  'Silver Peak',
  'Whispering Pines',
  'Emerald Ridge',
  'Black Ice Pass',
  'Snowfall Haven',
  'Frozen Basin',
  'Timber Valley',
  'Summit Solstice',
  'Boreal Gorge',
  'Crystalline Hollow'
];

const TITLE_SUFFIXES = [
  'Blitz',
  'Sweep',
  'Breakout',
  'Rescue',
  'Clearance',
  'Drift',
  'Patrol',
  'Rush'
];

/**
 * Generates the daily challenge mission deterministically for a given date
 */
export function generateDailyChallenge(date: Date = new Date()): MissionConfig {
  const { dateKey, seed } = getDailySeed(date);
  const rnd = createPrng(seed);

  const prefix = TITLE_PREFIXES[Math.floor(rnd() * TITLE_PREFIXES.length)];
  const region = TITLE_REGIONS[Math.floor(rnd() * TITLE_REGIONS.length)];
  const suffix = TITLE_SUFFIXES[Math.floor(rnd() * TITLE_SUFFIXES.length)];
  const title = `${prefix} ${suffix}`;
  const subtitle = `${region} Sector · Daily Patrol`;

  const timesOfDay: TimeOfDay[] = ['morning', 'sunset', 'twilight'];
  const dailyMood = timesOfDay[Math.floor(rnd() * timesOfDay.length)];

  // Target 70% - 82%
  const targetPercent = 70 + Math.floor(rnd() * 12);
  // Time limit 110s - 150s
  const timeLimit = 110 + Math.floor(rnd() * 5) * 10;
  const targetParTime = Math.floor(timeLimit * 0.72);
  const rewardCoins = 650 + Math.floor(rnd() * 200);

  const multiplier = 2.5;

  const possibleModifiers = [
    '⚡ 2.5x High-Score Reward Multiplier',
    '❄️ Dense Blizzard Powder (+40% Snow)',
    '✨ 14 Hidden Golden Snowflake Relics',
    `⏱️ Strict Emergency Par Time (${targetParTime}s)`,
    '🏔️ High Alpine Ridge Obstacles'
  ];

  return {
    id: 'daily_challenge',
    title,
    subtitle,
    description: `Today's special alpine shift at ${region}. Earn a massive 2.5x score & coin multiplier, locate hidden golden snowflake relics, and top the daily board!`,
    targetPercent,
    timeLimit,
    targetParTime,
    rewardCoins,
    unlockedByDefault: true,
    snowDepthLabel: 'Daily Blizzard Event',
    isDaily: true,
    dailyMultiplier: multiplier,
    dailyDateKey: dateKey,
    dailyModifiers: possibleModifiers,
    seed,
    dailyTheme: dailyMood
  };
}

/**
 * LocalStorage helpers for Daily Challenge records
 */
const STORAGE_PREFIX = 'frostplow_daily_';

export function getDailyRecord(dateKey: string): DailyChallengeRecord {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${dateKey}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Failed to read daily record from storage', e);
  }
  return {
    dateKey,
    bestScore: 0,
    bestPercent: 0,
    completed: false
  };
}

export function saveDailyRecord(record: DailyChallengeRecord) {
  try {
    const existing = getDailyRecord(record.dateKey);
    const updated: DailyChallengeRecord = {
      dateKey: record.dateKey,
      bestScore: Math.max(existing.bestScore, record.bestScore),
      bestPercent: Math.max(existing.bestPercent, record.bestPercent),
      completed: existing.completed || record.completed,
      completedAt: record.completed ? (existing.completedAt || new Date().toISOString()) : existing.completedAt
    };
    localStorage.setItem(`${STORAGE_PREFIX}${record.dateKey}`, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.warn('Failed to save daily record to storage', e);
    return record;
  }
}

/**
 * Returns formatted time remaining until next daily challenge reset (Midnight local)
 */
export function getTimeUntilReset(): { hours: number; minutes: number; seconds: number; formatted: string } {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diffMs = tomorrow.getTime() - now.getTime();

  const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;

  const formatted = `${hours}h ${minutes < 10 ? '0' : ''}${minutes}m ${seconds < 10 ? '0' : ''}${seconds}s`;

  return { hours, minutes, seconds, formatted };
}
