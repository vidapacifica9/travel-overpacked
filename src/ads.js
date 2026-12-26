// Google AdMob manager for Capacitor 7 (iOS & Android) with clean Web fallback.
// Supports:
// - Adaptive Bottom Banner (Home screen only — hidden during active packing!)
// - Preloaded Frequency-Capped Interstitials (every N completed trips)
// - Rewarded Video Ads (Heavy-Duty Zipper Boost on Burst & Early Trip Unlock)

import { AD_CONFIG, getAdUnitIds } from './adConfig.js';

class AdManager {
  constructor() {
    this.initialized = false;
    this.admob = null;
    this.mod = null;
    this.platform = 'web';
    this.bannerVisible = false;
    this.interstitialReady = false;
    this.rewardedReady = false;
    this.winsSinceInterstitial = 0;
    this.lastInterstitialAt = 0;
  }

  isNative() {
    const cap = window.Capacitor;
    return Boolean(cap && cap.isNativePlatform && cap.isNativePlatform());
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    if (!this.isNative()) {
      this.platform = 'web';
      return;
    }

    try {
      this.platform = window.Capacitor.getPlatform(); // 'ios' | 'android'
      const mod = await import('@capacitor-community/admob');
      this.mod = mod;
      this.admob = mod.AdMob;

      // Request iOS App Tracking Transparency (ATT) if applicable
      if (this.platform === 'ios' && this.admob.requestTrackingAuthorization) {
        try {
          await this.admob.requestTrackingAuthorization();
        } catch {
          // Ignore if ATT not required or denied
        }
      }

      await this.admob.initialize({
        initializeForTesting: AD_CONFIG.USE_TEST_ADS,
      });

      this.preloadInterstitial();
      this.preloadRewarded();
    } catch (err) {
      console.warn('[AdManager] AdMob init failed:', err);
      this.admob = null;
    }
  }

  getIds() {
    return getAdUnitIds(this.platform);
  }

  // --- Adaptive Home Banner ---
  async showHomeBanner() {
    const adId = this.getIds().banner;
    if (!this.admob || !this.mod || this.bannerVisible || !adId) return;
    try {
      const { BannerAdSize, BannerAdPosition } = this.mod;
      await this.admob.showBanner({
        adId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: AD_CONFIG.USE_TEST_ADS,
      });
      this.bannerVisible = true;
      document.body.classList.add('has-ad-banner');
    } catch (err) {
      console.warn('[AdManager] showHomeBanner failed:', err);
    }
  }

  async hideBanner() {
    if (!this.admob || !this.bannerVisible) return;
    try {
      await this.admob.removeBanner();
    } catch {
      // ignore
    }
    this.bannerVisible = false;
    document.body.classList.remove('has-ad-banner');
  }

  // --- Frequency-Capped Interstitial ---
  async preloadInterstitial() {
    const adId = this.getIds().interstitial;
    if (!this.admob || !adId) return;
    try {
      await this.admob.prepareInterstitial({
        adId,
        isTesting: AD_CONFIG.USE_TEST_ADS,
      });
      this.interstitialReady = true;
    } catch {
      this.interstitialReady = false;
    }
  }

  recordTripWin() {
    this.winsSinceInterstitial++;
  }

  async maybeShowInterstitial() {
    if (!this.admob) return false;
    const now = Date.now();
    const elapsedSec = (now - this.lastInterstitialAt) / 1000;

    if (
      this.winsSinceInterstitial < AD_CONFIG.INTERSTITIAL_EVERY_N_WINS ||
      elapsedSec < AD_CONFIG.INTERSTITIAL_COOLDOWN_SEC
    ) {
      return false;
    }

    try {
      if (!this.interstitialReady) {
        await this.preloadInterstitial();
      }
      if (!this.interstitialReady) return false;
      this.interstitialReady = false;
      this.winsSinceInterstitial = 0;
      this.lastInterstitialAt = Date.now();
      await this.admob.showInterstitial();
      this.preloadInterstitial();
      return true;
    } catch {
      this.preloadInterstitial();
      return false;
    }
  }

  // --- Rewarded Video Ad ---
  async preloadRewarded() {
    const adId = this.getIds().rewarded;
    if (!this.admob || !adId) return;
    try {
      await this.admob.prepareRewardVideoAd({
        adId,
        isTesting: AD_CONFIG.USE_TEST_ADS,
      });
      this.rewardedReady = true;
    } catch {
      this.rewardedReady = false;
    }
  }

  /**
   * Shows a Rewarded Video Ad and resolves to `true` if the user earned the reward.
   * On Web (non-native preview), simulates a short reward grant so you can test the UX.
   */
  async showRewarded() {
    if (!this.isNative()) {
      // Web browser preview simulation
      await new Promise((r) => setTimeout(r, 650));
      return true;
    }

    if (!this.admob) return false;
    try {
      if (!this.rewardedReady) {
        await this.preloadRewarded();
      }
      if (!this.rewardedReady) return false;
      this.rewardedReady = false;

      const reward = await this.admob.showRewardVideoAd();
      this.preloadRewarded();
      return Boolean(reward);
    } catch (err) {
      console.warn('[AdManager] Rewarded ad failed:', err);
      this.preloadRewarded();
      return false;
    }
  }
}

export const ads = new AdManager();
