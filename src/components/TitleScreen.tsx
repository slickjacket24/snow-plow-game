import React, { useState, useEffect } from 'react';
import { MissionConfig, DailyChallengeRecord, AchievementsState, AchievementId, AchievementDef } from '../types';
import { MISSIONS } from '../game/constants';
import { getTimeUntilReset } from '../game/dailyChallenge';
import { ACHIEVEMENTS } from '../game/achievements';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Snowflake,
  Gift,
  Wrench,
  Clock,
  Trophy,
  Flame,
  Calendar,
  CheckCircle2,
  Zap,
  Lock,
  ChevronRight,
  Truck,
  Mountain,
  Award,
  Compass,
  Wind,
  Globe,
  Crown,
  RotateCw,
  Play,
  User,
  Send
} from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';
import {
  LeaderboardEntry,
  fetchTopLeaderboard,
  getPlayerCallsign,
  savePlayerCallsign,
  submitLeaderboardScore
} from '../game/firebase';

interface TitleScreenProps {
  selectedMission: MissionConfig;
  dailyMission: MissionConfig;
  dailyRecord: DailyChallengeRecord;
  highScore: number;
  totalCoins: number;
  achievementsState: AchievementsState;
  onSelectMission: (mission: MissionConfig) => void;
  onStartGame: () => void;
  onOpenGarage: () => void;
  onOpenGacha: () => void;
  onOpenCoinStore: () => void;
  onOpenAchievements: () => void;
  onClaimAchievement: (id: AchievementId) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  freeGachaAvailable: boolean;
  onOpenLeaderboard?: () => void;
  onOpenDailyBonus?: () => void;
  dailyBonusAvailable?: boolean;
  onOpenLegal?: () => void;
  currentBladeTier?: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedMission,
  dailyMission,
  dailyRecord,
  highScore,
  totalCoins,
  achievementsState,
  onSelectMission,
  onStartGame,
  onOpenGarage,
  onOpenGacha,
  onOpenCoinStore,
  onOpenAchievements,
  onClaimAchievement,
  isMuted,
  onToggleMute,
  freeGachaAvailable,
  onOpenLeaderboard,
  onOpenDailyBonus,
  dailyBonusAvailable = false,
  onOpenLegal,
  currentBladeTier = 1
}) => {
  const [resetCountdown, setResetCountdown] = useState<string>('');
  const [centerTab, setCenterTab] = useState<'patrol' | 'leaderboard'>('patrol');
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState<boolean>(true);
  const [lbLive, setLbLive] = useState<boolean>(false);
  const [callsign, setCallsign] = useState<string>(getPlayerCallsign());
  const [editingCallsign, setEditingCallsign] = useState<boolean>(false);
  const [tempCallsign, setTempCallsign] = useState<string>(callsign);
  const [submittingScore, setSubmittingScore] = useState<boolean>(false);
  const [lbFeedback, setLbFeedback] = useState<string | null>(null);

  const loadLeaderboardData = async () => {
    setLbLoading(true);
    try {
      const res = await fetchTopLeaderboard(10);
      setLbEntries(res.entries);
      setLbLive(res.isLive);
    } catch {
      // fallback handled inside service
    } finally {
      setLbLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboardData();
  }, []);

  const handleSaveCallsign = () => {
    const saved = savePlayerCallsign(tempCallsign);
    setCallsign(saved);
    setEditingCallsign(false);
    synthAudio.playUiClick();
  };

  const handlePostScoreToFirebase = async () => {
    if (highScore <= 0 || submittingScore) return;
    setSubmittingScore(true);
    setLbFeedback(null);
    try {
      const res = await submitLeaderboardScore({
        score: highScore,
        percentCleared: 100,
        bladeTier: currentBladeTier,
        playerName: callsign
      });
      if (res.success) {
        synthAudio.playFanfare();
        setLbFeedback('Score submitted to Firebase Global Top 10!');
        await loadLeaderboardData();
      } else {
        setLbFeedback(res.error || 'Failed to submit score.');
      }
    } catch {
      setLbFeedback('Network error during submission.');
    } finally {
      setSubmittingScore(false);
    }
  };

  useEffect(() => {
    const updateTime = () => {
      setResetCountdown(getTimeUntilReset().formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Compute Unlocked and Unclaimed Achievements
  const unlockedAchievements = ACHIEVEMENTS.filter(
    (ach) => achievementsState.progress[ach.id]?.unlocked
  );
  const unclaimedCount = ACHIEVEMENTS.filter((ach) => {
    const p = achievementsState.progress[ach.id];
    return p?.unlocked && !p?.claimed;
  }).length;

  const totalBadges = ACHIEVEMENTS.length;
  const unlockedBadgesCount = unlockedAchievements.length;

  // Select top highlight badges to display in the Title Screen shelf
  // (Prefer unlocked or closest to unlocking)
  const highlightBadges = [...ACHIEVEMENTS].sort((a, b) => {
    const pa = achievementsState.progress[a.id];
    const pb = achievementsState.progress[b.id];
    const aUnclaimed = pa?.unlocked && !pa?.claimed ? 1 : 0;
    const bUnclaimed = pb?.unlocked && !pb?.claimed ? 1 : 0;
    if (aUnclaimed !== bUnclaimed) return bUnclaimed - aUnclaimed;
    const aUnlocked = pa?.unlocked ? 1 : 0;
    const bUnlocked = pb?.unlocked ? 1 : 0;
    if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
    const aPct = (pa?.currentValue || 0) / a.targetValue;
    const bPct = (pb?.currentValue || 0) / b.targetValue;
    return bPct - aPct;
  }).slice(0, 4);

  const renderBadgeIcon = (iconName: string, className = 'w-4 h-4') => {
    switch (iconName) {
      case 'Truck':
        return <Truck className={className} />;
      case 'Flame':
        return <Flame className={className} />;
      case 'Zap':
        return <Zap className={className} />;
      case 'Mountain':
        return <Mountain className={className} />;
      case 'Snowflake':
        return <Snowflake className={className} />;
      case 'Compass':
        return <Compass className={className} />;
      case 'Wind':
        return <Wind className={className} />;
      case 'Calendar':
        return <Calendar className={className} />;
      case 'Gift':
        return <Gift className={className} />;
      case 'Trophy':
        return <Trophy className={className} />;
      case 'Wrench':
        return <Wrench className={className} />;
      default:
        return <Award className={className} />;
    }
  };

  const getBadgeRarityStyle = (rarity: AchievementDef['rarity']) => {
    switch (rarity) {
      case 'diamond':
        return {
          border: 'border-cyan-400',
          bg: 'bg-cyan-950/80',
          text: 'text-cyan-300',
          glow: 'shadow-[0_0_12px_rgba(34,211,238,0.35)]'
        };
      case 'gold':
        return {
          border: 'border-amber-400',
          bg: 'bg-amber-950/80',
          text: 'text-amber-300',
          glow: 'shadow-[0_0_12px_rgba(251,191,36,0.35)]'
        };
      case 'silver':
        return {
          border: 'border-slate-300',
          bg: 'bg-slate-800/80',
          text: 'text-slate-200',
          glow: 'shadow-[0_0_10px_rgba(203,213,225,0.25)]'
        };
      case 'bronze':
      default:
        return {
          border: 'border-amber-700',
          bg: 'bg-amber-950/60',
          text: 'text-amber-500',
          glow: 'shadow-[0_0_8px_rgba(180,83,9,0.2)]'
        };
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-2 sm:p-5 pointer-events-auto overflow-y-auto overflow-x-hidden">
      {/* Top Header Bar */}
      <header className="flex flex-wrap justify-between items-start w-full max-w-6xl mx-auto gap-1.5 sm:gap-2.5">
        {/* Left: Resort Badge & All-Time High Score */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/90 border border-slate-700/80 rounded-full text-xs font-semibold text-amber-400 shadow-md">
            <Snowflake className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">ALPINEDRIVE RESORT</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/90 border border-amber-500/40 rounded-full text-xs font-black text-amber-300 shadow-md">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] text-slate-400 font-bold hidden sm:inline">BEST:</span>
            <span className="font-mono tabular-nums">{highScore.toLocaleString()}</span>
          </div>
        </div>

        {/* Right Action Clusters: Coins, Store, Gacha, Badges, Garage, Mute */}
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2 max-w-full min-w-0">
          {/* Snowflake Coins */}
          <div
            title="Snowflake Coins, earned by plowing"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/90 border border-slate-700 rounded-full text-xs font-bold text-amber-300 shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="tabular-nums font-mono text-sm">{totalCoins}</span>
          </div>

          {/* Coin Store Button */}
          <button
            onClick={onOpenCoinStore}
            title="Spend coins on score perks"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-amber-300 font-bold text-xs rounded-full shadow-md active:scale-95 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="sm:hidden">PERKS</span>
            <span className="hidden sm:inline">PERKS</span>
          </button>

          {/* Gacha Snow Globe Button */}
          <button
            onClick={onOpenGacha}
            className="relative flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-purple-400/60 text-purple-300 rounded-full text-xs font-black shadow-md cursor-pointer transition active:scale-95"
          >
            <Gift className="w-3.5 h-3.5 text-purple-400" />
            <span>GACHA</span>
            {freeGachaAvailable && (
              <span className="absolute -top-1.5 -right-1 px-1.5 py-0.2 bg-emerald-500 text-slate-950 text-[9px] font-black rounded-full animate-bounce">
                FREE
              </span>
            )}
          </button>

          {/* Daily Login Bonus Button */}
          {onOpenDailyBonus && (
            <button
              onClick={() => {
                synthAudio.playUiClick();
                onOpenDailyBonus();
              }}
              title="24-Hour Daily Login Bonus (Cloud Firestore)"
              className="relative flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/20 via-slate-900 to-amber-500/20 hover:from-amber-500/30 hover:to-amber-500/30 border border-amber-400 text-amber-300 rounded-full text-xs font-black shadow-md cursor-pointer transition active:scale-95"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>DAILY BONUS</span>
              {dailyBonusAvailable ? (
                <span className="px-1.5 py-0.2 bg-emerald-500 text-slate-950 text-[10px] rounded-full font-black animate-pulse">
                  CLAIM!
                </span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          )}

          {/* Global Leaderboard Button */}
          <button
            onClick={() => {
              synthAudio.playUiClick();
              if (onOpenLeaderboard) {
                onOpenLeaderboard();
              } else {
                setCenterTab('leaderboard');
              }
            }}
            title="Global Firebase Leaderboard Top 10"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-400/80 text-amber-300 rounded-full text-xs font-black shadow-md cursor-pointer transition active:scale-95"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>TOP 10</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>

          {/* Badges / Achievements Button */}
          <button
            onClick={() => {
              synthAudio.playUiClick();
              onOpenAchievements();
            }}
            className="relative flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-400/60 text-amber-300 rounded-full text-xs font-black shadow-md cursor-pointer transition active:scale-95"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>BADGES</span>
            <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-300 text-[10px] rounded-full font-mono">
              {unlockedBadgesCount}/{totalBadges}
            </span>
            {unclaimedCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
            )}
          </button>

          {/* Garage Shop Button */}
          <button
            onClick={onOpenGarage}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-full text-xs font-bold text-slate-200 cursor-pointer transition"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">GARAGE</span>
          </button>

          {/* Audio Mute */}
          <button
            onClick={onToggleMute}
            aria-label="Toggle Mute"
            className="p-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 rounded-full text-slate-300 hover:text-white transition cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Center Section: Inline SVG Title Lockup & Featured Cards */}
      <div className="flex flex-col items-center justify-center my-2 text-center max-w-4xl mx-auto w-full shrink-0">
        {/* Inline SVG Title Lockup */}
        <div className="relative mb-3 sm:mb-2 select-none shrink-0 max-sm:order-1 rounded-2xl bg-slate-950/75 px-3 py-1 shadow-[0_8px_24px_rgba(2,6,23,0.55)] ring-1 ring-slate-800/80">
          <svg className="w-[min(92vw,22rem)] sm:w-96 md:w-[460px] h-auto" viewBox="0 0 540 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="snowGrad" x1="0" y1="0" x2="0" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="60%" stopColor="#e0f2fe" />
                <stop offset="100%" stopColor="#bae6fd" />
              </linearGradient>
              <filter id="logoOutline" x="-8%" y="-20%" width="116%" height="150%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#020617" flood-opacity="0.95" />
              </filter>
              <linearGradient id="amberPlow" x1="0" y1="0" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
            </defs>
            <path d="M70 70 L120 25 L170 70 Z" fill="#334155" opacity="0.6" />
            <path d="M140 70 L180 32 L220 70 Z" fill="#475569" opacity="0.7" />
            <path d="M100 42 L120 25 L140 42 Z" fill="#f8fafc" />
            <path d="M165 46 L180 32 L195 46 Z" fill="#f8fafc" />

            <text
              x="270"
              y="62"
              textAnchor="middle"
              fill="url(#snowGrad)"
              stroke="#0b1220"
              stroke-width="7"
              paint-order="stroke fill"
              filter="url(#logoOutline)"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="64"
              letterSpacing="4"
            >
              FROSTPLOW
            </text>

            <rect x="150" y="74" width="240" height="22" rx="4" fill="url(#amberPlow)" />
            <text
              x="270"
              y="89"
              textAnchor="middle"
              fill="#18181b"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="800"
              fontSize="12"
              letterSpacing="4"
            >
              ALPINE SNOW PATROL
            </text>
          </svg>
        </div>

        {/* UX patch 2026-12-21: first plow run is the primary above-the-fold choice, ahead of bonus/claim menus */}
        <button
          id="start-first-run"
          onClick={() => {
            synthAudio.ensureRunning();
            onStartGame();
          }}
          className="group relative max-sm:order-2 w-full max-w-md mb-3 px-6 sm:px-10 py-3.5 sm:py-4 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 border-2 border-amber-200 text-slate-950 font-black text-lg sm:text-xl tracking-wider rounded-2xl shadow-[0_0_28px_rgba(251,191,36,0.45)] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-3 shrink-0"
        >
          <Play className="w-6 h-6 fill-slate-950 shrink-0" />
          <span className="text-center leading-tight">START PLOWING</span>
          <span className="hidden sm:inline text-[10px] bg-slate-950/15 px-2 py-0.5 rounded font-mono">SPACE / ENTER</span>
        </button>

        {/* DAILY BONUS CLAIM READY ALERT BANNER */}
        {dailyBonusAvailable && onOpenDailyBonus && (
          <div className="w-full max-w-2xl mb-3 p-3 bg-gradient-to-r from-amber-950/80 via-slate-900/90 to-amber-950/80 border-2 border-amber-400/80 rounded-2xl shadow-xl flex items-center justify-between gap-3 text-left animate-pulse shrink-0 max-sm:order-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 border border-amber-400/40 rounded-xl text-amber-400 shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider block">
                  Cloud Firestore Login Reward
                </span>
                <span className="text-xs font-bold text-white block">
                  Your 24-Hour Daily Bonus is ready to claim!
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                synthAudio.playUiClick();
                onOpenDailyBonus();
              }}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs rounded-xl shadow-md cursor-pointer transition active:scale-95 whitespace-nowrap"
            >
              Claim Coins ➔
            </button>
          </div>
        )}

        {/* VIEW SELECTOR: PATROL & CHALLENGES vs GLOBAL TOP 10 */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950/90 border border-slate-800 rounded-xl mb-3 shadow-md shrink-0 max-sm:order-3">
          <button
            onClick={() => {
              synthAudio.playUiClick();
              setCenterTab('patrol');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
              centerTab === 'patrol'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>PATROL & CHALLENGES</span>
          </button>

          <button
            onClick={() => {
              synthAudio.playUiClick();
              setCenterTab('leaderboard');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
              centerTab === 'leaderboard'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>GLOBAL TOP 10 LEADERBOARD</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>

        {/* TAB 1: PATROL & CHALLENGES VIEW */}
        {centerTab === 'patrol' && (
          <>
            {/* FEATURED DAILY CHALLENGE BANNER CARD */}
            <div className="w-full max-w-2xl bg-gradient-to-r from-slate-900/95 via-amber-950/40 to-slate-900/95 border-2 border-amber-400/80 rounded-2xl p-3.5 shadow-2xl mb-3 text-left relative overflow-hidden shrink-0 max-sm:order-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500 text-slate-950 font-black text-[10px] rounded-full uppercase tracking-wider">
                    <Calendar className="w-3 h-3" />
                    <span>TODAY'S SPECIAL CHALLENGE</span>
                  </span>
                  <span className="px-2 py-0.5 bg-amber-400/20 text-amber-300 font-mono font-bold text-[10px] rounded-full border border-amber-500/40">
                    ⚡ 2.5X HIGH-SCORE MULTIPLIER
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Resets in: <strong className="text-white">{resetCountdown}</strong></span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <span>{dailyMission.title}</span>
                    {dailyRecord.completed && (
                      <span title="Completed Today">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-amber-200/90 font-medium mb-1.5">{dailyMission.subtitle}</p>

                  {/* Modifiers List */}
                  <div className="flex flex-wrap gap-1.5">
                    {dailyMission.dailyModifiers?.slice(0, 3).map((mod, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-slate-950/80 text-slate-300 px-2 py-0.5 rounded border border-slate-700/80"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-3 w-full sm:w-auto justify-between sm:justify-start">
                  {dailyRecord.bestScore > 0 && (
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Daily Best</div>
                      <div className="text-sm font-black font-mono text-amber-400 tabular-nums">
                        {dailyRecord.bestScore.toLocaleString()} PTS
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      onSelectMission(dailyMission);
                      synthAudio.ensureRunning();
                      onStartGame();
                    }}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg active:scale-95 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    <span>PLAY DAILY 2.5X</span>
                  </button>
                </div>
              </div>
            </div>

            {/* MILESTONE BADGES TITLE SHELF */}
            <div className="w-full max-w-2xl bg-slate-900/90 border border-slate-800 rounded-2xl p-3 shadow-xl mb-3 text-left shrink-0 max-sm:order-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black text-slate-200 tracking-wider uppercase">
                    MILESTONE BADGES
                  </span>
                  <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 border border-amber-500/30 px-2 py-0.2 rounded-full">
                    {unlockedBadgesCount} / {totalBadges} EARNED
                  </span>
                </div>

                <button
                  onClick={() => {
                    synthAudio.playUiClick();
                    onOpenAchievements();
                  }}
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-0.5 cursor-pointer transition"
                >
                  <span>View All 12</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Badges Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {highlightBadges.map((ach) => {
                  const p = achievementsState.progress[ach.id];
                  const isUnlocked = p?.unlocked;
                  const isClaimed = p?.claimed;
                  const currentVal = p?.currentValue ?? 0;
                  const targetVal = ach.targetValue;
                  const pct = Math.min(100, Math.round((currentVal / targetVal) * 100));
                  const style = getBadgeRarityStyle(ach.rarity);

                  return (
                    <div
                      key={ach.id}
                      onClick={() => {
                        if (isUnlocked && !isClaimed) {
                          synthAudio.playBadgeClaim();
                          onClaimAchievement(ach.id);
                        } else {
                          synthAudio.playUiClick();
                          onOpenAchievements();
                        }
                      }}
                      className={`relative p-2.5 rounded-xl border flex flex-col justify-between transition cursor-pointer ${
                        isUnlocked
                          ? `${style.bg} ${style.border} ${style.glow} hover:scale-[1.02]`
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                            isUnlocked
                              ? `${style.border} ${style.text} bg-slate-900`
                              : 'border-slate-700 text-slate-500 bg-slate-900/60'
                          }`}
                        >
                          {renderBadgeIcon(ach.icon, 'w-3.5 h-3.5')}
                        </div>

                        {isUnlocked && !isClaimed && (
                          <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[9px] font-black rounded uppercase animate-pulse">
                            +{ach.rewardCoins}¢
                          </span>
                        )}

                        {isUnlocked && isClaimed && (
                          <span className="text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}

                        {!isUnlocked && (
                          <span className="text-slate-500 text-[10px] font-mono">
                            {pct}%
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] font-black text-white truncate leading-tight">
                          {ach.title}
                        </div>
                        <div className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">
                          {isUnlocked
                            ? `${ach.targetValue}${ach.unitLabel ? ` ${ach.unitLabel}` : ''}`
                            : `${currentVal}/${targetVal}${ach.unitLabel ? ` ${ach.unitLabel}` : ''}`}
                        </div>
                      </div>

                      {/* Tiny progress line for locked ones */}
                      {!isUnlocked && (
                        <div className="w-full h-1 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Primary Start CTA Button */}
            <button
              onClick={() => {
                synthAudio.ensureRunning();
                onStartGame();
              }}
              className="group relative max-sm:order-4 max-w-full px-4 sm:px-8 py-3 bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-white font-black text-xs sm:text-sm tracking-wider rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 sm:gap-3"
            >
              <Snowflake className="w-4 h-4 text-sky-400 group-hover:rotate-45 transition-transform shrink-0" />
              <span className="text-center leading-tight">START STANDARD PATROL: {selectedMission.title}</span>
              <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-mono">SPACE / ENTER</span>
            </button>
          </>
        )}

        {/* TAB 2: GLOBAL TOP 10 LEADERBOARD VIEW ON TITLE SCREEN */}
        {centerTab === 'leaderboard' && (
          <div className="w-full max-w-2xl bg-slate-900/95 border-2 border-amber-400/80 rounded-2xl p-3.5 shadow-2xl mb-3 text-left relative overflow-hidden flex flex-col">
            {/* Top Bar of Leaderboard */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-amber-500/20 border border-amber-400 rounded-lg text-amber-400">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <span>TOP 10 ALPINE SNOW PATROL SCORES</span>
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full text-[9px] font-black uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      {lbLive ? 'FIREBASE LIVE' : 'SYNCHRONIZED'}
                    </span>
                  </h3>
                  <div className="text-[10px] text-slate-400">
                    Highest scoring plow runs across all players worldwide
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    synthAudio.playUiClick();
                    loadLeaderboardData();
                  }}
                  disabled={lbLoading}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition cursor-pointer text-xs flex items-center gap-1"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} />
                  <span className="text-[10px] font-bold hidden sm:inline">Refresh</span>
                </button>
              </div>
            </div>

            {/* Callsign and Submit Bar */}
            <div className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-400 text-[11px]">Your Callsign:</span>
                {editingCallsign ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      maxLength={24}
                      value={tempCallsign}
                      onChange={(e) => setTempCallsign(e.target.value)}
                      className="px-2 py-0.5 bg-slate-800 border border-amber-400 text-white font-bold rounded text-xs focus:outline-none"
                    />
                    <button
                      onClick={handleSaveCallsign}
                      className="px-2 py-0.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded text-[10px] cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <strong className="text-amber-300 font-bold">{callsign}</strong>
                    <button
                      onClick={() => {
                        setTempCallsign(callsign);
                        setEditingCallsign(true);
                      }}
                      className="text-[10px] text-slate-400 hover:text-amber-300 underline cursor-pointer"
                    >
                      (Change)
                    </button>
                  </div>
                )}
              </div>

              {highScore > 0 && (
                <button
                  onClick={handlePostScoreToFirebase}
                  disabled={submittingScore}
                  className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-lg transition active:scale-95 cursor-pointer shadow-md"
                >
                  <Send className="w-3 h-3" />
                  <span>{submittingScore ? 'Submitting...' : `Submit Best (${highScore.toLocaleString()} pts)`}</span>
                </button>
              )}
            </div>

            {lbFeedback && (
              <div className="py-1 px-2 my-1 bg-amber-500/10 border border-amber-500/30 rounded text-[11px] text-amber-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{lbFeedback}</span>
              </div>
            )}

            {/* List of Top 10 Entries */}
            <div className="py-2 space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {lbLoading && lbEntries.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                  <RotateCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Loading global rankings from Firebase...</span>
                </div>
              ) : (
                lbEntries.slice(0, 10).map((entry, idx) => {
                  const rank = idx + 1;
                  const isUser = entry.playerName.toLowerCase() === callsign.toLowerCase();

                  return (
                    <div
                      key={entry.id || `${entry.playerName}-${idx}`}
                      className={`flex items-center justify-between p-2 rounded-xl border text-xs transition ${
                        rank === 1
                          ? 'bg-amber-950/40 border-amber-400/80 shadow-[0_0_10px_rgba(251,191,36,0.2)]'
                          : rank === 2
                          ? 'bg-slate-800/80 border-slate-400/60'
                          : rank === 3
                          ? 'bg-amber-950/20 border-amber-700/50'
                          : isUser
                          ? 'bg-sky-950/50 border-sky-400/60'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs ${
                            rank === 1
                              ? 'bg-amber-400 text-slate-950'
                              : rank === 2
                              ? 'bg-slate-300 text-slate-950'
                              : rank === 3
                              ? 'bg-amber-700 text-amber-100'
                              : 'bg-slate-800 text-slate-400 font-mono'
                          }`}
                        >
                          {rank === 1 ? <Crown className="w-3.5 h-3.5" /> : `#${rank}`}
                        </div>

                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white text-xs">{entry.playerName}</span>
                            {isUser && (
                              <span className="text-[9px] bg-sky-500/20 text-sky-300 px-1 rounded font-bold">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[9px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <span className="text-sky-300">{entry.percentCleared}% Cleared</span>
                            <span>·</span>
                            <span className="text-amber-300">Tier {entry.bladeTier} Blade</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-black font-mono text-amber-400 text-sm tabular-nums">
                          {entry.score.toLocaleString()}
                        </div>
                        <div className="text-[8px] font-mono text-slate-500 uppercase">
                          PTS
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Action to Start Patrol */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                onClick={() => setCenterTab('patrol')}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                ← Back to Mission Challenges
              </button>

              <button
                onClick={() => {
                  synthAudio.ensureRunning();
                  onStartGame();
                }}
                className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg active:scale-95 transition cursor-pointer flex items-center gap-2"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>PLAY PATROL & BEAT TOP 10</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Section: Mission Selection Cards & Control Hints */}
      <footer className="w-full max-w-5xl mx-auto flex flex-col items-center gap-2">
        {/* Mission Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 w-full">
          {MISSIONS.map((mission) => {
            const isSelected = selectedMission.id === mission.id;
            return (
              <button
                key={mission.id}
                onClick={() => onSelectMission(mission)}
                className={`flex flex-col text-left p-2.5 rounded-xl transition cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900/95 border-amber-400 shadow-md ring-1 ring-amber-400/50'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <div className="flex justify-between items-center mb-0.5">
                  <span className={`text-[10px] font-bold ${isSelected ? 'text-amber-400' : 'text-slate-400'}`}>
                    {mission.snowDepthLabel}
                  </span>
                  {mission.rewardCoins > 0 && (
                    <span className="text-[10px] text-amber-300 font-mono font-bold">
                      +{mission.rewardCoins} ¢
                    </span>
                  )}
                </div>
                <div className={`text-xs font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                  {mission.title}
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 line-clamp-1">
                  Target: {mission.targetPercent}% {mission.timeLimit > 0 ? `· ${mission.timeLimit}s` : '· Free'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Single Flat Control Hint Line */}
        <div className="text-center text-xs text-slate-400 font-mono py-1 px-4 bg-slate-950/80 rounded-full border border-slate-800 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span><strong className="text-amber-300">WASD / Arrows</strong> Drive</span>
          <span>·</span>
          <span><strong className="text-amber-300">Space</strong> Turbo Blower</span>
          <span>·</span>
          <span><strong className="text-amber-300">R</strong> Reset</span>
          <span>·</span>
          <span><strong className="text-amber-300">Esc</strong> Pause</span>
          {onOpenLegal && (
            <>
              <span>·</span>
              <button
                onClick={onOpenLegal}
                className="text-amber-400 hover:text-amber-300 underline cursor-pointer font-sans text-[11px]"
              >
                Fair Play, Odds & Legal
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
};
