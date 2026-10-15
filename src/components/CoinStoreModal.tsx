import React, { useState } from 'react';
import { CoinPackDef, AdvantagePowerUpDef, ActiveAdvantages } from '../types';
import { COIN_PACKS, ADVANTAGE_POWERUPS } from '../game/constants';
import { Sparkles, X, Check, Zap, Snowflake, Compass, CreditCard, ShieldCheck } from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface CoinStoreModalProps {
  coins: number;
  activeAdvantages: ActiveAdvantages;
  onAddCoins: (amount: number) => void;
  onBuyAdvantage: (powerUp: AdvantagePowerUpDef) => void;
  onOpenPaymentModal?: () => void;
  onClose: () => void;
}

export const CoinStoreModal: React.FC<CoinStoreModalProps> = ({
  coins,
  activeAdvantages,
  onAddCoins,
  onBuyAdvantage,
  onOpenPaymentModal,
  onClose
}) => {
  const [tab, setTab] = useState<'packs' | 'advantages'>('packs');
  const [boughtPackId, setBoughtPackId] = useState<string | null>(null);

  const handleBuyPack = (pack: CoinPackDef) => {
    const total = pack.coins + pack.bonusCoins;
    synthAudio.playUpgrade();
    setBoughtPackId(pack.id);
    onAddCoins(total);
    setTimeout(() => setBoughtPackId(null), 1400);
  };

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
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl">
              <CreditCard className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                <span>BLIZZARD BANK & ADVANTAGES</span>
                <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2 py-0.5 rounded-full">
                  OFFICIAL ALPINE VAULT
                </span>
              </h2>
              <p className="text-xs text-slate-400">Stock up on Snowflake Coins and high-score advantage boosts</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/90 border border-slate-700 rounded-full">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-mono font-bold text-amber-300 text-sm tabular-nums">{coins}</span>
              <span className="text-[10px] text-slate-400">COINS</span>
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

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 px-6">
          <button
            onClick={() => setTab('packs')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'packs'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>COIN BUNDLES (GET COINS)</span>
          </button>
          <button
            onClick={() => setTab('advantages')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'advantages'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>SCORE ADVANTAGES & PERKS</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {tab === 'packs' ? (
            <div className="space-y-4">
              {onOpenPaymentModal && (
                <div className="p-3.5 bg-gradient-to-r from-amber-950/60 via-slate-900 to-purple-950/60 border border-amber-500/50 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white">STRIPE & WIX REAL MONETIZATION</h4>
                      <p className="text-[11px] text-slate-300">
                        Connect your Stripe dashboard or Wix store to accept real credit cards and Apple Pay!
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      synthAudio.playUiClick();
                      onOpenPaymentModal();
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow cursor-pointer transition active:scale-95 whitespace-nowrap"
                  >
                    Stripe / Wix Hub
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {COIN_PACKS.map((pack) => {
                  const isBought = boughtPackId === pack.id;
                  const total = pack.coins + pack.bonusCoins;

                  return (
                    <div
                      key={pack.id}
                      className={`relative flex flex-col justify-between p-4 rounded-2xl border transition ${
                        pack.popular
                          ? 'bg-gradient-to-b from-slate-900 to-amber-950/30 border-amber-400 shadow-lg ring-1 ring-amber-400/50'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      {pack.badge && (
                        <div className="absolute -top-2.5 right-3 px-2 py-0.5 bg-amber-500 text-slate-950 font-black text-[9px] rounded-full uppercase tracking-wider shadow">
                          {pack.badge}
                        </div>
                      )}

                      <div>
                        <div className="text-xs font-bold text-slate-400 mb-1">{pack.title}</div>
                        <div className="flex items-baseline gap-1.5 my-2">
                          <span className="text-2xl font-black font-mono text-white tabular-nums">
                            +{total.toLocaleString()}
                          </span>
                          <span className="text-xs font-bold text-amber-400">¢</span>
                        </div>
                        {pack.bonusCoins > 0 && (
                          <div className="text-[10px] text-emerald-400 font-semibold mb-3">
                            Includes +{pack.bonusCoins} Bonus Coins!
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleBuyPack(pack)}
                        className={`w-full py-2.5 rounded-xl font-black text-xs tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                          isBought
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                        }`}
                      >
                        {isBought ? (
                          <>
                            <Check className="w-4 h-4" /> ADDED!
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{pack.priceLabel}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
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
