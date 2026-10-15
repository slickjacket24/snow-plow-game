import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  getDoc,
  setDoc,
  doc,
  getDocFromServer
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface LeaderboardEntry {
  id?: string;
  uid: string;
  playerName: string;
  score: number;
  percentCleared: number;
  bladeTier: number;
  createdAt: string;
}

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with specific provisioned database ID
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Auth
export const auth = getAuth(app);

let currentUser: User | null = null;
let authReadyPromise: Promise<User | null> | null = null;

export function initAuth(): Promise<User | null> {
  if (authReadyPromise) return authReadyPromise;

  authReadyPromise = new Promise((resolve) => {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        currentUser = user;
        resolve(user);
      } else {
        try {
          const userCredential = await signInAnonymously(auth);
          currentUser = userCredential.user;
          resolve(userCredential.user);
        } catch (err) {
          console.warn('Anonymous auth sign-in warning:', err);
          resolve(null);
        }
      }
    });
  });

  return authReadyPromise;
}

// Initial connection test as required by skill guidelines
async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline notice. Verify network or rules:', error.message);
    }
  }
}
testFirestoreConnection();
initAuth();

const CALLSIGN_STORAGE_KEY = 'frostplow_player_callsign';

export function getPlayerCallsign(): string {
  try {
    const saved = localStorage.getItem(CALLSIGN_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 24);
  } catch {
    // fallback
  }
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const defaultCallsign = `PlowAce-${randomSuffix}`;
  savePlayerCallsign(defaultCallsign);
  return defaultCallsign;
}

export function savePlayerCallsign(name: string): string {
  const sanitized = name.replace(/[^a-zA-Z0-9_\- ]/g, '').trim().slice(0, 24) || 'PlowAce';
  try {
    localStorage.setItem(CALLSIGN_STORAGE_KEY, sanitized);
  } catch {
    // ignore
  }
  return sanitized;
}

// Seed default hall of fame entries if global collection is fresh
const DEFAULT_GLOBAL_SCORES: LeaderboardEntry[] = [
  {
    uid: 'system-seed-1',
    playerName: 'BlizzardKing',
    score: 84500,
    percentCleared: 98,
    bladeTier: 4,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    uid: 'system-seed-2',
    playerName: 'AvalancheViper',
    score: 67200,
    percentCleared: 94,
    bladeTier: 3,
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString()
  },
  {
    uid: 'system-seed-3',
    playerName: 'FrostByte_99',
    score: 52800,
    percentCleared: 89,
    bladeTier: 3,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    uid: 'system-seed-4',
    playerName: 'GlacierStorm',
    score: 41900,
    percentCleared: 82,
    bladeTier: 2,
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
  },
  {
    uid: 'system-seed-5',
    playerName: 'PowderDrifter',
    score: 35400,
    percentCleared: 76,
    bladeTier: 2,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  }
];

export async function fetchTopLeaderboard(topLimit: number = 10): Promise<{ entries: LeaderboardEntry[]; isLive: boolean }> {
  try {
    const lbRef = collection(db, 'leaderboard');
    const q = query(lbRef, orderBy('score', 'desc'), limit(topLimit));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const records: LeaderboardEntry[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as LeaderboardEntry;
        records.push({
          id: d.id,
          uid: data.uid || '',
          playerName: data.playerName || 'Plow Pilot',
          score: Number(data.score) || 0,
          percentCleared: Number(data.percentCleared) || 0,
          bladeTier: Number(data.bladeTier) || 1,
          createdAt: data.createdAt || new Date().toISOString()
        });
      });
      return { entries: records, isLive: true };
    }
  } catch (err) {
    console.warn('Leaderboard fetch warning (falling back to cached/seed):', err);
  }

  return { entries: DEFAULT_GLOBAL_SCORES, isLive: false };
}

export async function submitLeaderboardScore(params: {
  score: number;
  percentCleared: number;
  bladeTier: number;
  playerName?: string;
}): Promise<{ success: boolean; entry?: LeaderboardEntry; error?: string }> {
  if (params.score <= 0) {
    return { success: false, error: 'Score must be greater than zero.' };
  }

  try {
    const user = currentUser || (await initAuth());
    if (!user) {
      return { success: false, error: 'Could not authenticate user session.' };
    }

    const name = (params.playerName || getPlayerCallsign()).trim().slice(0, 24) || 'PlowAce';
    const entryId = `run_${user.uid.slice(0, 16)}_${Date.now()}`;
    const entryData: LeaderboardEntry = {
      uid: user.uid,
      playerName: name,
      score: Math.round(params.score),
      percentCleared: Math.min(100, Math.max(0, Math.round(params.percentCleared))),
      bladeTier: Math.min(4, Math.max(1, Math.round(params.bladeTier))),
      createdAt: new Date().toISOString()
    };

    const docRef = doc(db, 'leaderboard', entryId);
    await setDoc(docRef, entryData);

    return { success: true, entry: { ...entryData, id: entryId } };
  } catch (err: unknown) {
    console.error('Failed to submit leaderboard score to Firebase:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error during submission.'
    };
  }
}

// -------------------------------------------------------------
// DAILY LOGIN BONUS SYSTEM (24-Hour Cooldown & Streak via Firestore)
// -------------------------------------------------------------

export interface DailyBonusScheduleDay {
  day: number;
  coins: number;
  title: string;
  perk: string;
  isJackpot?: boolean;
}

