import React from 'react';
import { X, ShieldCheck, Scale, FileText, CheckCircle2 } from 'lucide-react';

interface LegalModalProps {
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-left">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 border border-amber-400/40 rounded-xl text-amber-400">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Legal Notice, Fair Play & Gacha Odds
              </h2>
              <p className="text-xs text-slate-400">
                Terms of Service, Privacy Policy & Transparent RNG Drop Rates
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed">
          {/* Section 1: Gacha Odds */}
          <section className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
            <h3 className="text-sm font-black text-amber-300 flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Gacha Transparency & Official Drop Rates</span>
            </h3>
            <p className="mb-2 text-slate-300">
              In accordance with international consumer transparency standards for random in-game item rewards:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-700">
                <div className="text-[10px] text-slate-400 uppercase">Common</div>
                <div className="text-sm font-black text-slate-200">60.0%</div>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-sky-500/40">
                <div className="text-[10px] text-sky-400 uppercase">Rare</div>
                <div className="text-sm font-black text-sky-300">25.0%</div>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-purple-500/40">
                <div className="text-[10px] text-purple-400 uppercase">Epic</div>
                <div className="text-sm font-black text-purple-300">11.0%</div>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-amber-500/40">
                <div className="text-[10px] text-amber-400 uppercase">Legendary</div>
                <div className="text-sm font-black text-amber-300">4.0%</div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-amber-200/80">
              ⚡ <strong>Pity System Protection</strong>: Guaranteed Epic or higher at 9 pulls without one (with 25% Legendary / 75% Epic rate); guaranteed 100% Mythic Legendary at 25 pulls. 10-Pull Blizzard Bundles guarantee at least 1 Rare+.
            </p>
          </section>

          {/* Section 2: Core Free-to-Play Guarantee */}
          <section>
            <h3 className="text-sm font-black text-white flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Free-to-Play Guarantee</span>
            </h3>
            <p>
              Frostplow is 100% free to play. All standard snow plowing, mountain patrols, daily challenges, high score leaderboards, and basic upgrades can be fully enjoyed and unlocked through standard in-game progression without making any purchases.
            </p>
          </section>

          {/* Section 3: Payments & Monetization */}
          <section>
            <h3 className="text-sm font-black text-white flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Stripe & Wix Purchases</span>
            </h3>
            <p>
              In-game coin packs and gacha tokens can optionally be purchased via Stripe Payment Links and Wix Stores. Real payments are processed directly by authorized payment gateways. Digital game items, skins, and coins are virtual items with no real-world monetary value and are not redeemable for legal tender.
            </p>
          </section>

          {/* Section 4: Privacy Policy */}
          <section>
            <h3 className="text-sm font-black text-white flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Privacy Policy</span>
            </h3>
            <p>
              We value your privacy. We do not collect, track, or sell personal identifying information. The game utilizes anonymous Firebase Authentication and Cloud Firestore purely to store high scores, player callsigns, and game progress. No emails, phone numbers, or passwords are required to play.
            </p>
          </section>

          {/* Section 5: Open Source & Permissive Licensing */}
          <section className="border-t border-slate-800 pt-3">
            <h3 className="text-sm font-black text-white mb-1">Commercial Licensing & Intellectual Property</h3>
            <p className="text-[11px] text-slate-400">
              Frostplow is engineered using commercially permissive open-source libraries (Three.js under MIT, React under MIT, Tailwind CSS under MIT, Lucide Icons under ISC). All audio is synthetically synthesized in real time via the Web Audio API without third-party copyrighted recordings. You have full commercial ownership and authority to host, distribute, and monetize this game.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow cursor-pointer transition active:scale-95"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
    </div>
  );
};
