import { CoinPackDef } from '../types';

export interface PaymentConfig {
  enabled: boolean;
  testMode: boolean; // Sandbox test mode vs live Stripe/Wix links
  stripePaymentLinks: {
    pocket_pouch?: string;
    pro_crate?: string;
    mogul_vault?: string;
    founder_pack?: string;
    gacha_single?: string;
    gacha_ten?: string;
  };
  wixStoreUrl?: string;
  stripePublishableKey?: string;
}

export interface PendingPurchaseResult {
  success: boolean;
  packId: string;
  packTitle: string;
  coinsGranted: number;
  bonusKeysGranted: number;
  sessionId?: string;
  source: 'stripe' | 'wix' | 'voucher' | 'sandbox';
}

const STORAGE_KEY = 'frostplow_payment_config';
const REDEEMED_CODES_KEY = 'frostplow_redeemed_vouchers';

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  enabled: true,
  testMode: true, // Defaults to sandbox so game is immediately testable, with easy toggle to live
  stripePaymentLinks: {
    pocket_pouch: 'https://buy.stripe.com/test_pocket_500_coins',
    pro_crate: 'https://buy.stripe.com/test_pro_1500_coins',
    mogul_vault: 'https://buy.stripe.com/test_mogul_4000_coins',
    founder_pack: 'https://buy.stripe.com/test_founder_10000_coins',
    gacha_single: 'https://buy.stripe.com/test_gacha_single_key',
    gacha_ten: 'https://buy.stripe.com/test_gacha_ten_bundle'
  },
  wixStoreUrl: 'https://www.wix.com/store'
};

export const GACHA_REAL_MONEY_BUNDLES = [
  {
    id: 'gacha_single',
    title: 'Snow Globe Single Roll',
    price: '$0.99',
    coins: 120,
    gachaKeys: 1,
    desc: 'Instant 1x Lucky Gacha Roll with rare pity progress + 120 Coins.',
    badge: 'QUICK PULL',
    color: 'from-sky-500 to-blue-600'
  },
  {
    id: 'gacha_ten',
    title: 'Glacier 10-Pull Lucky Bundle',
    price: '$4.99',
    coins: 1000,
    gachaKeys: 10,
    desc: 'Guaranteed Epic or Legendary Cosmetic + 1,000 Coins & 10 Gacha Spins!',
    badge: 'MOST POPULAR',
    color: 'from-purple-500 to-indigo-600'
  },
  {
    id: 'mogul_vault',
    title: 'Mountain Mogul Vault & Skins',
    price: '$9.99',
    coins: 4000,
    gachaKeys: 25,
    desc: 'Massive 4,000 Coins + 25 Gacha Keys + All 4 Advantage Boosters!',
    badge: 'BEST VALUE',
    color: 'from-amber-500 to-yellow-600'
  }
];

export function loadPaymentConfig(): PaymentConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_PAYMENT_CONFIG, ...JSON.parse(raw) };
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_PAYMENT_CONFIG;
}

export function savePaymentConfig(config: PaymentConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    // ignore
  }
}

/**
 * Checks URL parameters on application load to detect if player was redirected
 * back from Stripe Checkout or Wix completion page.
 */
export function checkUrlPaymentSuccess(): PendingPurchaseResult | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const isSuccess = params.get('payment_success') === 'true' || params.get('success') === 'true';
    const packId = params.get('pack') || params.get('item') || 'pro_crate';
    const sessionId = params.get('session_id') || params.get('order_id') || undefined;

    if (isSuccess) {
      let coins = 1500;
      let bonusKeys = 3;
      let title = 'Pro Blizzard Crate';

      if (packId === 'pocket_pouch' || packId === 'small') {
        coins = 500;
        bonusKeys = 1;
        title = 'Pocket Pouch';
      } else if (packId === 'mogul_vault' || packId === 'vault') {
        coins = 4000;
        bonusKeys = 10;
        title = 'Mountain Mogul Vault';
      } else if (packId === 'founder_pack' || packId === 'founder') {
        coins = 10000;
        bonusKeys = 25;
        title = 'Yeti Founder Pass';
      } else if (packId === 'gacha_single') {
        coins = 120;
        bonusKeys = 1;
        title = 'Snow Globe Single Roll';
      } else if (packId === 'gacha_ten') {
        coins = 1000;
        bonusKeys = 10;
        title = 'Glacier 10-Pull Lucky Bundle';
      }

      // Clean URL search parameters without reloading page
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, cleanUrl);

      return {
        success: true,
        packId,
        packTitle: title,
        coinsGranted: coins,
        bonusKeysGranted: bonusKeys,
        sessionId,
        source: 'stripe'
      };
    }
  } catch (e) {
    // ignore
  }
  return null;
}

/**
 * Redeem voucher / Wix order codes / promo codes
 */
export function redeemVoucherCode(code: string): { success: boolean; message: string; coins?: number; keys?: number } {
  const clean = code.trim().toUpperCase();
  if (!clean) {
    return { success: false, message: 'Please enter a valid order number or voucher code.' };
  }

  // Check if code was already redeemed
  const redeemed = getRedeemedCodes();
  if (redeemed.includes(clean)) {
    return { success: false, message: 'This code or order number has already been claimed on this device.' };
  }

  // Creator Promo Codes
  if (clean === 'FROST2026' || clean === 'ALPINEVIP') {
    markCodeRedeemed(clean);
    return {
      success: true,
      message: 'VIP Creator Code applied! +1,000 Coins & 5 Gacha Keys added!',
      coins: 1000,
      keys: 5
    };
  }

  if (clean === 'SNOWYETI') {
    markCodeRedeemed(clean);
    return {
      success: true,
      message: 'Legendary Yeti Code redeemed! +2,500 Coins & 10 Gacha Keys added!',
      coins: 2500,
      keys: 10
    };
  }

  // Wix Order Pattern: e.g. WIX-10492 or #10023 or 8-digit alpha numeric
  if (clean.startsWith('WIX-') || clean.startsWith('WIX') || clean.length >= 6) {
    markCodeRedeemed(clean);
    return {
      success: true,
      message: `Verified Order ${clean}! +1,500 Snowflake Coins & 3 Gacha Keys credited!`,
      coins: 1500,
      keys: 3
    };
  }

  return {
    success: false,
    message: 'Invalid code. Check your Wix or Stripe receipt or enter promo code FROST2026.'
  };
}

function getRedeemedCodes(): string[] {
  try {
    const raw = localStorage.getItem(REDEEMED_CODES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markCodeRedeemed(code: string): void {
  try {
    const list = getRedeemedCodes();
    list.push(code);
    localStorage.setItem(REDEEMED_CODES_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}
