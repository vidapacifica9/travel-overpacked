// Safe Capacitor Haptics bridge — triggers crisp native iOS/Android haptics
// when running inside Capacitor, and gracefully no-ops in regular web browsers.

let hapticsMod = null;
let loaded = false;

async function getHaptics() {
  if (loaded) return hapticsMod;
  loaded = true;
  try {
    const cap = window.Capacitor;
    if (cap && cap.isNativePlatform && cap.isNativePlatform()) {
      hapticsMod = await import('@capacitor/haptics');
    }
  } catch {
    hapticsMod = null;
  }
  return hapticsMod;
}

export function hapticImpact(style = 'Light') {
  getHaptics().then((mod) => {
    if (!mod) return;
    const map = {
      Light: mod.ImpactStyle.Light,
      Medium: mod.ImpactStyle.Medium,
      Heavy: mod.ImpactStyle.Heavy,
    };
    mod.Haptics.impact({ style: map[style] || mod.ImpactStyle.Light }).catch(() => {});
  });
}

export function hapticNotify(type = 'Success') {
  getHaptics().then((mod) => {
    if (!mod) return;
    const map = {
      Success: mod.NotificationType.Success,
      Warning: mod.NotificationType.Warning,
      Error: mod.NotificationType.Error,
    };
    mod.Haptics.notification({ type: map[type] || mod.NotificationType.Success }).catch(() => {});
  });
}

export function hapticSelection() {
  getHaptics().then((mod) => {
    if (!mod) return;
    mod.Haptics.selectionChanged().catch(() => {});
  });
}
