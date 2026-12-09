import React, { useState } from 'react';
import { TimeOfDay } from '../types';
import { Sun, Sunset, Moon, Volume2, VolumeX, Wrench, Pause, RotateCcw, ChevronDown, ChevronUp, Trophy } from 'lucide-react';

interface CollapsibleDockProps {
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (mood: TimeOfDay) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenGarage: () => void;
  onOpenCoinStore: () => void;
  onOpenGacha: () => void;
  onOpenAchievements?: () => void;
  onPause: () => void;
  onResetTruck: () => void;
}

export const CollapsibleDock: React.FC<CollapsibleDockProps> = ({
  timeOfDay,
  onChangeTimeOfDay,
  isMuted,
  onToggleMute,
  onOpenGarage,
  onOpenCoinStore,
  onOpenGacha,
  onOpenAchievements,
  onPause,
  onResetTruck
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className="absolute bottom-4 max-sm:bottom-28 left-1/2 z-20 flex flex-col items-center pointer-events-auto transition-transform duration-300 max-w-[94vw]"
      style={{
        transform: `translate(-50%, ${isCollapsed ? 'calc(100% - 24px)' : '0px'})`
      }}
    >
      {/* Collapse / Expand Tab Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        aria-label={isCollapsed ? 'Show Controls' : 'Hide Controls'}
        className="px-3 py-1 bg-slate-900 border-t border-x border-slate-700/80 rounded-t-lg text-[10px] font-bold text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer shadow-md select-none"
      >
        {isCollapsed ? <ChevronUp className="w-3 h-3 text-amber-400" /> : <ChevronDown className="w-3 h-3 text-amber-400" />}
        <span>{isCollapsed ? 'SHOW CONTROLS' : 'HIDE CONTROLS (H)'}</span>
      </button>

      {/* Main Dock Container */}
      <div className="flex flex-wrap items-center justify-center gap-2 p-2 bg-slate-950/95 border border-slate-800 rounded-2xl shadow-2xl">
        {/* Time of Day Lighting Segment */}
        <div className="flex items-center bg-slate-900/90 rounded-xl p-1 border border-slate-800">
          <button
            onClick={() => onChangeTimeOfDay('morning')}
            title="Morning Sunlight"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              timeOfDay === 'morning'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Morning</span>
          </button>

          <button
            onClick={() => onChangeTimeOfDay('sunset')}
            title="Sunset Glow"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              timeOfDay === 'sunset'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sunset className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sunset</span>
          </button>

          <button
            onClick={() => onChangeTimeOfDay('twilight')}
            title="Twilight Night"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              timeOfDay === 'twilight'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Twilight</span>
          </button>
        </div>

        <div className="h-5 w-px bg-slate-800 mx-0.5 hidden sm:block" />

        {/* Coin Bank & Perks */}
        <button
          onClick={onOpenCoinStore}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-amber-300 cursor-pointer shadow-sm active:scale-95 transition"
        >
          <span>BANK</span>
        </button>

        {/* Lucky Gacha */}
        <button
          onClick={onOpenGacha}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-purple-500/40 rounded-xl text-xs font-bold text-purple-300 cursor-pointer shadow-sm active:scale-95 transition"
        >
          <span>GACHA</span>
        </button>

        {/* Milestone Badges */}
        {onOpenAchievements && (
          <button
            onClick={onOpenAchievements}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/40 rounded-xl text-xs font-bold text-amber-300 cursor-pointer shadow-sm active:scale-95 transition"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>BADGES</span>
          </button>
        )}

        {/* Garage Upgrades */}
        <button
          onClick={onOpenGarage}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/40 rounded-xl text-xs font-bold text-amber-400 cursor-pointer shadow-sm active:scale-95 transition"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>GARAGE</span>
        </button>

        {/* Reset Truck Position */}
        <button
          onClick={onResetTruck}
          title="Reset Truck (R)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline font-mono text-[10px]">RESET (R)</span>
        </button>

        {/* Audio Mute */}
        <button
          onClick={onToggleMute}
          title="Toggle Synth Audio"
          className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer transition"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        {/* Pause Button */}
        <button
          onClick={onPause}
          title="Pause (Esc)"
          className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-slate-300 hover:text-white cursor-pointer transition"
        >
          <Pause className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">PAUSE</span>
        </button>
      </div>
    </div>
  );
};
