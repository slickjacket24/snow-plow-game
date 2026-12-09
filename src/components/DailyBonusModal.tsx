import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Gift,
  X,
  Sparkles,
  Check,
  Clock,
  Crown,
  ShieldCheck,
  Flame,
  Award,
  RotateCw
} from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';
import {
  DailyBonusData,
  DAILY_BONUS_SCHEDULE,
  fetchDailyBonusStatus,
  claimDailyBonus,
  formatCountdown
} from '../game/firebase';

interface DailyBonusModalProps {
  onClose: () => void;
  onAwardCoins: (amount: number) => void;
  onClaimSuccess?: (amount: number, newStreak: number) => void;
}

export const DailyBonusModal: React.FC<DailyBonusModalProps> = ({
  onClose,
  onAwardCoins,
  onClaimSuccess
}) => {
  const [bonusData, setBonusData] = useState<DailyBonusData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [justClaimedReward, setJustClaimedReward] = useState<number | null>(null);
  const [countdownText, setCountdownText] = useState<string>('');

  const loadStatus = async () => {
    setLoading(true);
    const data = await fetchDailyBonusStatus();
    setBonusData(data);
    setCountdownText(data.formattedCountdown);
    setLoading(false);
  };

  useEffect(() => {
    loadStatus();
  }, []);

  // 1-second interval to update live countdown timer
  useEffect(() => {
    if (!bonusData) return;

    const interval = setInterval(() => {
      if (bonusData.lastClaimedAt) {
        const lastTime = new Date(bonusData.lastClaimedAt).getTime();
        const elapsed = Date.now() - lastTime;
        const COOLDOWN_MS = 24 * 60 * 60 * 1000;
        const remaining = Math.max(0, COOLDOWN_MS - elapsed);
        setCountdownText(formatCountdown(remaining));

        if (remaining <= 0 && !bonusData.canClaim) {
          // Re-fetch when cooldown expires
          fetchDailyBonusStatus().then(setBonusData);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [bonusData]);

  const handleClaim = async () => {
    if (!bonusData || !bonusData.canClaim || claiming) return;

    setClaiming(true);
    synthAudio.playBoost();

    const res = await claimDailyBonus();
    if (res.success) {
      synthAudio.playVictory();
      setJustClaimedReward(res.coinsAwarded);
      onAwardCoins(res.coinsAwarded);
      if (onClaimSuccess) {
        onClaimSuccess(res.coinsAwarded, res.newStreak);
      }
      // Reload fresh status
      const updated = await fetchDailyBonusStatus();
      setBonusData(updated);
    } else {
      console.warn('Could not claim bonus:', res.error);
    }
    setClaiming(false);
  };

  const currentStreak = bonusData ? bonusData.streakDays : 1;
  const canClaim = bonusData ? bonusData.canClaim : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md pointer-events-auto animate-fade-in">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-amber-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-left">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl text-amber-400">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>DAILY LOGIN BONUS</span>
                <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  24h Rewards
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Log in every 24 hours to claim free Snowflake Coins and keep your streak alive!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadStatus}
              disabled={loading}
              title="Refresh status from Firestore"
              aria-label="Refresh status"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full transition cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close Daily Bonus"
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-full transition cursor-pointer border border-slate-600"
            >
              <X className="w-4 h-4" />
              <span className="text-xs font-black tracking-wide">Close</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                  Current Streak
                </span>
                <div className="text-sm font-black text-white flex items-center gap-1.5">
                  <span>Day {currentStreak} of 7</span>
                  <span className="text-xs text-amber-400 font-mono font-bold">
                    ({bonusData?.totalClaimed || 0} ¢ total claimed)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-700 rounded-full text-[11px] text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
              <span>Tracked via Cloud Firestore</span>
            </div>
          </div>

          {/* Celebratory Alert Banner if just claimed */}
          {justClaimedReward && (
            <div className="p-3.5 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400 rounded-2xl flex items-center gap-3 animate-bounce">
              <Award className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-emerald-300 uppercase tracking-wider">
                  Bonus Claimed Successfully!
                </h4>
                <p className="text-xs text-emerald-200">
                  +{justClaimedReward} Snowflake Coins added directly to your alpine balance! Come back in 24 hours for the next reward.
                </p>
              </div>
            </div>
          )}

          {/* 7-Day Visual Reward Progression Track */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-black text-slate-300 uppercase tracking-wider">
                7-Day Alpine Reward Track
              </span>
              <span className="text-[11px] text-slate-400">
                Resets if inactive for 48+ hours
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {DAILY_BONUS_SCHEDULE.map((tier) => {
                const isPast = tier.day < currentStreak || (tier.day === currentStreak && !canClaim);
                const isToday = tier.day === currentStreak && canClaim;
                const isUpcoming = tier.day > currentStreak;

                return (
                  <div
                    key={tier.day}
                    className={`flex flex-col justify-between p-3 rounded-2xl border text-center transition relative overflow-hidden ${
                      isToday
                        ? 'border-amber-400 bg-gradient-to-b from-amber-950/60 to-slate-900 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/80 scale-[1.03]'
                        : isPast
                        ? 'border-emerald-500/40 bg-emerald-950/20 opacity-80'
                        : tier.isJackpot
                        ? 'border-amber-500/40 bg-slate-950/80 shadow-md'
                        : 'border-slate-800 bg-slate-950/50'
                    }`}
                  >
                    {isToday && (
                      <div className="absolute top-0 inset-x-0 bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider py-0.5">
                        READY!
                      </div>
                    )}

                    <div className={isToday ? 'mt-3' : ''}>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Day {tier.day}
                      </span>

                      <div className="w-10 h-10 rounded-full mx-auto my-1.5 flex items-center justify-center border shadow-inner">
                        {isPast ? (
                          <div className="bg-emerald-500/20 border-emerald-400 text-emerald-400 w-full h-full rounded-full flex items-center justify-center">
                            <Check className="w-5 h-5 stroke-[3]" />
                          </div>
                        ) : tier.isJackpot ? (
                          <div className="bg-amber-500/20 border-amber-400 text-amber-400 w-full h-full rounded-full flex items-center justify-center">
                            <Crown className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="bg-slate-800 border-slate-700 text-amber-400 w-full h-full rounded-full flex items-center justify-center">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="text-xs font-black text-amber-300 font-mono">
                        +{tier.coins} ¢
                      </div>
                    </div>

                    <div className="mt-2 text-[10px] font-bold">
                      {isPast ? (
                        <span className="text-emerald-400">Claimed</span>
                      ) : isToday ? (
                        <span className="text-amber-400 animate-pulse font-black">Today!</span>
                      ) : (
                        <span className="text-slate-500">Locked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Area: Claim Button or Countdown */}
          <div className="pt-2">
            {loading ? (
              <div className="py-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RotateCw className="w-4 h-4 animate-spin text-amber-400" />
                <span>Checking daily bonus status in Cloud Firestore...</span>
              </div>
            ) : canClaim ? (
              <button
                onClick={handleClaim}
                disabled={claiming}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-base tracking-wide transition shadow-xl shadow-amber-500/25 border-2 border-amber-300 cursor-pointer active:scale-98 flex items-center justify-center gap-3 animate-pulse"
              >
                <Gift className="w-5 h-5" />
                <span>
                  {claiming
                    ? 'VERIFYING WITH FIRESTORE...'
                    : `CLAIM DAY ${currentStreak} BONUS (+${bonusData?.todayRewardAmount || 150} COINS)`}
                </span>
                <Sparkles className="w-5 h-5" />
              </button>
            ) : (
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400">
                    <Clock className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-white">Daily Bonus Already Claimed</h5>
                    <p className="text-[11px] text-slate-400">
                      Your 24-hour bonus was successfully tracked. Come back when the timer expires!
                    </p>
                  </div>
                </div>

                <div className="px-4 py-2 bg-slate-900 border border-slate-700 rounded-xl">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Available in</span>
                  <span className="text-sm font-mono font-bold text-amber-300 tabular-nums">
                    {countdownText || '24h 00m 00s'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
