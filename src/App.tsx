/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GameEngine, FloatingText } from './game/GameEngine';
import {
  GamePhase,
  MissionConfig,
  UpgradesState,
  PlayerStats,
  ComboState,
  TimeOfDay,
  AdvantagePowerUpDef,
  ActiveAdvantages,
  DailyChallengeRecord,
  PaintColorId,
  UndercarriageGlowId,
  AchievementId,
  AchievementDef,
  AchievementsState
} from './types';
import { MISSIONS } from './game/constants';
import { generateDailyChallenge, getDailyRecord } from './game/dailyChallenge';
import { isFreeDailyPullAvailable } from './game/gachaSystem';
import { loadAchievementsState, claimAchievementReward } from './game/achievements';
import { TitleScreen } from './components/TitleScreen';
import { HUD } from './components/HUD';
import { CollapsibleDock } from './components/CollapsibleDock';
import { UpgradeShop } from './components/UpgradeShop';
import { CoinStoreModal } from './components/CoinStoreModal';
import { GachaModal } from './components/GachaModal';
import { AchievementsModal } from './components/AchievementsModal';
import { PaymentModal } from './components/PaymentModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { DailyBonusModal } from './components/DailyBonusModal';
import { LegalModal } from './components/LegalModal';
import { PauseModal, VictoryModal } from './components/Modals';
import { synthAudio } from './audio/SynthAudio';
import { checkUrlPaymentSuccess } from './game/paymentService';
import { submitLeaderboardScore, fetchDailyBonusStatus, DailyBonusData } from './game/firebase';
import { Trophy } from 'lucide-react';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // High-level App State
  const [phase, setPhase] = useState<GamePhase>('title');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [isMobileTouch, setIsMobileTouch] = useState<boolean>(false);

  // Generate today's unique Daily Challenge layout
  const dailyMission = useMemo(() => generateDailyChallenge(), []);
  const [dailyRecord, setDailyRecord] = useState<DailyChallengeRecord>(() =>
    getDailyRecord(dailyMission.dailyDateKey!)
  );

  const [selectedMission, setSelectedMission] = useState<MissionConfig>(dailyMission);

  // Upgrades State
  const [upgrades, setUpgrades] = useState<UpgradesState>({
    bladeTier: 0,
    engineTier: 0,
    spreaderTier: 0,
    tractionTier: 0,
    boostTier: 0,
    paintColor: 'yellow',
    underglow: 'none'
  });

  // HUD Stats State
  const [stats, setStats] = useState<PlayerStats>({
    score: 0,
    highScore: 0,
    coins: 160,
    snowCleared: 0,
    totalSnow: 1000,
    percentCleared: 0,
    topCombo: 1.0,
    boostFuel: 100,
    maxBoostFuel: 100,
    isBoosting: false,
    speed: 0,
    timeElapsed: 0,
    relicsFound: 0,
    totalRelics: 16,
    isDaily: true,
    dailyMultiplier: 2.5
  });

  const [combo, setCombo] = useState<ComboState>({
    multiplier: 1.0,
    streakTimer: 0,
    streakCount: 0,
    hyperMode: false,
    level: 1
  });

  const [activeAdvantages, setActiveAdvantages] = useState<ActiveAdvantages>({
    doubleScoreTimer: 0,
    comboFreezeTimer: 0,
    overchargeBoostTimer: 0,
    relicRadarActive: false
  });

  // Check if free daily spin is available
  const [freeGachaAvailable, setFreeGachaAvailable] = useState<boolean>(() =>
    isFreeDailyPullAvailable()
  );

  // Achievements State
  const [achievementsState, setAchievementsState] = useState<AchievementsState>(() =>
    loadAchievementsState()
  );
  const [unlockedAchievementToast, setUnlockedAchievementToast] = useState<AchievementDef | null>(null);

  // Monetization & Payment Modal State (Stripe & Wix)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [isLeaderboardModalOpen, setIsLeaderboardModalOpen] = useState<boolean>(false);
  const [isDailyBonusModalOpen, setIsDailyBonusModalOpen] = useState<boolean>(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);
  const [dailyBonusData, setDailyBonusData] = useState<DailyBonusData | null>(null);

  const hasStartedPlayRef = useRef(false);
  const dailyBonusPromptedRef = useRef(false);

  // Load daily-bonus status without opening the modal over the title or the game.
  useEffect(() => {
    fetchDailyBonusStatus().then((data) => {
      setDailyBonusData(data);
    });
  }, []);

  // Offer the daily bonus only after the player has started a run and is back on the title screen.
  useEffect(() => {
    if (phase === 'playing') {
      hasStartedPlayRef.current = true;
    }
    if (
      phase === 'title' &&
      hasStartedPlayRef.current &&
      !dailyBonusPromptedRef.current &&
      dailyBonusData?.canClaim
    ) {
      dailyBonusPromptedRef.current = true;
      setIsDailyBonusModalOpen(true);
    }
  }, [phase, dailyBonusData]);

  // Check URL on mount for return from Stripe / Wix checkout
  useEffect(() => {
    const payment = checkUrlPaymentSuccess();
    if (payment) {
      synthAudio.ensureRunning();
      synthAudio.playVictory();
      handleAddCoins(payment.coinsGranted);
      if (engineRef.current) {
        engineRef.current.triggerFloatingText(
          `Verified! +${payment.coinsGranted} Coins & +${payment.bonusKeysGranted} Keys (${payment.packTitle})!`,
          '#22c55e'
        );
      }
    }
  }, []);

  // Detect mobile / touch capabilities
  useEffect(() => {
    const checkTouch = () => {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsMobileTouch(isTouch);
    };
    checkTouch();
  }, []);

  // Initialize WebGL Scene Once
  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new GameEngine(mountRef.current, upgrades);
    engineRef.current = engine;

    // Connect Engine Callbacks
    engine.onStatsChange = (newStats, newCombo) => {
      setStats(newStats);
      setCombo(newCombo);
      setActiveAdvantages({ ...engine.advantages });
    };

    engine.onMissionVictory = (finalStats) => {
      setStats(finalStats);
      setPhase('victory');
      if (finalStats.isDaily && dailyMission.dailyDateKey) {
        setDailyRecord(getDailyRecord(dailyMission.dailyDateKey));
      }
      setAchievementsState(loadAchievementsState());
    };

    engine.onFloatingText = (item) => {
      setFloatingTexts((prev) => [...prev.slice(-4), item]);
      setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((t) => t.id !== item.id));
      }, 1200);
    };

    engine.onAchievementUnlocked = (ach) => {
      setAchievementsState(loadAchievementsState());
      setUnlockedAchievementToast(ach);
      setTimeout(() => {
        setUnlockedAchievementToast((curr) => (curr?.id === ach.id ? null : curr));
      }, 5000);
    };

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcut 'Escape' for pause
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (phase === 'playing') setPhase('paused');
        else if (phase === 'paused') setPhase('playing');
        else if (
          phase === 'shop' ||
          phase === 'coin_store' ||
          phase === 'gacha' ||
          phase === 'achievements'
        ) {
          setPhase(engineRef.current?.phase === 'playing' ? 'playing' : 'title');
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase]);

  // Actions
  const handleStartGame = (mission?: MissionConfig) => {
    const targetMission = mission || selectedMission;
    setSelectedMission(targetMission);
    setPhase('playing');
    if (engineRef.current) {
      engineRef.current.startMission(targetMission);
    }
  };

  const handleToggleMute = () => {
    const muted = synthAudio.toggleMute();
    setIsMuted(muted);
  };

  const handleChangeTimeOfDay = (mood: TimeOfDay) => {
    setTimeOfDay(mood);
    if (engineRef.current) {
      engineRef.current.setTimeOfDayMood(mood);
    }
  };

  const handleApplyUpgrades = (newUpgrades: UpgradesState, newCoins: number) => {
    setUpgrades(newUpgrades);
    setStats((prev) => ({ ...prev, coins: newCoins }));
    if (engineRef.current) {
      engineRef.current.applyUpgrades(newUpgrades);
      engineRef.current.stats.coins = newCoins;
    }
  };

  const handleAddCoins = (amount: number) => {
    setStats((prev) => {
      const newCoins = prev.coins + amount;
      if (engineRef.current) {
        engineRef.current.stats.coins = newCoins;
      }
      return { ...prev, coins: newCoins };
    });
    if (engineRef.current) {
      engineRef.current.triggerFloatingText(`+${amount} Coins Added!`, '#fbbf24');
    }
  };

  const handleGrantCoinsAndKeys = (amountCoins: number, amountKeys: number, title: string) => {
    handleAddCoins(amountCoins);
    if (engineRef.current) {
      engineRef.current.triggerFloatingText(`+${amountCoins} Coins & +${amountKeys} Keys Claimed!`, '#f59e0b');
    }
  };

  const handleClaimAchievement = (achievementId: AchievementId) => {
    const { state, rewardCoins } = claimAchievementReward(achievementId);
    setAchievementsState({ ...state });
    if (engineRef.current) {
      engineRef.current.achievementsState = { ...state };
    }
    if (rewardCoins > 0) {
      handleAddCoins(rewardCoins);
      if (engineRef.current) {
        engineRef.current.triggerFloatingText(`+${rewardCoins} Milestone Coins Claimed!`, '#facc15');
      }
    }
  };

  const handleBuyAdvantage = (powerUp: AdvantagePowerUpDef) => {
    if (stats.coins < powerUp.cost) return;

    const newCoins = stats.coins - powerUp.cost;
    setStats((prev) => ({ ...prev, coins: newCoins }));
    if (engineRef.current) {
      engineRef.current.stats.coins = newCoins;
      engineRef.current.activateAdvantage(powerUp.advantageType, powerUp.durationSec);
      engineRef.current.triggerFloatingText(`${powerUp.name} ACTIVATED!`, '#38bdf8');
    }
    setActiveAdvantages((prev) => ({
      ...prev,
      [powerUp.advantageType]: powerUp.durationSec
    }));
  };

  const handleEquipCosmetic = (skinId?: PaintColorId, underglowId?: UndercarriageGlowId) => {
    const newUpgrades: UpgradesState = {
      ...upgrades,
      paintColor: skinId || upgrades.paintColor,
      underglow: underglowId || upgrades.underglow
    };
    setUpgrades(newUpgrades);
    if (engineRef.current) {
      engineRef.current.applyUpgrades(newUpgrades);
      engineRef.current.triggerFloatingText('Cosmetic Equipped!', '#c084fc');
    }
  };

  const handleResetTruck = () => {
    if (engineRef.current) {
      engineRef.current.vehicle.position.y = 0.5;
      engineRef.current.vehicle.rotationY = 0;
      engineRef.current.vehicle.speed = 0;
      engineRef.current.vehicle.velocity.set(0, 0, 0);
      engineRef.current.triggerFloatingText('Truck Repositioned!', '#38bdf8');
    }
  };

  const handleNextMission = () => {
    const currentIdx = MISSIONS.findIndex((m) => m.id === selectedMission.id);
    const nextIdx = (currentIdx + 1) % MISSIONS.length;
    const nextMission = MISSIONS[nextIdx];
    setSelectedMission(nextMission);
    handleStartGame(nextMission);
  };

  const handleRestartShift = () => {
    setPhase('playing');
    if (engineRef.current) {
      engineRef.current.resetCurrentShift();
    }
  };

  // Touch handlers
  const handleTouchSteer = (dir: number) => {
    if (engineRef.current) engineRef.current.touchInputs.steer = dir;
  };

  const handleTouchThrottle = (dir: number) => {
    if (engineRef.current) engineRef.current.touchInputs.throttle = dir;
  };

  const handleTouchBoost = (active: boolean) => {
    if (engineRef.current) engineRef.current.touchInputs.boost = active;
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950">
      {/* Isolated Three.js WebGL Canvas Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0 pointer-events-auto" />

      {/* Floating Score / Combo Banner Notifications */}
      <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center">
        {floatingTexts.map((item) => (
          <div
            key={item.id}
            className="absolute font-black text-xl md:text-2xl drop-shadow-lg tracking-wider animate-out fade-out slide-out-to-top duration-1000 fill-mode-forwards"
            style={{
              color: item.color,
              textShadow: '0 2px 8px rgba(0,0,0,0.8)'
            }}
          >
            {item.text}
          </div>
        ))}
      </div>

      {/* Floating Milestone Badge Unlocked Toast Notification */}
      {unlockedAchievementToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-slate-900 via-amber-950/90 to-slate-900 border-2 border-amber-400 rounded-2xl shadow-[0_0_30px_rgba(251,191,36,0.6)] animate-in slide-in-from-top duration-300">
          <div className="p-2 bg-amber-500/20 border border-amber-400 rounded-xl text-amber-400">
            <Trophy className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                MILESTONE BADGE UNLOCKED!
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded border border-amber-500/40">
                +{unlockedAchievementToast.rewardCoins} ¢
              </span>
            </div>
            <div className="text-sm font-black text-white">{unlockedAchievementToast.title}</div>
            <div className="text-xs text-slate-300 max-w-xs truncate">{unlockedAchievementToast.description}</div>
          </div>
          <button
            onClick={() => {
              synthAudio.playBadgeClaim();
              handleClaimAchievement(unlockedAchievementToast.id);
              setUnlockedAchievementToast(null);
            }}
            className="ml-2 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow cursor-pointer transition active:scale-95 whitespace-nowrap"
          >
            CLAIM NOW
          </button>
        </div>
      )}

      {/* PHASE 1: TITLE SCREEN */}
      {phase === 'title' && (
        <TitleScreen
          selectedMission={selectedMission}
          dailyMission={dailyMission}
          dailyRecord={dailyRecord}
          highScore={stats.highScore}
          achievementsState={achievementsState}
          onSelectMission={setSelectedMission}
          onStartGame={() => handleStartGame()}
          onOpenGarage={() => setPhase('shop')}
          onOpenGacha={() => setPhase('gacha')}
          onOpenCoinStore={() => setPhase('coin_store')}
          onOpenAchievements={() => setPhase('achievements')}
          onClaimAchievement={handleClaimAchievement}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          totalCoins={stats.coins}
          freeGachaAvailable={freeGachaAvailable}
          onOpenPaymentModal={() => setIsPaymentModalOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardModalOpen(true)}
          onOpenDailyBonus={() => setIsDailyBonusModalOpen(true)}
          dailyBonusAvailable={Boolean(dailyBonusData?.canClaim)}
          onOpenLegal={() => setIsLegalModalOpen(true)}
          currentBladeTier={upgrades.bladeTier}
        />
      )}

      {/* PHASE 2: PLAYING HUD & DOCK */}
      {(phase === 'playing' || phase === 'paused') && (
        <>
          <HUD
            stats={stats}
            combo={combo}
            mission={selectedMission}
            activeAdvantages={activeAdvantages}
            onPause={() => setPhase('paused')}
            onOpenCoinStore={() => setPhase('coin_store')}
            isMobileTouch={isMobileTouch}
            onTouchSteer={handleTouchSteer}
            onTouchThrottle={handleTouchThrottle}
            onTouchBoost={handleTouchBoost}
          />

          <CollapsibleDock
            timeOfDay={timeOfDay}
            onChangeTimeOfDay={handleChangeTimeOfDay}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onOpenGarage={() => setPhase('shop')}
            onOpenCoinStore={() => setPhase('coin_store')}
            onOpenGacha={() => setPhase('gacha')}
            onOpenAchievements={() => setPhase('achievements')}
            onPause={() => setPhase('paused')}
            onResetTruck={handleResetTruck}
          />
        </>
      )}

      {/* PHASE 3: PAUSE MODAL */}
      {phase === 'paused' && (
        <PauseModal
          onResume={() => setPhase('playing')}
          onRestart={handleRestartShift}
          onOpenGarage={() => setPhase('shop')}
          onExitToTitle={() => {
            setPhase('title');
            if (engineRef.current) engineRef.current.phase = 'title';
          }}
        />
      )}

      {/* PHASE 4: VICTORY MODAL */}
      {phase === 'victory' && (
        <VictoryModal
          stats={stats}
          mission={selectedMission}
          onNextMission={handleNextMission}
          onReplay={handleRestartShift}
          onOpenGarage={() => setPhase('shop')}
          onOpenGacha={() => setPhase('gacha')}
          onExitToTitle={() => {
            setPhase('title');
            if (engineRef.current) engineRef.current.phase = 'title';
          }}
          onSubmitToLeaderboard={async () => {
            const res = await submitLeaderboardScore({
              score: stats.score,
              percentCleared: stats.percentCleared,
              bladeTier: upgrades.bladeTier
            });
            if (res.success && engineRef.current) {
              engineRef.current.triggerFloatingText('Score Posted to Global Top 10!', '#38bdf8');
            }
            return res.success;
          }}
        />
      )}

      {/* PHASE 5: UPGRADE GARAGE SHOP MODAL */}
      {phase === 'shop' && (
        <UpgradeShop
          upgrades={upgrades}
          coins={stats.coins}
          onApplyUpgrades={handleApplyUpgrades}
          onClose={() => {
            setPhase(engineRef.current?.phase === 'playing' ? 'playing' : 'title');
          }}
        />
      )}

      {/* PHASE 6: COIN STORE & ADVANTAGES SHOP */}
      {phase === 'coin_store' && (
        <CoinStoreModal
          coins={stats.coins}
          activeAdvantages={activeAdvantages}
          onAddCoins={handleAddCoins}
          onBuyAdvantage={handleBuyAdvantage}
          onOpenPaymentModal={() => setIsPaymentModalOpen(true)}
          onClose={() => {
            setPhase(engineRef.current?.phase === 'playing' ? 'playing' : 'title');
          }}
        />
      )}

      {/* PHASE 7: LUCKY SNOW GLOBE GACHA */}
      {phase === 'gacha' && (
        <GachaModal
          coins={stats.coins}
          upgrades={upgrades}
          onUpdateCoins={(newCoins) => {
            setStats((prev) => ({ ...prev, coins: newCoins }));
            if (engineRef.current) engineRef.current.stats.coins = newCoins;
          }}
          onEquipCosmetic={handleEquipCosmetic}
          onOpenPaymentModal={() => setIsPaymentModalOpen(true)}
          onClose={() => {
            setPhase(engineRef.current?.phase === 'playing' ? 'playing' : 'title');
            setFreeGachaAvailable(isFreeDailyPullAvailable());
          }}
        />
      )}

      {/* PHASE 8: MILESTONE ACHIEVEMENTS MODAL */}
      {phase === 'achievements' && (
        <AchievementsModal
          achievementsState={achievementsState}
          onClaimReward={handleClaimAchievement}
          onClose={() => {
            setPhase(engineRef.current?.phase === 'playing' ? 'playing' : 'title');
          }}
        />
      )}

      {/* STRIPE & WIX REAL MONETIZATION & CREATOR SETUP MODAL */}
      {isPaymentModalOpen && (
        <PaymentModal
          onClose={() => setIsPaymentModalOpen(false)}
          onGrantCoinsAndKeys={(c, k, title) => {
            handleGrantCoinsAndKeys(c, k, title);
            setIsPaymentModalOpen(false);
          }}
        />
      )}

      {/* GLOBAL TOP 10 FIREBASE LEADERBOARD MODAL */}
      {isLeaderboardModalOpen && (
        <LeaderboardModal
          onClose={() => setIsLeaderboardModalOpen(false)}
          playerBestScore={stats.highScore}
          currentBladeTier={upgrades.bladeTier}
        />
      )}

      {/* 24-HOUR DAILY LOGIN BONUS MODAL (FIRESTORE PERSISTENT) */}
      {isDailyBonusModalOpen && (
        <DailyBonusModal
          onClose={() => setIsDailyBonusModalOpen(false)}
          onAwardCoins={(coins) => {
            handleAddCoins(coins);
            if (engineRef.current) {
              engineRef.current.triggerFloatingText(`+${coins} Daily Bonus Coins!`, '#fbbf24');
            }
          }}
          onClaimSuccess={(_coins, _newStreak) => {
            fetchDailyBonusStatus().then(setDailyBonusData);
          }}
        />
      )}

      {/* LEGAL NOTICE, PRIVACY POLICY & GACHA ODDS MODAL */}
      {isLegalModalOpen && (
        <LegalModal onClose={() => setIsLegalModalOpen(false)} />
      )}
    </div>
  );
}
