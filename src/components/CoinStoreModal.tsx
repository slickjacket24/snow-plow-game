import React from 'react';
import { AdvantagePowerUpDef, ActiveAdvantages } from '../types';
import { ADVANTAGE_POWERUPS } from '../game/constants';
import { Sparkles, X, Zap, Snowflake, Compass } from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface CoinStoreModalProps {
  coins: number;
  activeAdvantages: ActiveAdvantages;
  onBuyAdvantage: (powerUp: AdvantagePowerUpDef) => void;
  onClose: () => void;
}

export const CoinStoreModal: React.FC<CoinStoreModalProps> = ({
  coins,
  activeAdvantages,
  onBuyAdvantage,
  onClose
}) => {
  const getPowerUpIcon = (id: string) => {
    switch (id) {
      case 'double_score': return <Sparkles className="w-5 h-5 text-amber-400" />;
      case 'combo_freeze': return <Snowflake className="w-5 h-5 text-sky-400" />;
      case 'turbo_overcharge': return <Zap className="w-5 h-5 text-cyan-400" />;
      case 'relic_radar': return <Compass className="w-5 h-5 text-emerald-400" />;
      default: return <Sparkles className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-amber-500/60 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 p-3 sm:p-5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-wide flex items-center gap-2 whitespace-nowrap">
                <span className="sm:hidden">PERKS</span>
                <span className="hidden sm:inline">BLIZZARD PERKS</span>
              </h2>
              <p className="hidden sm:block text-xs text-slate-400">Spend the Snowflake Coins you earn plowing on high-score boosts</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/90 border border-slate-700 rounded-full">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-mono font-bold text-amber-300 text-sm tabular-nums">{coins}</span>
              <span className="hidden sm:inline text-[10px] text-slate-400">COINS</span>
            </div>

            <button
              onClick={onClose}
              aria-label="Close Store"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {(
            <div className="space-y-4">
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-300">
                Spend your Snowflake Coins on high-score advantages that activate immediately during your snow patrol shift!
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ADVANTAGE_POWERUPS.map((powerUp) => {
                  const canAfford = coins >= powerUp.cost;
                  const currentTimer = activeAdvantages[powerUp.advantageType as keyof ActiveAdvantages];
                  const isActive = typeof currentTimer === 'number' ? currentTimer > 0 : !!currentTimer;

                  return (
                    <div
                      key={powerUp.id}
                      className={`flex flex-col justify-between p-4 rounded-2xl border transition ${
                        isActive
                          ? 'bg-amber-500/10 border-amber-400 shadow-md ring-1 ring-amber-400/50'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl">
                          {getPowerUpIcon(powerUp.id)}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <h3 className="text-sm font-black text-white">{powerUp.name}</h3>
                            {isActive && typeof currentTimer === 'number' && (
                              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full">
                                {Math.ceil(currentTimer)}s ACTIVE
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">{powerUp.description}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => onBuyAdvantage(powerUp)}
                        disabled={!canAfford}
                        className={`w-full py-2.5 rounded-xl text-xs font-black tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>ACTIVATE FOR {powerUp.cost} ¢</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
