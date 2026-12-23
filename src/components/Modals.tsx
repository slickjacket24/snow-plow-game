import React, { useState } from 'react';
import { PlayerStats, MissionConfig } from '../types';
import { Trophy, Sparkles, RotateCcw, Play, Wrench, Home, Flame, Clock, Award, Send, CheckCircle2 } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenGarage,
  onExitToTitle
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
        <h2 className="text-xl font-black text-white tracking-wider mb-1">PATROL PAUSED</h2>
        <p className="text-xs text-slate-400 mb-6">Engine idling in the warm snow</p>

        <div className="flex flex-col gap-2.5 w-full">
          <button
            onClick={onResume}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>RESUME PATROL (ESC)</span>
          </button>

          <button
            onClick={onRestart}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>RESTART SHIFT</span>
          </button>

          <button
            onClick={onOpenGarage}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Wrench className="w-4 h-4" />
            <span>OUTFITTER & GARAGE</span>
          </button>

          <button
            onClick={onExitToTitle}
            className="w-full py-2.5 bg-slate-950/80 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>RETURN TO TITLE</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  stats: PlayerStats;
  mission: MissionConfig;
  onNextMission: () => void;
  onReplay: () => void;
  onOpenGarage: () => void;
  onOpenGacha: () => void;
  onExitToTitle: () => void;
  onSubmitToLeaderboard?: () => Promise<boolean>;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  stats,
  mission,
  onNextMission,
  onReplay,
  onOpenGarage,
  onOpenGacha,
  onExitToTitle,
  onSubmitToLeaderboard
}) => {
  const [submittedLb, setSubmittedLb] = useState<boolean>(false);
  const [submittingLb, setSubmittingLb] = useState<boolean>(false);
  const isParMet = mission.targetParTime > 0 && stats.timeElapsed <= mission.targetParTime;
  const isHighScore = stats.score >= stats.highScore && stats.score > 0;
  const rewardCoins = Math.floor(mission.rewardCoins * (stats.isDaily ? stats.dailyMultiplier : 1.0));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto">
      <div className="w-full max-w-md bg-slate-900 border border-amber-500/60 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
        {/* Trophy icon */}
        <div className="p-3 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl shadow-xl shadow-amber-500/30 text-slate-950 mb-3">
          <Trophy className="w-8 h-8 fill-current" />
        </div>

        {stats.isDaily ? (
          <div className="mb-2">
            <span className="px-3 py-1 bg-amber-500 text-slate-950 font-black text-xs rounded-full uppercase tracking-wider shadow">
              TODAY'S CHALLENGE CONQUERED!
            </span>
          </div>
        ) : null}

        <h2 className="text-2xl font-black text-white tracking-wider mb-1">
          {stats.isDaily ? mission.title : 'DISTRICT CLEARED!'}
        </h2>

        {isHighScore && (
          <div className="mb-3 px-3 py-1 bg-amber-400/20 border border-amber-400/40 rounded-full text-amber-300 font-bold text-xs flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>NEW ALL-TIME HIGH SCORE!</span>
          </div>
        )}

        <p className="text-xs text-amber-400 font-semibold mb-5">
          {stats.isDaily
            ? 'Incredible run! Your 2.5x high-score and payout have been logged!'
            : 'The alpine residents can travel safely thanks to you!'}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 w-full mb-6">
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">SNOW CLEARED</span>
            <span className="text-xl font-black font-mono text-emerald-400 tabular-nums">
              {stats.percentCleared}%
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">
              FINAL SCORE {stats.isDaily ? '(2.5X)' : ''}
            </span>
            <span className="text-xl font-black font-mono text-white tabular-nums">
              {stats.score.toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">TOP COMBO</span>
            <span className="text-lg font-black font-mono text-amber-400 flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-500" />
              {stats.topCombo.toFixed(1)}x
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">PAYOUT</span>
            <span className="text-lg font-black font-mono text-amber-300 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              +{rewardCoins} ¢
            </span>
          </div>
        </div>

        {/* Global Leaderboard Submission Button */}
        {onSubmitToLeaderboard && stats.score > 0 && (
          <div className="w-full mb-3">
            {submittedLb ? (
              <div className="py-2 px-3 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 shadow">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Score Published to Global Top 10!</span>
              </div>
            ) : (
              <button
                onClick={async () => {
                  setSubmittingLb(true);
                  const ok = await onSubmitToLeaderboard();
                  setSubmittingLb(false);
                  if (ok) setSubmittedLb(true);
                }}
                disabled={submittingLb}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingLb ? 'Posting to Firebase...' : 'POST SCORE TO GLOBAL LEADERBOARD'}</span>
              </button>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 w-full">
          {stats.isDaily && (
            <button
              onClick={onOpenGacha}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>SPIN LUCKY SNOW GLOBE GACHA</span>
            </button>
          )}

          {!stats.isDaily && (
            <button
              onClick={onNextMission}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>CONTINUE TO NEXT MISSION</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              onClick={onOpenGarage}
              className="py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>GARAGE</span>
            </button>

            <button
              onClick={onReplay}
              className="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>REPLAY</span>
            </button>
          </div>

          <button
            onClick={onExitToTitle}
            className="w-full py-2 text-slate-400 hover:text-white font-medium text-xs transition cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};


interface ShiftOverModalProps {
  stats: PlayerStats;
  mission: MissionConfig;
  onRestart: () => void;
  onOpenGarage: () => void;
  onExitToTitle: () => void;
  onSubmitToLeaderboard?: () => Promise<boolean>;
}

export const ShiftOverModal: React.FC<ShiftOverModalProps> = ({
  stats,
  mission,
  onRestart,
  onOpenGarage,
  onExitToTitle,
  onSubmitToLeaderboard
}) => {
  const [submittedLb, setSubmittedLb] = useState<boolean>(false);
  const [submittingLb, setSubmittingLb] = useState<boolean>(false);
  const isHighScore = stats.score >= stats.highScore && stats.score > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto">
      <div className="w-full max-w-md bg-slate-900 border border-rose-500/60 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
        <div className="p-3 bg-gradient-to-br from-rose-500 to-amber-500 rounded-2xl shadow-xl shadow-rose-500/30 text-slate-950 mb-3">
          <Clock className="w-8 h-8" />
        </div>

        <div className="mb-2">
          <span className="px-3 py-1 bg-rose-500/20 border border-rose-400/50 text-rose-300 font-black text-xs rounded-full uppercase tracking-wider">
            SHIFT TIMER HIT 0:00
          </span>
        </div>

        <h2 className="text-2xl font-black text-white tracking-wider mb-1">
          TIME'S UP!
        </h2>

        {isHighScore && (
          <div className="mb-3 px-3 py-1 bg-amber-400/20 border border-amber-400/40 rounded-full text-amber-300 font-bold text-xs flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>NEW HIGH SCORE!</span>
          </div>
        )}

        <p className="text-xs text-slate-300 font-medium mb-5">
          {mission.title}: cleared <strong className="text-cyan-300">{stats.percentCleared}%</strong> of the{' '}
          <strong className="text-white">{mission.targetPercent}%</strong> target. Your coins are banked — upgrade your plow or run it back!
        </p>

        <div className="grid grid-cols-2 gap-3 w-full mb-5">
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">FINAL SCORE</span>
            <span className="text-xl font-black font-mono text-white tabular-nums">
              {stats.score.toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">SNOW CLEARED</span>
            <span className="text-xl font-black font-mono text-cyan-400 tabular-nums">
              {stats.percentCleared}% / {mission.targetPercent}%
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">TOP COMBO</span>
            <span className="text-lg font-black font-mono text-amber-400 flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-500" />
              {stats.topCombo.toFixed(1)}x
            </span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400">COINS BANKED</span>
            <span className="text-lg font-black font-mono text-amber-300 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              {stats.coins.toLocaleString()} ¢
            </span>
          </div>
        </div>

        {onSubmitToLeaderboard && stats.score > 0 && (
          <div className="w-full mb-3">
            {submittedLb ? (
              <div className="py-2 px-3 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 shadow">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Score Published to Global Top 10!</span>
              </div>
            ) : (
              <button
                onClick={async () => {
                  setSubmittingLb(true);
                  const ok = await onSubmitToLeaderboard();
                  setSubmittingLb(false);
                  if (ok) setSubmittedLb(true);
                }}
                disabled={submittingLb}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingLb ? 'Posting to Firebase...' : 'POST SCORE TO GLOBAL LEADERBOARD'}</span>
              </button>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5 w-full">
          <button
            onClick={onRestart}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>RESTART SHIFT</span>
          </button>

          <button
            onClick={onOpenGarage}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>UPGRADE IN GARAGE</span>
          </button>

          <button
            onClick={onExitToTitle}
            className="w-full py-2 text-slate-400 hover:text-white font-medium text-xs transition cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
