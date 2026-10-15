import React, { useState } from 'react';
import { UpgradesState, PaintColorId } from '../types';
import { UPGRADE_CATEGORIES, PAINT_COLORS } from '../game/constants';
import { Sparkles, X, Check, Snowflake, Zap, Flame, CircleDot, Wind, Palette } from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface UpgradeShopProps {
  upgrades: UpgradesState;
  coins: number;
  onApplyUpgrades: (newUpgrades: UpgradesState, newCoins: number) => void;
  onClose: () => void;
}

export const UpgradeShop: React.FC<UpgradeShopProps> = ({
  upgrades,
  coins,
  onApplyUpgrades,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'parts' | 'paint'>('parts');

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'bladeTier': return <Snowflake className="w-4 h-4 text-sky-400" />;
      case 'engineTier': return <Zap className="w-4 h-4 text-amber-400" />;
      case 'spreaderTier': return <Flame className="w-4 h-4 text-rose-400" />;
      case 'tractionTier': return <CircleDot className="w-4 h-4 text-emerald-400" />;
      case 'boostTier': return <Wind className="w-4 h-4 text-cyan-400" />;
      default: return <Sparkles className="w-4 h-4 text-amber-400" />;
    }
  };

  const handlePurchaseTier = (catId: keyof Omit<UpgradesState, 'paintColor' | 'underglow'>, tierIdx: number, cost: number) => {
    if (coins < cost) return;
    const newUpgrades = { ...upgrades, [catId]: tierIdx };
    const newCoins = coins - cost;
    synthAudio.playUpgrade();
    onApplyUpgrades(newUpgrades, newCoins);
  };

  const handleSelectPaint = (colorId: PaintColorId, cost: number) => {
    if (upgrades.paintColor === colorId) return;
    if (coins < cost) return;
    const newUpgrades = { ...upgrades, paintColor: colorId };
    const newCoins = coins - cost;
    if (cost > 0) synthAudio.playUpgrade();
    onApplyUpgrades(newUpgrades, newCoins);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 border border-amber-500/40 rounded-xl">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide">ALPINE OUTFITTER & GARAGE</h2>
              <p className="text-xs text-slate-400">Upgrade your plow blade, powertrain, and custom finishes</p>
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
              aria-label="Close Garage"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 px-6">
          <button
            onClick={() => setActiveTab('parts')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'parts'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Snowflake className="w-4 h-4" />
            <span>MECHANICAL UPGRADES</span>
          </button>
          <button
            onClick={() => setActiveTab('paint')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'paint'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>CUSTOM LIVERY & PAINTS</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {activeTab === 'parts' ? (
            UPGRADE_CATEGORIES.map((category) => {
              const currentTier = (upgrades[category.id as keyof Omit<UpgradesState, 'paintColor' | 'underglow'>] as number) || 0;
              return (
                <div key={category.id} className="p-4 bg-slate-950/60 border border-slate-800/90 rounded-2xl">
                  <div className="flex items-center gap-2 mb-3">
                    {getCategoryIcon(category.id)}
                    <h3 className="text-sm font-bold text-white tracking-wide">{category.name}</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {category.tiers.map((tier, idx) => {
                      const isEquipped = currentTier === idx;
                      const isPurchasable = idx === currentTier + 1;
                      const canAfford = coins >= tier.cost;

                      return (
                        <div
                          key={idx}
                          className={`flex flex-col justify-between p-3 rounded-xl border transition ${
                            isEquipped
                              ? 'bg-amber-500/10 border-amber-400 shadow-sm'
                              : 'bg-slate-900/60 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                                TIER {idx + 1}
                              </span>
                              {isEquipped && (
                                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full">
                                  <Check className="w-3 h-3" /> EQUIPPED
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-white leading-tight mb-1">
                              {tier.title}
                            </div>
                            <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                              {tier.desc}
                            </p>
                            <div className="text-[10px] font-mono text-sky-400 font-semibold mb-3">
                              {tier.statBonus}
                            </div>
                          </div>

                          {!isEquipped && (
                            <button
                              disabled={!isPurchasable || !canAfford}
                              onClick={() => handlePurchaseTier(category.id as keyof Omit<UpgradesState, 'paintColor' | 'underglow'>, idx, tier.cost)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                isPurchasable && canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md'
                                  : idx <= currentTier
                                  ? 'bg-slate-800 text-slate-400 cursor-default'
                                  : 'bg-slate-800/60 text-slate-600 border border-slate-800 cursor-not-allowed'
                              }`}
                            >
                              {idx <= currentTier ? (
                                'UNLOCKED'
                              ) : isPurchasable ? (
                                <>
                                  <Sparkles className="w-3 h-3 text-amber-900" />
                                  <span>UPGRADE {tier.cost} ¢</span>
                                </>
                              ) : (
                                `REQUIRES TIER ${idx}`
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {PAINT_COLORS.map((paint) => {
                const isSelected = upgrades.paintColor === paint.id;
                const canAfford = coins >= paint.cost;

                return (
                  <div
                    key={paint.id}
                    className={`flex flex-col justify-between p-4 rounded-2xl border transition ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-400 shadow-md ring-1 ring-amber-400/50'
                        : 'bg-slate-950/60 border-slate-800'
                    }`}
                  >
                    <div>
                      {/* Color Preview Swatch */}
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-10 h-10 rounded-xl shadow-md border border-white/20 flex items-center justify-center"
                          style={{ backgroundColor: paint.hex }}
                        >
                          <div
                            className="w-4 h-4 rounded-full border border-black/30"
                            style={{ backgroundColor: paint.bladeHex }}
                          />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white">{paint.name}</div>
                          <div className="text-[11px] text-slate-400">Custom Cab & Blade finish</div>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectPaint(paint.id, paint.cost)}
                      disabled={isSelected || (!isSelected && paint.cost > 0 && !canAfford)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-400/20 text-amber-400 border border-amber-400/40 cursor-default'
                          : paint.cost === 0 || canAfford
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                          : 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> APPLIED
                        </>
                      ) : paint.cost === 0 ? (
                        'EQUIP FINISH'
                      ) : (
                        `UNLOCK FOR ${paint.cost} ¢`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
