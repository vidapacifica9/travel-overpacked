// LocalStorage persistence for stars, passport stamps, and best scores.

const STORAGE_KEY = 'pack_the_carry_on_save_v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { trips: {}, unlockedTrips: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { trips: {}, unlockedTrips: [] };
    return {
      trips: parsed.trips || {},
      unlockedTrips: Array.isArray(parsed.unlockedTrips) ? parsed.unlockedTrips : [],
      tutorialDone: Boolean(parsed.tutorialDone),
    };
  } catch {
    return { trips: {}, unlockedTrips: [], tutorialDone: false };
  }
}

export function markTutorialDone() {
  const data = loadProgress();
  data.tutorialDone = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
  return data;
}

export function unlockTripViaAd(tripId) {
  const data = loadProgress();
  if (!data.unlockedTrips.includes(tripId)) {
    data.unlockedTrips.push(tripId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }
  return data;
}

export function saveTripResult(tripId, { stars, score, perfect, efficiency }) {
  const data = loadProgress();
  const prev = data.trips[tripId] || { stars: 0, score: 0, perfect: false, efficiency: 0 };
  data.trips[tripId] = {
    stars: Math.max(prev.stars, stars),
    score: Math.max(prev.score, score),
    perfect: prev.perfect || perfect,
    efficiency: Math.max(prev.efficiency, efficiency),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
  return data;
}

export function getTotalStars(progress) {
  return Object.values(progress.trips || {}).reduce((acc, t) => acc + (t.stars || 0), 0);
}

export function getStampCount(progress) {
  return Object.values(progress.trips || {}).filter((t) => (t.stars || 0) >= 1).length;
}
