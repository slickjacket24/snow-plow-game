import React, { useState } from 'react';
import {
  PaymentConfig,
  GACHA_REAL_MONEY_BUNDLES,
  loadPaymentConfig,
  savePaymentConfig,
  redeemVoucherCode
} from '../game/paymentService';
import { CreditCard, Sparkles, X, Check, ExternalLink, Settings, ShieldCheck, Gift, HelpCircle, AlertCircle } from 'lucide-react';
import { synthAudio } from '../audio/SynthAudio';

interface PaymentModalProps {
  onClose: () => void;
  onGrantCoinsAndKeys: (coins: number, keys: number, title: string) => void;
  defaultTab?: 'bundles' | 'redeem' | 'creator';
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  onClose,
  onGrantCoinsAndKeys,
  defaultTab = 'bundles'
}) => {
  const [tab, setTab] = useState<'bundles' | 'redeem' | 'creator'>(defaultTab);
  const [config, setConfig] = useState<PaymentConfig>(() => loadPaymentConfig());
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherFeedback, setVoucherFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [purchasedId, setPurchasedId] = useState<string | null>(null);
  const [savedSettingsNotice, setSavedSettingsNotice] = useState(false);

  // Form state for creator settings
  const [stripePocketLink, setStripePocketLink] = useState(config.stripePaymentLinks.pocket_pouch || '');
  const [stripeCrateLink, setStripeCrateLink] = useState(config.stripePaymentLinks.pro_crate || '');
  const [stripeVaultLink, setStripeVaultLink] = useState(config.stripePaymentLinks.mogul_vault || '');
  const [wixStoreUrl, setWixStoreUrl] = useState(config.wixStoreUrl || '');
  const [testMode, setTestMode] = useState(config.testMode);

  const handleSaveConfig = () => {
    const updated: PaymentConfig = {
      ...config,
      testMode,
      wixStoreUrl,
      stripePaymentLinks: {
        ...config.stripePaymentLinks,
        pocket_pouch: stripePocketLink,
        pro_crate: stripeCrateLink,
        mogul_vault: stripeVaultLink
      }
    };
    setConfig(updated);
    savePaymentConfig(updated);
    setSavedSettingsNotice(true);
    synthAudio.playUpgrade();
    setTimeout(() => setSavedSettingsNotice(false), 2500);
  };

  const handleBuyBundle = (bundle: typeof GACHA_REAL_MONEY_BUNDLES[0]) => {
    synthAudio.playUiClick();
    setPurchasedId(bundle.id);

    if (config.testMode) {
      // Sandbox mode: Simulates instant checkout success for seamless preview & testing
      setTimeout(() => {
        synthAudio.playVictory();
        onGrantCoinsAndKeys(bundle.coins, bundle.gachaKeys, bundle.title);
        setPurchasedId(null);
      }, 700);
    } else {
      // Live Mode: Direct to Stripe Payment Link
      const link = config.stripePaymentLinks[bundle.id as keyof typeof config.stripePaymentLinks] ||
                   config.stripePaymentLinks.pro_crate ||
                   'https://buy.stripe.com/';

      // Open payment link in secure new window/tab
      try {
        window.open(link, '_blank', 'noopener,noreferrer');
      } catch {
        window.location.href = link;
      }
      setPurchasedId(null);
    }
  };

  const handleRedeemVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    synthAudio.playUiClick();
    const res = redeemVoucherCode(voucherCode);
    setVoucherFeedback(res);

    if (res.success && res.coins) {
      synthAudio.playVictory();
      onGrantCoinsAndKeys(res.coins, res.keys || 0, 'Voucher / Order Redemption');
      setVoucherCode('');
    } else {
      synthAudio.playBump(0.5);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm pointer-events-auto">
      <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-2xl shadow-lg">
              <CreditCard className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white tracking-wide">
                  STRIPE & WIX MONETIZATION HUB
                </h2>
                {config.testMode ? (
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-full">
                    SANDBOX ACTIVE
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                    LIVE STRIPE READY
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Sell Snowflake Coins, Gacha Keys, and Exclusive Truck Skins
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Monetization Modal"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 px-6">
          <button
            onClick={() => {
              synthAudio.playUiClick();
              setTab('bundles');
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'bundles'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>COIN & GACHA BUNDLES</span>
          </button>

          <button
            onClick={() => {
              synthAudio.playUiClick();
              setTab('redeem');
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'redeem'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>REDEEM WIX / RECEIPT CODE</span>
          </button>

          <button
            onClick={() => {
              synthAudio.playUiClick();
              setTab('creator');
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'creator'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>CONNECT STRIPE & WIX</span>
          </button>
        </div>

        {/* Tab 1: Bundles for Gacha & Coins */}
        {tab === 'bundles' && (
          <div className="p-6 overflow-y-auto space-y-4">
            <div className="p-4 bg-gradient-to-r from-purple-950/40 to-slate-900 border border-purple-500/30 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest">
                  LUCKY GACHA MONETIZATION
                </span>
                <h3 className="text-sm font-black text-white">Need Coins or Keys for the Snow Globe?</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Unlock Legendary skins like Aurora Borealis, Golden Yeti, and custom Underglows.
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-amber-400 font-mono font-bold">100% SECURE</span>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Stripe / Wix Verified</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {GACHA_REAL_MONEY_BUNDLES.map((bundle) => {
                const isBuying = purchasedId === bundle.id;

                return (
                  <div
                    key={bundle.id}
                    className="relative bg-slate-950/70 border border-slate-800 hover:border-amber-500/60 rounded-2xl p-4 flex flex-col justify-between transition-all hover:scale-[1.02] shadow-lg group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {bundle.badge}
                        </span>
                        <span className="text-sm font-black text-emerald-400 font-mono">
                          {bundle.price}
                        </span>
                      </div>

                      <h4 className="text-sm font-black text-white group-hover:text-amber-300 transition">
                        {bundle.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {bundle.desc}
                      </p>

                      <div className="mt-3 py-2 px-2.5 bg-slate-900 rounded-xl border border-slate-800 space-y-1 text-xs font-mono">
                        <div className="flex items-center justify-between text-amber-300">
                          <span>Coins:</span>
                          <span className="font-bold">+{bundle.coins.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-purple-300">
                          <span>Gacha Keys:</span>
                          <span className="font-bold">+{bundle.gachaKeys}x</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleBuyBundle(bundle)}
                      disabled={isBuying}
                      className="mt-4 w-full py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {isBuying ? (
                        <span>Processing...</span>
                      ) : (
                        <>
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>{config.testMode ? `Test Buy ${bundle.price}` : `Buy via Stripe ${bundle.price}`}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-slate-500" />
                Want to connect your real Stripe bank account or Wix store?
              </span>
              <button
                onClick={() => setTab('creator')}
                className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
              >
                Open Creator Setup Guide
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Redeem Wix Order or Stripe Receipt */}
        {tab === 'redeem' && (
          <div className="p-6 overflow-y-auto space-y-5">
            <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <span>Redeem Wix Store Purchase or Stripe Voucher</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Purchased coin vouchers or gacha tokens on your Wix store or received an order confirmation code?
                Enter the order number or gift code below to claim your items instantly.
              </p>
            </div>

            <form onSubmit={handleRedeemVoucher} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Order Number or Promo Voucher Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="e.g. WIX-10492 or FROST2026"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow cursor-pointer transition active:scale-95"
                  >
                    Redeem Code
                  </button>
                </div>
              </div>

              {voucherFeedback && (
                <div
                  className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
                    voucherFeedback.success
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                  }`}
                >
                  {voucherFeedback.success ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{voucherFeedback.message}</span>
                </div>
              )}

              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/80 text-[11px] text-slate-400">
                <span className="font-bold text-amber-400">Sample Creator Promo Codes:</span> Try entering{' '}
                <code className="text-amber-300 bg-slate-900 px-1 py-0.5 rounded">FROST2026</code> (+1,000 Coins) or{' '}
                <code className="text-amber-300 bg-slate-900 px-1 py-0.5 rounded">SNOWYETI</code> (+2,500 Coins + 10 Keys).
              </div>
            </form>
          </div>
        )}

        {/* Tab 3: Creator Setup Guide & Configuration */}
        {tab === 'creator' && (
          <div className="p-6 overflow-y-auto space-y-5 text-left">
            <div className="p-4 bg-gradient-to-r from-amber-950/50 to-slate-900 border border-amber-500/40 rounded-2xl">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-400" />
                <span>How to Connect Your Real Stripe or Wix to Make Money</span>
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                You can turn this game into a real revenue-generating business with zero complex backend code
                by using Stripe Payment Links or Wix Store Digital Products!
              </p>
            </div>

            {/* Step-by-Step Guide */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Option 1: Stripe */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2.5">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                  <CreditCard className="w-4 h-4" />
                  <span>Option 1: Stripe Payment Links (Recommended)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300 text-[11px] leading-relaxed">
                  <li>Log in to your <strong>Stripe Dashboard</strong> (stripe.com).</li>
                  <li>Click <strong>Product Catalog &gt; Add Product</strong>.</li>
                  <li>Create a product: e.g. <em>"1,500 Coins + 3 Gacha Keys"</em> for <strong>$4.99</strong>.</li>
                  <li>Click <strong>Create Payment Link</strong> for that product.</li>
                  <li>In Stripe settings, set the redirect URL to this app with <code className="text-amber-300">?payment_success=true&amp;pack=pro_crate</code>.</li>
                  <li>Copy your Stripe payment link (<code className="text-amber-300">https://buy.stripe.com/...</code>) and paste it below!</li>
                </ol>
              </div>

              {/* Option 2: Wix */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2.5">
                <div className="flex items-center gap-2 text-purple-400 font-bold">
                  <ExternalLink className="w-4 h-4" />
                  <span>Option 2: Wix Store / eCommerce</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300 text-[11px] leading-relaxed">
                  <li>In your <strong>Wix Dashboard</strong>, go to <strong>Store Products &gt; New Product</strong>.</li>
                  <li>Choose <strong>Digital File</strong> or <strong>Service/Gift Card</strong> for coin packs.</li>
                  <li>Connect <strong>Wix Payments / PayPal</strong> to receive real customer money.</li>
                  <li>Upon purchase, Wix generates an <strong>Order #</strong> for the customer.</li>
                  <li>Players enter their Order # in the <em>Redeem Tab</em> to receive their in-game items instantly!</li>
                </ol>
              </div>
            </div>

            {/* Configuration Form */}
            <div className="space-y-4 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Live Payment Link Settings
              </h4>

              <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div>
                  <div className="text-xs font-bold text-white">Sandbox Test Mode</div>
                  <div className="text-[10px] text-slate-400">
                    Enable to test purchases instantly without charging real credit cards.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTestMode(!testMode)}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    testMode ? 'bg-amber-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                      testMode ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Stripe Payment Link (Small Pouch - $0.99 or $1.99)
                </label>
                <input
                  type="text"
                  value={stripePocketLink}
                  onChange={(e) => setStripePocketLink(e.target.value)}
                  placeholder="https://buy.stripe.com/..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Stripe Payment Link (Pro Crate & 10 Gacha Spins - $4.99)
                </label>
                <input
                  type="text"
                  value={stripeCrateLink}
                  onChange={(e) => setStripeCrateLink(e.target.value)}
                  placeholder="https://buy.stripe.com/..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Stripe Payment Link (Mountain Mogul Vault - $9.99)
                </label>
                <input
                  type="text"
                  value={stripeVaultLink}
                  onChange={(e) => setStripeVaultLink(e.target.value)}
                  placeholder="https://buy.stripe.com/..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Wix Store / Merch Website URL (Optional)
                </label>
                <input
                  type="text"
                  value={wixStoreUrl}
                  onChange={(e) => setWixStoreUrl(e.target.value)}
                  placeholder="https://yourbrand.wixsite.com/store"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {savedSettingsNotice && (
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Payment settings saved!
                  </span>
                )}
                {!savedSettingsNotice && <span />}

                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow cursor-pointer transition active:scale-95"
                >
                  Save Payment Links
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
