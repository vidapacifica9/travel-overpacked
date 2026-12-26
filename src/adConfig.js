// Centralized Google AdMob configuration for Pack the Carry-On.
//
// HOW TO GO LIVE:
// 1. Replace the `prod` ad unit IDs below with your real AdMob Ad Unit IDs.
// 2. Replace the App IDs in:
//    - ios/App/App/Info.plist (GADApplicationIdentifier)
//    - android/app/src/main/AndroidManifest.xml (com.google.android.gms.ads.APPLICATION_ID)
// 3. Flip `USE_TEST_ADS` to `false` before building your release binary.

export const AD_CONFIG = {
  // Set to `false` for live production AdMob ads (`true` uses Google's sample test IDs)
  USE_TEST_ADS: false,

  // Show an interstitial after every N completed trips (never on trip 1)
  INTERSTITIAL_EVERY_N_WINS: 2,

  // Minimum seconds between interstitials
  INTERSTITIAL_COOLDOWN_SEC: 60,

  // Official Google AdMob Test Ad Unit IDs
  test: {
    ios: {
      banner: 'ca-app-pub-3940256099942544/2934735716',
      interstitial: 'ca-app-pub-3940256099942544/4411468910',
      rewarded: 'ca-app-pub-3940256099942544/1712485313',
    },
    android: {
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
  },

  // Live production AdMob Ad Unit IDs
  prod: {
    ios: {
      banner: '',
      interstitial: 'ca-app-pub-6225511243835633/8918484065',
      rewarded: 'ca-app-pub-6225511243835633/9736420917',
    },
    android: {
      banner: '',
      interstitial: 'ca-app-pub-6225511243835633/8277512355',
      rewarded: 'ca-app-pub-6225511243835633/4204379282',
    },
  },
};

export function getAdUnitIds(platform) {
  const mode = AD_CONFIG.USE_TEST_ADS ? 'test' : 'prod';
  const os = platform === 'ios' ? 'ios' : 'android';
  return AD_CONFIG[mode][os];
}
