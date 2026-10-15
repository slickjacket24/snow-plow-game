import React from 'react';
import { PlayerStats, ComboState, MissionConfig, ActiveAdvantages } from '../types';
import { Snowflake, Sparkles, Clock, Gauge, Flame, Zap, Trophy, Compass, Plus, Wind } from 'lucide-react';

interface HUDProps {
  stats: PlayerStats;
  combo: ComboState;
  mission: MissionConfig;
  activeAdvantages: ActiveAdvantages;
  onPause: () => void;
  onOpenCoinStore: () => void;
  isMobileTouch: boolean;
  onTouchSteer: (dir: number) => void;
  onTouchThrottle: (dir: number) => void;
  onTouchBoost: (active: boolean) => void;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  combo,
  mission,
  activeAdvantages,
  onPause,
  onOpenCoinStore,
  isMobileTouch,
  onTouchSteer,
  onTouchThrottle,
  onTouchBoost
}) => {
  const percent = stats.percentCleared;
  const targetPercent = mission.targetPercent;
  const isTargetMet = percent >= targetPercent;

  // Format time remaining
  const timeRemaining = mission.timeLimit > 0 ? Math.max(0, mission.timeLimit - stats.timeElapsed) : stats.timeElapsed;
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = Math.floor(timeRemaining % 60);
  const timeFormatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-6 select-none overflow-hidden">
      {/* TOP ROW PERIMETER CLUSTER */}
      <div className="flex justify-between items-start w-full gap-2">
        {/* Top-Left: Mission & Snow Cleared Progress */}
        <div className="pointer-events-auto flex flex-col gap-1.5 p-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-xl max-w-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Snowflake className="w-3.5 h-3.5 text-sky-400" />
              <span className="truncate max-w-[140px]">{mission.title}</span>
            </span>
            {mission.timeLimit > 0 && (
              <span className={`flex items-center gap-1 text-xs font-mono font-bold ${timeRemaining < 20 ? 'text-rose-400' : 'text-slate-300'}`}>
                <Clock className="w-3.5 h-3.5" />
                <span className="tabular-nums">{timeFormatted}</span>
              </span>
            )}
          </div>

          {/* Snow Cleared Bar */}
          <div className="w-full mt-0.5">
            <div className="flex justify-between text-xs font-mono font-bold mb-1">
              <span className="text-slate-400 text-[10px]">SNOW CLEARED</span>
              <span className={`tabular-nums ${isTargetMet ? 'text-emerald-400' : 'text-amber-400'}`}>
                {percent}% <span className="text-slate-500 font-normal">/ {targetPercent}%</span>
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60 relative">
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-400/80 z-10"
                style={{ left: `${targetPercent}%` }}
              />
              <div
                className={`h-full transition-all duration-150 rounded-full ${
                  isTargetMet ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-sky-500 to-amber-400'
                }`}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
          </div>

          {/* Relic count & Daily badge */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
            <span className="flex items-center gap-1 text-amber-300 font-mono">
              <Compass className="w-3 h-3 text-amber-400" />
              <span>Relics: {stats.relicsFound}/{stats.totalRelics}</span>
            </span>
            {stats.isDaily && (
              <span className="font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-500/30">
                ⚡ 2.5X DAILY MULTIPLIER
              </span>
            )}
          </div>

          {/* Dynamic Weather & Traction Status */}
          <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-800/80">
            <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
              <span>Weather:</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-black text-[10px] flex items-center gap-1 uppercase tracking-wider ${
                stats.weather === 'blizzard'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50 animate-pulse'
                  : stats.weather === 'flurry'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'bg-slate-800 text-slate-200 border border-slate-700'
              }`}
            >
              <span>
                {stats.weather === 'blizzard'
                  ? '💨 Blizzard (82% Grip)'
                  : stats.weather === 'flurry'
                  ? '❄️ Flurry (100% Grip)'
                  : '🌨️ Steady (92% Grip)'}
              </span>
            </span>
          </div>
        </div>

        {/* Top-Center: COMBO STREAK & ACTIVE ADVANTAGES */}
        <div className="flex flex-col items-center">
          {combo.multiplier > 1.0 && (
            <div className="pointer-events-none flex flex-col items-center animate-bounce duration-300">
              <div
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full border shadow-xl font-black tracking-wider text-sm md:text-base ${
                  combo.hyperMode
                    ? 'bg-gradient-to-r from-amber-600 to-rose-600 text-white border-amber-300 shadow-amber-500/50'
                    : 'bg-slate-900/95 text-amber-400 border-amber-400/80'
                }`}
              >
                <Flame className={`w-4 h-4 ${combo.hyperMode ? 'text-yellow-200' : 'text-amber-400'}`} />
                <span className="tabular-nums font-mono">COMBO {combo.multiplier.toFixed(1)}x</span>
                {combo.hyperMode && (
                  <span className="text-[10px] px-1.5 py-0.5 bg-amber-400 text-slate-950 rounded font-bold">
                    HYPER
                  </span>
                )}
              </div>
              {/* Streak Cooldown Timer Bar */}
              <div className="w-24 h-1.5 bg-slate-800/80 rounded-full mt-1 overflow-hidden border border-slate-700/60">
                <div
                  className="h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${(combo.streakTimer / 2.4) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Active In-Game Advantage Chips */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5">
            {activeAdvantages.doubleScoreTimer > 0 && (
              <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-black text-[10px] rounded-full shadow-md flex items-center gap-1">
                <Zap className="w-3 h-3 fill-current" />
                <span>2X SCORE ({Math.ceil(activeAdvantages.doubleScoreTimer)}s)</span>
              </span>
            )}

            {activeAdvantages.comboFreezeTimer > 0 && (
              <span className="px-2 py-0.5 bg-sky-500 text-slate-950 font-black text-[10px] rounded-full shadow-md flex items-center gap-1">
                <Snowflake className="w-3 h-3 fill-current" />
                <span>COMBO FROZEN ({Math.ceil(activeAdvantages.comboFreezeTimer)}s)</span>
              </span>
            )}

            {activeAdvantages.overchargeBoostTimer > 0 && (
              <span className="px-2 py-0.5 bg-cyan-400 text-slate-950 font-black text-[10px] rounded-full shadow-md flex items-center gap-1">
                <Flame className="w-3 h-3 fill-current" />
                <span>INFINITE NITRO ({Math.ceil(activeAdvantages.overchargeBoostTimer)}s)</span>
              </span>
            )}
          </div>
        </div>

        {/* Top-Right: High Score, Current Score & Coins */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <div className="flex flex-col items-end px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-xl">
            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <Trophy className="w-3 h-3 text-amber-400" />
              <span>HIGH: {stats.highScore.toLocaleString()}</span>
            </div>
            <div className="text-base sm:text-xl font-black font-mono tabular-nums text-white leading-tight">
              {stats.score.toLocaleString()}
            </div>
          </div>

          <button
            onClick={onOpenCoinStore}
            title="Open Coin Bank & Perks"
            className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 rounded-2xl shadow-xl cursor-pointer transition active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <div className="flex flex-col items-start leading-tight">
              <span className="text-[9px] font-bold text-slate-400">COINS</span>
              <span className="font-mono font-black tabular-nums text-amber-300 text-xs sm:text-sm">
                {stats.coins}
              </span>
            </div>
            <div className="p-0.5 bg-amber-500/20 text-amber-400 rounded-full ml-0.5">
              <Plus className="w-3 h-3" />
            </div>
          </button>
        </div>
      </div>

      {/* BOTTOM ROW PERIMETER CLUSTER */}
      <div className="flex justify-between items-end w-full">
        {/* Bottom-Left: Truck Telemetry (Speedometer & Turbo Fuel) */}
        <div className="pointer-events-auto flex flex-col gap-2 p-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-xl w-44 sm:w-48">
          {/* Speed */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
              <Gauge className="w-3.5 h-3.5 text-sky-400" />
              <span>SPEED</span>
            </div>
            <div className="text-sm font-mono font-black tabular-nums text-white">
              {Math.round(stats.speed * 3.2)} <span className="text-[10px] text-slate-500 font-normal">MPH</span>
            </div>
          </div>

          {/* Boost / Turbo Snow-Blower Fuel */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="flex items-center gap-1 text-cyan-400">
                <Zap className="w-3 h-3" />
                <span>{activeAdvantages.overchargeBoostTimer > 0 ? 'OVERCHARGED' : 'TURBO BLOWER'}</span>
              </span>
              <span className="font-mono text-slate-400 text-[10px]">SPACE</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
              <div
                className={`h-full transition-all duration-100 rounded-full ${
                  activeAdvantages.overchargeBoostTimer > 0
                    ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                    : stats.isBoosting
                    ? 'bg-amber-400'
                    : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                }`}
                style={{ width: `${(stats.boostFuel / stats.maxBoostFuel) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Mobile On-Screen Touch Controls */}
        {isMobileTouch && (
          <div className="pointer-events-auto flex items-center justify-between w-full max-w-sm px-2 gap-4">
            <div className="flex gap-2">
              <button
                onTouchStart={() => onTouchSteer(1.0)}
                onTouchEnd={() => onTouchSteer(0)}
                className="w-14 h-14 bg-slate-800/90 active:bg-amber-500 active:text-slate-950 border border-slate-600 rounded-2xl font-black text-lg text-white flex items-center justify-center shadow-lg"
              >
                ◀
              </button>
              <button
                onTouchStart={() => onTouchSteer(-1.0)}
                onTouchEnd={() => onTouchSteer(0)}
                className="w-14 h-14 bg-slate-800/90 active:bg-amber-500 active:text-slate-950 border border-slate-600 rounded-2xl font-black text-lg text-white flex items-center justify-center shadow-lg"
              >
                ▶
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onTouchStart={() => onTouchBoost(true)}
                onTouchEnd={() => onTouchBoost(false)}
                className="w-14 h-14 bg-cyan-600/90 active:bg-cyan-400 border border-cyan-400 rounded-2xl font-black text-xs text-white flex items-center justify-center shadow-lg"
              >
                NITRO
              </button>
              <button
                onTouchStart={() => onTouchThrottle(-0.8)}
                onTouchEnd={() => onTouchThrottle(0)}
                className="w-14 h-14 bg-slate-800/90 active:bg-slate-700 border border-slate-600 rounded-2xl font-black text-xs text-white flex items-center justify-center shadow-lg"
              >
                REV
              </button>
              <button
                onTouchStart={() => onTouchThrottle(1.0)}
                onTouchEnd={() => onTouchThrottle(0)}
                className="w-14 h-14 bg-amber-500 active:bg-amber-400 border border-amber-300 rounded-2xl font-black text-sm text-slate-950 flex items-center justify-center shadow-lg"
              >
                DRIVE
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