export const DAILY_BONUS_SCHEDULE: DailyBonusScheduleDay[] = [
  { day: 1, coins: 150, title: 'Day 1 Warmup', perk: '+150 Snowflake Coins' },
  { day: 2, coins: 200, title: 'Day 2 Momentum', perk: '+200 Snowflake Coins' },
  { day: 3, coins: 250, title: 'Day 3 Prowess', perk: '+250 Snowflake Coins' },
  { day: 4, coins: 300, title: 'Day 4 Avalanche', perk: '+300 Snowflake Coins' },
  { day: 5, coins: 400, title: 'Day 5 Blizzard', perk: '+400 Snowflake Coins' },
  { day: 6, coins: 500, title: 'Day 6 Arctic Ace', perk: '+500 Snowflake Coins' },
  { day: 7, coins: 1000, title: 'Day 7 Frost Crown', perk: '+1,000 Snowflake Coins', isJackpot: true }
];

export interface DailyBonusData {
  uid: string;
  lastClaimedAt: string | null;
  streakDays: number; // 1 through 7
  totalClaimed: number;
  lastRewardAmount: number;
  canClaim: boolean;
  msUntilNextClaim: number;
  formattedCountdown: string;
  todayRewardAmount: number;
  isLiveFirestore: boolean;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Available Now!';
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
}

export async function fetchDailyBonusStatus(): Promise<DailyBonusData> {
  const user = currentUser || (await initAuth());
  const uid = user ? user.uid : 'guest-player';

  let record: {
    lastClaimedAt: string | null;
    streakDays: number;
    totalClaimed: number;
    lastRewardAmount: number;
  } | null = null;
  let isLive = false;

  if (user) {
    try {
      const docRef = doc(db, 'dailyBonuses', user.uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        record = {
          lastClaimedAt: data.lastClaimedAt || null,
          streakDays: Number(data.streakDays) || 1,
          totalClaimed: Number(data.totalClaimed) || 0,
          lastRewardAmount: Number(data.lastRewardAmount) || 0
        };
        isLive = true;
      }
    } catch (err) {
      console.warn('Failed to fetch daily bonus from Firestore, checking local fallback:', err);
    }
  }

  // Local storage fallback if Firestore had no doc or was offline
  if (!record) {
    try {
      const local = localStorage.getItem(`frostplow_daily_bonus_${uid}`);
      if (local) {
        record = JSON.parse(local);
      }
    } catch {
      // ignore
    }
  }

  const now = Date.now();
  const lastTime = record?.lastClaimedAt ? new Date(record.lastClaimedAt).getTime() : 0;
  const elapsed = lastTime > 0 ? now - lastTime : Infinity;
  const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
  const canClaim = elapsed >= COOLDOWN_MS;
  const msUntilNextClaim = canClaim ? 0 : Math.max(0, COOLDOWN_MS - elapsed);

  // Compute what current active streak day is:
  let effectiveStreak = record?.streakDays || 1;
  if (record?.lastClaimedAt) {
    const STREAK_RESET_MS = 48 * 60 * 60 * 1000;
    if (elapsed > STREAK_RESET_MS) {
      // More than 48 hours elapsed: streak broken, resets to Day 1
      effectiveStreak = 1;
    }
  }

  const todayReward = DAILY_BONUS_SCHEDULE.find((s) => s.day === effectiveStreak)?.coins || 150;

  return {
    uid,
    lastClaimedAt: record?.lastClaimedAt || null,
    streakDays: effectiveStreak,
    totalClaimed: record?.totalClaimed || 0,
    lastRewardAmount: record?.lastRewardAmount || 0,
    canClaim,
    msUntilNextClaim,
    formattedCountdown: formatCountdown(msUntilNextClaim),
    todayRewardAmount: todayReward,
    isLiveFirestore: isLive
  };
}

export async function claimDailyBonus(): Promise<{
  success: boolean;
  coinsAwarded: number;
  newStreak: number;
  error?: string;
  nextClaimAvailableAt?: string;
}> {
  const user = currentUser || (await initAuth());
  if (!user) {
    return { success: false, coinsAwarded: 0, newStreak: 1, error: 'User session not ready.' };
  }

  const status = await fetchDailyBonusStatus();
  if (!status.canClaim) {
    return {
      success: false,
      coinsAwarded: 0,
      newStreak: status.streakDays,
      error: `Daily login bonus is not ready yet. Available in ${status.formattedCountdown}.`
    };
  }

  const nowIso = new Date().toISOString();
  // The reward amount is for the current streak day being claimed
  const rewardCoins = DAILY_BONUS_SCHEDULE.find((s) => s.day === status.streakDays)?.coins || 150;
  const newTotalClaimed = status.totalClaimed + rewardCoins;

  // The next streak value for future claims:
  // If claimed day 7, cycle back to day 1; otherwise advance by 1
  const nextStreak = status.streakDays >= 7 ? 1 : status.streakDays + 1;

  const bonusRecord = {
    uid: user.uid,
    lastClaimedAt: nowIso,
    streakDays: nextStreak,
    totalClaimed: newTotalClaimed,
    lastRewardAmount: rewardCoins,
    updatedAt: nowIso
  };

  // Save to Firestore
  try {
    const docRef = doc(db, 'dailyBonuses', user.uid);
    await setDoc(docRef, bonusRecord);
  } catch (err: unknown) {
    console.error('Failed to write daily bonus to Firestore:', err);
  }

  // Save to local cache as fallback
  try {
    localStorage.setItem(`frostplow_daily_bonus_${user.uid}`, JSON.stringify(bonusRecord));
  } catch {
    // ignore
  }

  return {
    success: true,
    coinsAwarded: rewardCoins,
    newStreak: nextStreak,
    nextClaimAvailableAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  };
}
