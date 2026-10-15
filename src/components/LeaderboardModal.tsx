import React, { useState, useEffect } from 'react';
import {
  Trophy,
  X,
  RotateCw,
  Sparkles,
  Award,
  Crown,
  Snowflake,
  User,
  Check,
  Flame,
  ShieldCheck,
  Send
} from 'lucide-react';
import {
  LeaderboardEntry,
  fetchTopLeaderboard,
  getPlayerCallsign,
  savePlayerCallsign,
  submitLeaderboardScore
} from '../game/firebase';
import { synthAudio } from '../audio/SynthAudio';

interface LeaderboardModalProps {
  onClose: () => void;
  playerBestScore: number;
  currentBladeTier?: number;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  onClose,
  playerBestScore,
  currentBladeTier = 1
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isLive, setIsLive] = useState<boolean>(false);
  const [callsign, setCallsign] = useState<string>(getPlayerCallsign());
  const [editingCallsign, setEditingCallsign] = useState<boolean>(false);
  const [tempCallsign, setTempCallsign] = useState<string>(callsign);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const loadScores = async () => {
    setLoading(true);
    try {
      const res = await fetchTopLeaderboard(10);
      setEntries(res.entries);
      setIsLive(res.isLive);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScores();
  }, []);

  const handleSaveCallsign = () => {
    const saved = savePlayerCallsign(tempCallsign);
    setCallsign(saved);
    setEditingCallsign(false);
    synthAudio.playUiClick();
  };

  const handleSubmitCurrentBest = async () => {
    if (playerBestScore <= 0 || submitting) return;
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      const res = await submitLeaderboardScore({
        score: playerBestScore,
        percentCleared: 100,
        bladeTier: currentBladeTier,
        playerName: callsign
      });
      if (res.success) {
        synthAudio.playFanfare();
        setSubmitMessage('Score verified and published to Global Firebase Leaderboard!');
        await loadScores();
      } else {
        setSubmitMessage(res.error || 'Failed to submit score.');
      }
    } catch {
      setSubmitMessage('Network error submitting score.');
    } finally {
      setSubmitting(false);
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-400 text-slate-950 font-black text-sm shadow-[0_0_12px_rgba(251,191,36,0.6)]">
          <Crown className="w-4 h-4 fill-slate-950" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-300 text-slate-950 font-black text-sm shadow-md">
          #2
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-700 text-amber-100 font-black text-sm shadow-md">
          #3
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-800 text-slate-400 font-mono text-xs font-bold">
        #{rank}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border-2 border-amber-500/50 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-400/50 rounded-xl text-amber-400">
              <Trophy className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-wide">
                  GLOBAL LEADERBOARD
                </h2>
                <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full text-[10px] font-black uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  {isLive ? 'FIREBASE LIVE' : 'SYNCED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Top 10 highest snow-plowing scores recorded across all alpine resort patrols
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                synthAudio.playUiClick();
                loadScores();
              }}
              disabled={loading}
              title="Refresh Leaderboard"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Player Callsign Bar */}
        <div className="px-4 py-2.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-amber-400" />
            <span className="text-slate-400 font-medium">Your Pilot Callsign:</span>
            {editingCallsign ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={24}
                  value={tempCallsign}
                  onChange={(e) => setTempCallsign(e.target.value)}
                  className="px-2 py-1 bg-slate-800 border border-amber-400 text-white font-bold rounded text-xs focus:outline-none"
                  placeholder="Enter Callsign"
                  autoFocus
                />
                <button
                  onClick={handleSaveCallsign}
                  className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <strong className="text-amber-300 font-bold tracking-wide">{callsign}</strong>
                <button
                  onClick={() => {
                    setTempCallsign(callsign);
                    setEditingCallsign(true);
                  }}
                  className="text-[10px] text-slate-400 hover:text-amber-300 underline cursor-pointer ml-1"
                >
                  Edit
                </button>
              </div>
            )}
          </div>

          {playerBestScore > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Personal Best:</span>
              <span className="text-amber-400 font-mono font-black">{playerBestScore.toLocaleString()} PTS</span>
              <button
                onClick={handleSubmitCurrentBest}
                disabled={submitting}
                className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-[11px] rounded-lg transition active:scale-95 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>{submitting ? 'Posting...' : 'Post to Leaderboard'}</span>
              </button>
            </div>
          )}
        </div>

        {submitMessage && (
          <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{submitMessage}</span>
          </div>
        )}

        {/* Top 10 Table */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-2 flex-1">
          {loading && entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
              <RotateCw className="w-8 h-8 animate-spin text-amber-400" />
              <p className="text-sm font-semibold">Connecting to Firebase Cloud Firestore...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <Trophy className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-semibold">No high scores registered yet.</p>
              <p className="text-xs mt-1">Be the first plow operator to complete a run and claim #1!</p>
            </div>
          ) : (
            entries.slice(0, 10).map((entry, index) => {
              const rank = index + 1;
              const isCurrentUser = entry.playerName.toLowerCase() === callsign.toLowerCase();

              return (
                <div
                  key={entry.id || `${entry.playerName}-${index}`}
                  className={`flex items-center justify-between p-3 rounded-xl border transition ${
                    rank === 1
                      ? 'bg-amber-950/40 border-amber-400/80 shadow-[0_0_15px_rgba(251,191,36,0.25)]'
                      : rank === 2
                      ? 'bg-slate-800/80 border-slate-400/60'
                      : rank === 3
                      ? 'bg-amber-950/20 border-amber-600/40'
                      : isCurrentUser
                      ? 'bg-sky-950/40 border-sky-400/60'
                      : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {getRankBadge(rank)}

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white text-sm sm:text-base">
                          {entry.playerName}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/40 px-1.5 py-0.2 rounded font-bold">
                            YOU
                          </span>
                        )}
                        {rank === 1 && (
                          <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-1.5 py-0.2 rounded uppercase">
                            CHAMPION
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span className="flex items-center gap-1 text-sky-400">
                          <Snowflake className="w-3 h-3" />
                          <span>{entry.percentCleared}% Cleared</span>
                        </span>
                        <span>·</span>
                        <span className="text-amber-400 font-medium">
                          Tier {entry.bladeTier} Blade
                        </span>
                        <span>·</span>
                        <span className="text-slate-500">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg sm:text-xl font-black font-mono text-amber-400 tabular-nums">
                      {entry.score.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                      POINTS
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Scores sync continuously with Firebase Cloud Firestore.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
