import React, { useState } from 'react';
import { GachaItem, GachaRarity, UpgradesState, PaintColorId, UndercarriageGlowId } from '../types';
import {
  GachaState,
  GachaPullResult,
  loadGachaState,
  saveGachaState,
  executeGachaPull,
  executeTenPull,
  isFreeDailyPullAvailable,
  markFreeDailyPullUsed,
  getGachaOddsBreakdown,
  GACHA_ITEMS
} from '../game/gachaSystem';
import {
  Sparkles,
  X,
  Check,
  Gift,
  HelpCircle,
  Flame,
  Shield,
  ArrowRight,
  CreditCard,
  Plus,
  Scale,
  Percent,
  ShieldCheck,
  CheckCircle2,
  Info,
  ChevronRight,
  Zap,
  Award
} from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface GachaModalProps {
  coins: number;
  upgrades: UpgradesState;
  onUpdateCoins: (newCoins: number) => void;
  onEquipCosmetic: (skinId?: PaintColorId, underglowId?: UndercarriageGlowId) => void;
  onOpenPaymentModal?: () => void;
  onClose: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({
  coins,
  upgrades,
  onUpdateCoins,
  onEquipCosmetic,
  onOpenPaymentModal,
  onClose
}) => {
  const [gachaState, setGachaState] = useState<GachaState>(() => loadGachaState());
  const [activeTab, setActiveTab] = useState<'globe' | 'odds'>('globe');
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const [recentPulls, setRecentPulls] = useState<GachaPullResult[] | null>(null);
  const [freeAvailable, setFreeAvailable] = useState<boolean>(() => isFreeDailyPullAvailable());

  const oddsInfo = getGachaOddsBreakdown(gachaState.pityCounter);

  const handlePullOne = () => {
    const isFree = freeAvailable;
    const cost = isFree ? 0 : 100;
    if (coins < cost) return;

    setIsPulling(true);
    synthAudio.playBoost();

    if (isFree) {
      markFreeDailyPullUsed();
      setFreeAvailable(false);
    } else {
      onUpdateCoins(coins - cost);
    }

    setTimeout(() => {
      const { result, updatedState } = executeGachaPull(gachaState);
      setGachaState(updatedState);
      setRecentPulls([result]);
      setIsPulling(false);

      if (result.item.rarity === 'legendary') {
        synthAudio.playVictory();
      } else if (result.item.rarity === 'epic') {
        synthAudio.playUpgrade();
      } else {
        synthAudio.playCoin();
      }

      if (result.isDuplicate && result.refundCoins > 0) {
        onUpdateCoins((isFree ? coins : coins - cost) + result.refundCoins);
      }
    }, 900);
  };

  const handlePullTen = () => {
    const cost = 900;
    if (coins < cost) return;

    setIsPulling(true);
    synthAudio.playBoost();
    onUpdateCoins(coins - cost);

    setTimeout(() => {
      const { results, updatedState } = executeTenPull(gachaState);
      setGachaState(updatedState);
      setRecentPulls(results);
      setIsPulling(false);

      const hasLegendary = results.some((r) => r.item.rarity === 'legendary');
      if (hasLegendary) {
        synthAudio.playVictory();
      } else {
        synthAudio.playUpgrade();
      }

      // Add duplicate coin refunds
      const totalRefund = results.reduce((sum, r) => sum + (r.isDuplicate ? r.refundCoins : 0), 0);
      if (totalRefund > 0) {
        onUpdateCoins(coins - cost + totalRefund);
      }
    }, 1100);
  };

  const getRarityBadge = (rarity: GachaRarity) => {
    switch (rarity) {
      case 'legendary':
        return (
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-[10px] rounded-full uppercase tracking-wider shadow-md shadow-amber-500/50">
            ★ MYTHIC LEGENDARY
          </span>
        );
      case 'epic':
        return (
          <span className="px-2 py-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-[10px] rounded-full uppercase tracking-wider shadow-md shadow-purple-500/50">
            ◆ EPIC
          </span>
        );
      case 'rare':
        return (
          <span className="px-2 py-0.5 bg-cyan-500 text-slate-950 font-black text-[10px] rounded-full uppercase tracking-wider shadow">
            ▲ RARE
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 bg-slate-700 text-slate-300 font-bold text-[10px] rounded-full uppercase tracking-wider">
            COMMON
          </span>
        );
    }
  };

  const getRarityCardBorder = (rarity: GachaRarity) => {
    switch (rarity) {
      case 'legendary':
        return 'border-amber-400 bg-gradient-to-b from-amber-950/40 to-slate-900 shadow-xl shadow-amber-500/20 ring-1 ring-amber-400';
      case 'epic':
        return 'border-purple-400 bg-gradient-to-b from-purple-950/40 to-slate-900 shadow-xl shadow-purple-500/20';
      case 'rare':
        return 'border-cyan-400 bg-gradient-to-b from-cyan-950/40 to-slate-900 shadow-md';
      default:
        return 'border-slate-800 bg-slate-950/80';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 pointer-events-auto backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl bg-slate-900 border border-amber-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950/80 gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl shadow-inner">
              <Gift className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-wide flex items-center gap-2">
                <span>LUCKY SNOW GLOBE GACHA</span>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-950/80 border border-amber-500/50 px-2 py-0.5 rounded-full">
                  MYTHIC DROPS
                </span>
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Unlock exclusive 24K Yeti Liveries, Aurora finishes, and Neon Underglows
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* View switcher: Globe vs Odds */}
            <div className="flex items-center bg-slate-800/90 p-0.5 rounded-full border border-slate-700">
              <button
                onClick={() => {
                  synthAudio.playUiClick();
                  setActiveTab('globe');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'globe'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Snow Globe</span>
              </button>
              <button
                onClick={() => {
                  synthAudio.playUiClick();
                  setActiveTab('odds');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'odds'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="View dynamic drop rates and percentage odds"
              >
                <Percent className="w-3.5 h-3.5" />
                <span>Odds</span>
              </button>
            </div>

            {/* Coins Balance */}
            <div className="flex items-center gap-2 pl-3 pr-1.5 py-1 bg-slate-800/90 border border-slate-700 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-mono font-bold text-amber-300 text-xs sm:text-sm tabular-nums">{coins}</span>
              <span className="text-[10px] text-slate-400 hidden sm:inline">COINS</span>
              {onOpenPaymentModal && (
                <button
                  onClick={() => {
                    synthAudio.playUiClick();
                    onOpenPaymentModal();
                  }}
                  title="Buy Coins with Stripe / Wix"
                  className="w-5 h-5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full flex items-center justify-center font-black text-xs cursor-pointer transition active:scale-90 ml-0.5"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              )}
            </div>

            <button
              onClick={onClose}
              aria-label="Close Gacha"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'odds' ? (
          /* GACHA ODDS & COMPLIANCE INFORMATIONAL VIEW */
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-left space-y-6">
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-sky-950/40 border border-amber-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-amber-500/20 border border-amber-400/30 rounded-xl text-amber-400 shrink-0">
                  <Scale className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                    <span>GACHA TRANSPARENCY & DROP RATES</span>
                    <span className="text-[10px] bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold px-2 py-0.5 rounded-full uppercase">
                      FTC & Storefront Compliant
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    All probability percentages are mathematically fixed, verifiable, and disclose exact odds per tier and item prior to rolling.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  synthAudio.playUiClick();
                  setActiveTab('globe');
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow transition cursor-pointer whitespace-nowrap self-end sm:self-center"
              >
                Back to Pulls ➔
              </button>
            </div>

            {/* Dynamic Next-Pull Pity Calculator Status */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 shadow-inner">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    Dynamic Pity & Next Pull State
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-slate-400">
                    Current Pity: <strong className="text-white">{gachaState.pityCounter}</strong> pulls
                  </span>
                  <span>·</span>
                  <span className="text-purple-400">
                    Epic in: <strong>{oddsInfo.pullsUntilEpicPity}</strong>
                  </span>
                  <span>·</span>
                  <span className="text-amber-400">
                    Legendary in: <strong>{oddsInfo.pullsUntilLegendaryPity}</strong>
                  </span>
                </div>
              </div>

              {/* Dynamic Status message */}
              {oddsInfo.isLegendaryPityActive ? (
                <div className="p-3 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-400 rounded-xl flex items-center gap-3">
                  <Award className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="text-xs font-black text-amber-300 uppercase tracking-wide block">
                      ★ HARD PITY ACTIVE: 100% MYTHIC LEGENDARY GUARANTEED!
                    </span>
                    <span className="text-[11px] text-amber-200">
                      Your consecutive pull counter has reached 25. Your next pull is guaranteed to award a Mythic Legendary treasure!
                    </span>
                  </div>
                </div>
              ) : oddsInfo.isEpicPityActive ? (
                <div className="p-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400 rounded-xl flex items-center gap-3">
                  <Flame className="w-5 h-5 text-purple-400 shrink-0" />
                  <div>
                    <span className="text-xs font-black text-purple-300 uppercase tracking-wide block">
                      ⚡ SOFT PITY ACTIVE: 25% LEGENDARY / 75% EPIC CHANCE!
                    </span>
                    <span className="text-[11px] text-purple-200">
                      Pity threshold reached (9+ pulls without Epic+). Commons and Rares are eliminated for your next pull!
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-2">
                  <Info className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>
                    Standard probability pool currently applies. Pity counter automatically increments with every pull and resets upon rolling an Epic or Legendary.
                  </span>
                </div>
              )}
            </div>

            {/* Rarity Tiers Drop Rate Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider">
                  Rarity Tier Probability Matrix
                </h4>
                <span className="text-[11px] text-slate-400">
                  Total Pool: {GACHA_ITEMS.length} Unique Collectibles
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {oddsInfo.tiers.map((tier) => (
                  <div
                    key={tier.rarity}
                    className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl hover:border-slate-700 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        {getRarityBadge(tier.rarity)}
                        <span className="text-xs font-black text-white">{tier.label}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs text-slate-400 mr-1.5">Base: {tier.baseRatePercent.toFixed(1)}%</span>
                          <span
                            className={`text-sm font-black font-mono ${
                              tier.isBoosted ? 'text-amber-400' : 'text-white'
                            }`}
                          >
                            Next Pull: {tier.currentRatePercent.toFixed(1)}%
                          </span>
                        </div>
                        {tier.isBoosted && (
                          <span className="px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full uppercase animate-pulse">
                            PITY BOOST
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar of Probability */}
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800 mb-3">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(tier.currentRatePercent, 2))}%`,
                          backgroundColor: tier.colorHex
                        }}
                      />
                    </div>

                    {/* Items in this tier & exact individual probabilities */}
                    <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800/80">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                        <span>Items in Tier Pool ({tier.itemCount}):</span>
                        <span className="font-mono text-slate-300">
                          {tier.perItemChancePercent > 0
                            ? `~${tier.perItemChancePercent.toFixed(2)}% chance each`
                            : '0% on this roll'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {tier.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-950/60 border border-slate-800/50"
                          >
                            {item.valueHex ? (
                              <div
                                className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                                style={{ backgroundColor: item.valueHex }}
                              />
                            ) : (
                              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <span className="text-[11px] font-bold text-slate-200 block truncate">
                                {item.name}
                              </span>
                              <span className="text-[10px] text-slate-400 capitalize block truncate">
                                {item.type} {item.coinAmount ? `(${item.coinAmount}¢)` : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Duplicate Protection:</span>
                        <span className="text-amber-300 font-medium">{tier.duplicateRefundText}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Guarantees & Consumer Rights Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h5 className="text-xs font-black text-white mb-1">10-Pull Blizzard Bundle Guarantee</h5>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {oddsInfo.tenPullGuaranteeRule}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h5 className="text-xs font-black text-white mb-1">100% Duplicate Compensation</h5>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {oddsInfo.duplicateProtectionRule}
                  </p>
                </div>
              </div>
            </div>

            {/* Legal & Compliance Notice Footer */}
            <div className="p-3.5 bg-slate-950 border border-slate-800/80 rounded-2xl text-[11px] text-slate-400 flex items-start gap-3">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-slate-300 font-semibold">{oddsInfo.complianceStatement}</p>
                <p>
                  No gameplay-affecting items or pay-to-win blade upgrades are locked behind gacha rolls. All truck liveries and neon underglows are purely cosmetic. Snowflake Coins can be fully earned free through normal snow clearing, daily challenges, and storm patrol missions.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* STANDARD PULL ARENA */
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center text-center">
            {recentPulls ? (
              <div className="w-full">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    DISCOVERED TREASURES ({recentPulls.length})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        synthAudio.playUiClick();
                        setActiveTab('odds');
                      }}
                      className="text-xs text-slate-400 hover:text-amber-400 transition cursor-pointer flex items-center gap-1 mr-2"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Check Odds</span>
                    </button>
                    <button
                      onClick={() => setRecentPulls(null)}
                      className="text-xs text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                    >
                      ← Pull Again
                    </button>
                  </div>
                </div>

                <div
                  className={`grid gap-3 w-full ${
                    recentPulls.length > 1
                      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                      : 'max-w-md mx-auto'
                  }`}
                >
                  {recentPulls.map((pull, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col justify-between p-3.5 rounded-2xl border text-left transition ${getRarityCardBorder(
                        pull.item.rarity
                      )}`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          {getRarityBadge(pull.item.rarity)}
                        </div>

                        {/* Visual swatch or coin icon */}
                        {pull.item.valueHex ? (
                          <div
                            className="w-full h-14 rounded-xl border border-white/20 mb-2.5 flex items-center justify-center shadow-inner"
                            style={{ backgroundColor: pull.item.valueHex }}
                          >
                            {pull.item.accentHex && (
                              <div
                                className="w-6 h-6 rounded-full border border-black/30"
                                style={{ backgroundColor: pull.item.accentHex }}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-14 rounded-xl bg-slate-800/80 border border-slate-700 mb-2.5 flex items-center justify-center">
                            <Sparkles className="w-6 h-6 text-amber-400" />
                          </div>
                        )}

                        <h4 className="text-xs font-black text-white leading-tight mb-1">{pull.item.name}</h4>
                        <p className="text-[10px] text-slate-400 line-clamp-2 mb-2">{pull.item.description}</p>
                      </div>

                      <div>
                        {pull.isDuplicate ? (
                          <div className="text-[10px] text-amber-300 font-mono font-bold bg-amber-500/10 px-2 py-1 rounded text-center">
                            Duplicate: +{pull.refundCoins} ¢ Refund!
                          </div>
                        ) : pull.item.type === 'skin' && pull.item.skinId ? (
                          <button
                            onClick={() => onEquipCosmetic(pull.item.skinId, undefined)}
                            className={`w-full py-1.5 rounded-lg text-[10px] font-black uppercase transition cursor-pointer flex items-center justify-center gap-1 ${
                              upgrades.paintColor === pull.item.skinId
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            {upgrades.paintColor === pull.item.skinId ? 'EQUIPPED' : 'EQUIP FINISH'}
                          </button>
                        ) : pull.item.type === 'underglow' && pull.item.underglowId ? (
                          <button
                            onClick={() => onEquipCosmetic(undefined, pull.item.underglowId)}
                            className={`w-full py-1.5 rounded-lg text-[10px] font-black uppercase transition cursor-pointer flex items-center justify-center gap-1 ${
                              upgrades.underglow === pull.item.underglowId
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            {upgrades.underglow === pull.item.underglowId ? 'EQUIPPED' : 'EQUIP GLOW'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center my-auto">
                {/* Interactive Shaking 3D Snow Globe Container */}
                <div className="relative mb-5">
                  <div
                    className={`w-36 h-36 md:w-44 md:h-44 rounded-full border-4 border-amber-400/80 bg-gradient-to-b from-sky-400/20 via-sky-600/10 to-amber-500/20 shadow-2xl flex items-center justify-center relative overflow-hidden backdrop-blur-none ${
                      isPulling ? 'animate-bounce' : ''
                    }`}
                  >
                    {/* Floating Flakes inside globe */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-16 h-16 text-amber-300 animate-spin duration-1000" />
                    </div>
                    <div className="text-4xl select-none">❄️</div>
                  </div>
                  {/* Globe Pedestal Base */}
                  <div className="w-24 h-4 bg-amber-600 rounded-b-xl mx-auto shadow-md border-t border-amber-400" />
                </div>

                <h3 className="text-lg font-black text-white mb-1">SNOW GLOBE MYSTERY CRATE</h3>
                <p className="text-xs text-slate-400 max-w-md mb-4 leading-relaxed">
                  Crack open the winter snow globe to reveal exclusive truck cosmetics, neon underglows, or massive coin jackpots!
                </p>

                {/* Pity tracker with direct click to Odds View */}
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono font-semibold text-slate-400 bg-slate-950/70 px-3.5 py-1.5 rounded-full border border-slate-800 mb-5">
                  <span>Pity:</span>
                  <span className="text-purple-400">Epic in {Math.max(1, 9 - gachaState.pityCounter)}</span>
                  <span>·</span>
                  <span className="text-amber-400">Legendary in {Math.max(1, 25 - gachaState.pityCounter)}</span>
                  <span>·</span>
                  <button
                    onClick={() => {
                      synthAudio.playUiClick();
                      setActiveTab('odds');
                    }}
                    className="text-amber-300 hover:text-white underline font-bold cursor-pointer transition flex items-center gap-0.5"
                  >
                    <span>View Odds (%)</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                  {/* 1x Pull */}
                  <button
                    onClick={handlePullOne}
                    disabled={isPulling || (!freeAvailable && coins < 100)}
                    className={`flex-1 py-3 px-4 rounded-2xl font-black text-sm tracking-wide transition cursor-pointer flex flex-col items-center justify-center shadow-lg active:scale-95 ${
                      freeAvailable
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-emerald-500/30 border border-emerald-300'
                        : coins >= 100
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span>{freeAvailable ? 'FREE DAILY PULL' : '1X GLOBE PULL'}</span>
                    <span className="text-[10px] font-mono opacity-80">
                      {freeAvailable ? 'Claim 1 Free Spin' : '100 ¢'}
                    </span>
                  </button>

                  {/* 10x Pull */}
                  <button
                    onClick={handlePullTen}
                    disabled={isPulling || coins < 900}
                    className={`flex-1 py-3 px-4 rounded-2xl font-black text-sm tracking-wide transition cursor-pointer flex flex-col items-center justify-center shadow-lg active:scale-95 border ${
                      coins >= 900
                        ? 'bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white shadow-purple-500/25 border-purple-400/50'
                        : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <span>10X BLIZZARD BUNDLE</span>
                    </span>
                    <span className="text-[10px] font-mono opacity-90">900 ¢ (Guaranteed Rare+)</span>
                  </button>
                </div>

                {/* Real Money Monetization via Stripe or Wix */}
                {onOpenPaymentModal && (
                  <button
                    onClick={() => {
                      synthAudio.playUiClick();
                      onOpenPaymentModal();
                    }}
                    className="mt-4 w-full max-w-md py-2.5 px-3.5 bg-gradient-to-r from-purple-950/70 via-slate-900 to-amber-950/70 hover:from-purple-900 hover:to-amber-900 border border-amber-500/40 rounded-2xl text-xs font-bold text-amber-200 flex items-center justify-between shadow-lg cursor-pointer transition active:scale-98"
                  >
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-amber-400" />
                      <span>Need Coins or Keys? Buy with Stripe or Wix</span>
                    </div>
                    <span className="text-[10px] bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 px-2 py-0.5 rounded-full font-black uppercase">
                      From $0.99
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
