import React, { useState } from 'react';
import {
  AchievementCategory,
  AchievementDef,
  AchievementId,
  AchievementsState
} from '../types';
import { ACHIEVEMENTS } from '../game/achievements';
import {
  Trophy,
  X,
  Snowflake,
  Truck,
  Mountain,
  Flame,
  Zap,
  Compass,
  Wind,
  Calendar,
  Gift,
  Award,
  Wrench,
  CheckCircle2,
  Lock,
  Sparkles,
  Gauge
} from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface AchievementsModalProps {
  achievementsState: AchievementsState;
  onClaimReward: (achievementId: AchievementId) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievementsState,
  onClaimReward,
  onClose
}) => {
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');

  const filteredAchievements = ACHIEVEMENTS.filter((ach) => {
    if (activeCategory === 'all') return true;
    return ach.category === activeCategory;
  });

  const unlockedCount = ACHIEVEMENTS.filter(
    (ach) => achievementsState.progress[ach.id]?.unlocked
  ).length;

  const totalCount = ACHIEVEMENTS.length;
  const progressPercent = Math.round((unlockedCount / totalCount) * 100);

  // Helper to render icon for each achievement
  const renderIcon = (iconName: string, className = 'w-5 h-5') => {
    switch (iconName) {
      case 'Snowflake':
        return <Snowflake className={className} />;
      case 'Truck':
        return <Truck className={className} />;
      case 'Mountain':
        return <Mountain className={className} />;
      case 'Flame':
        return <Flame className={className} />;
      case 'Zap':
        return <Zap className={className} />;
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
      case 'Award':
        return <Award className={className} />;
      case 'Wrench':
        return <Wrench className={className} />;
      default:
        return <Award className={className} />;
    }
  };

  const getRarityBadgeStyle = (rarity: AchievementDef['rarity']) => {
    switch (rarity) {
      case 'diamond':
        return {
          border: 'border-cyan-400/80',
          bg: 'bg-cyan-950/60',
          text: 'text-cyan-300',
          badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
          ring: 'ring-1 ring-cyan-400/40',
          glow: 'shadow-[0_0_15px_rgba(6,182,212,0.3)]'
        };
      case 'gold':
        return {
          border: 'border-amber-400/80',
          bg: 'bg-amber-950/60',
          text: 'text-amber-300',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          ring: 'ring-1 ring-amber-400/40',
          glow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]'
        };
      case 'silver':
        return {
          border: 'border-slate-300/80',
          bg: 'bg-slate-800/60',
          text: 'text-slate-200',
          badge: 'bg-slate-400/20 text-slate-200 border-slate-400/40',
          ring: 'ring-1 ring-slate-300/30',
          glow: 'shadow-[0_0_12px_rgba(203,213,225,0.2)]'
        };
      case 'bronze':
      default:
        return {
          border: 'border-amber-700/80',
          bg: 'bg-amber-950/40',
          text: 'text-amber-600',
          badge: 'bg-amber-700/20 text-amber-500 border-amber-700/40',
          ring: 'ring-1 ring-amber-700/30',
          glow: 'shadow-[0_0_10px_rgba(180,83,9,0.15)]'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 pointer-events-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border-2 border-amber-400/70 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/50 rounded-xl text-amber-400 shadow-inner">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-wide text-white">
                  ALPINE HONORS & MILESTONE BADGES
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-black rounded-full bg-amber-400 text-slate-950">
                  {unlockedCount} / {totalCount} UNLOCKED
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Track your snow patrol achievements, complete milestones, and claim Snowflake Coin rewards.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              synthAudio.playUiClick();
              onClose();
            }}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Progress Bar & Lifetime Stats Bar */}
        <div className="px-5 py-3 bg-slate-950/60 border-b border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
            <span className="text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Overall Patrol Honors Progress</span>
            </span>
            <span className="font-mono text-slate-300">{progressPercent}% Completed</span>
          </div>

          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/80 mb-3">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-cyan-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Snow Cleared</div>
              <div className="font-mono font-black text-sky-300 text-sm">
                {achievementsState.lifetimeStats.totalSnowPlowed.toLocaleString()} m²
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Best Single Run</div>
              <div className="font-mono font-black text-amber-300 text-sm">
                {achievementsState.lifetimeStats.maxSingleRunSnow.toLocaleString()} m²
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Max Multiplier</div>
              <div className="font-mono font-black text-orange-400 text-sm">
                {achievementsState.lifetimeStats.maxComboAchieved.toFixed(1)}x
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Daily Shifts Won</div>
              <div className="font-mono font-black text-emerald-400 text-sm">
                {achievementsState.lifetimeStats.dailyChallengesCompleted}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs">
          {(
            [
              { id: 'all', label: 'All Badges', icon: Trophy },
              { id: 'plowing', label: 'Plowing', icon: Truck },
              { id: 'combo', label: 'Combos & Scores', icon: Zap },
              { id: 'exploration', label: 'Exploration', icon: Compass },
              { id: 'progression', label: 'Upgrades & Gacha', icon: Gauge }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  synthAudio.playUiClick();
                  setActiveCategory(tab.id as any);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Achievements Card List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filteredAchievements.map((ach) => {
            const progress = achievementsState.progress[ach.id];
            const isUnlocked = progress?.unlocked;
            const isClaimed = progress?.claimed;
            const currentVal = progress?.currentValue ?? 0;
            const targetVal = ach.targetValue;
            const pct = Math.min(100, Math.round((currentVal / targetVal) * 100));
            const style = getRarityBadgeStyle(ach.rarity);

            return (
              <div
                key={ach.id}
                className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                  isUnlocked
                    ? `${style.bg} ${style.border} ${style.ring} ${style.glow}`
                    : 'bg-slate-950/40 border-slate-800 opacity-80 hover:opacity-95'
                }`}
              >
                {/* Left: Medal Badge & Details */}
                <div className="flex items-center gap-3 sm:gap-4 flex-1">
                  {/* Circular Badge Frame */}
                  <div
                    className={`relative w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 transition-transform ${
                      isUnlocked
                        ? `${style.border} ${style.bg} ${style.text} shadow-md scale-105`
                        : 'border-slate-700 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {renderIcon(ach.icon, 'w-6 h-6')}
                    {isUnlocked && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full flex items-center justify-center ring-2 ring-slate-900">
                        <CheckCircle2 className="w-3 h-3 text-slate-950" />
                      </span>
                    )}
                    {!isUnlocked && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-slate-800 rounded-full flex items-center justify-center ring-1 ring-slate-700">
                        <Lock className="w-2.5 h-2.5 text-slate-400" />
                      </span>
                    )}
                  </div>

                  {/* Info & Progress */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <h3
                        className={`text-sm sm:text-base font-black truncate ${
                          isUnlocked ? 'text-white' : 'text-slate-300'
                        }`}
                      >
                        {ach.title}
                      </h3>
                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.2 rounded border font-mono font-bold ${style.badge}`}
                      >
                        {ach.rarity}
                      </span>
                      <span className="text-[10px] text-amber-300 font-mono font-bold">
                        +{ach.rewardCoins} ¢
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-1 mb-1.5">{ach.description}</p>

                    {/* Progress Bar */}
                    <div className="flex items-center gap-2 text-[10px]">
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60 max-w-xs">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isUnlocked
                              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {currentVal.toLocaleString()} / {targetVal.toLocaleString()} {ach.unitLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Action Button */}
                <div className="shrink-0 self-end sm:self-center w-full sm:w-auto">
                  {isUnlocked && !isClaimed && (
                    <button
                      onClick={() => {
                        synthAudio.playBadgeClaim();
                        onClaimReward(ach.id);
                      }}
                      className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-lg active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5 animate-pulse"
                    >
                      <Sparkles className="w-3.5 h-3.5 fill-current" />
                      <span>CLAIM +{ach.rewardCoins} ¢</span>
                    </button>
                  )}

                  {isUnlocked && isClaimed && (
                    <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-bold rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>CLAIMED</span>
                    </div>
                  )}

                  {!isUnlocked && (
                    <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 text-slate-500 text-xs font-bold rounded-lg font-mono">
                      <Lock className="w-3 h-3 text-slate-500" />
                      <span>{pct}% PROGRESS</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
