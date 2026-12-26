// Entry point for Pack the Carry-On — wires DOM overlays, HUD, Passport Stamps, input, and loop.

import { TRIPS } from './trips.js';
import { PackGame } from './game.js';
import { Renderer } from './renderer.js';
import { sound } from './audio.js';
import { ads } from './ads.js';
import {
  loadProgress,
  saveTripResult,
  unlockTripViaAd,
  markTutorialDone,
  getTotalStars,
  getStampCount,
} from './storage.js';

const shell = document.getElementById('game-shell');
const canvas = document.getElementById('game-canvas');

// Overlays & HUD elements
const screenTitle = document.getElementById('screen-title');
const screenMenu = document.getElementById('screen-menu');
const screenResult = document.getElementById('screen-result');
const screenPassport = document.getElementById('screen-passport');
const tripGrid = document.getElementById('trip-grid');
const menuStampCount = document.getElementById('menu-stamp-count');
const menuStarCount = document.getElementById('menu-star-count');
const menuProgFill = document.getElementById('menu-prog-fill');
const btnPassportSub = document.getElementById('btn-passport-sub');

const titleStarSummary = document.getElementById('title-star-summary');
const btnPlayNow = document.getElementById('btn-play-now');
const btnPlayLabel = document.getElementById('btn-play-label');
const btnPlaySub = document.getElementById('btn-play-sub');
const btnPassportCount = document.getElementById('btn-passport-count');

let menuView = 'title'; // 'title' | 'trips'

const hudTop = document.getElementById('hud-top');
const hudActions = document.getElementById('hud-actions');
const hudZipper = document.getElementById('hud-zipper');

const hudTripCode = document.getElementById('hud-trip-code');
const hudTripName = document.getElementById('hud-trip-name');

const gaugeWeight = document.getElementById('gauge-weight');
const gaugeLiquid = document.getElementById('gauge-liquid');
const gaugeStrain = document.getElementById('gauge-strain');
const valWeight = document.getElementById('val-weight');
const valLiquid = document.getElementById('val-liquid');
const valStrain = document.getElementById('val-strain');
const barWeight = document.getElementById('bar-weight');
const barLiquid = document.getElementById('bar-liquid');
const barStrain = document.getElementById('bar-strain');

const checklistReq = document.getElementById('checklist-req');
const checklistBonus = document.getElementById('checklist-bonus');
const strainReasonEl = document.getElementById('strain-reason');
const btnRotate = document.getElementById('btn-rotate');
const btnZip = document.getElementById('btn-zip');
const btnZipLabel = document.getElementById('btn-zip-label');

const zipperTitle = document.getElementById('zipper-title');
const zipperSub = document.getElementById('zipper-sub');
const btnPressDown = document.getElementById('btn-press-down');
const btnAbortZip = document.getElementById('btn-abort-zip');

const resultCard = document.getElementById('result-card');
const resultHero = document.getElementById('result-hero');
const resultCode = document.getElementById('result-code');
const resultScore = document.getElementById('result-score');
const resultSerial = document.getElementById('result-serial');
const resultStamp = document.getElementById('result-stamp');
const resultEmoji = document.getElementById('result-emoji');
const resultTitle = document.getElementById('result-title');
const resultSubtitle = document.getElementById('result-subtitle');
const resultStars = document.getElementById('result-stars');
const resultStats = document.getElementById('result-stats');
const btnResultRepack = document.getElementById('btn-result-repack');
const btnResultNext = document.getElementById('btn-result-next');
const btnResultBoost = document.getElementById('btn-result-boost');

const passportGrid = document.getElementById('passport-grid');
const passportRank = document.getElementById('passport-rank');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

let progress = loadProgress();
const renderer = new Renderer(canvas);

const game = new PackGame({
  onLayoutChange(layout) {
    // Anchor from bottom of #game-shell right above the tray so even if chips wrap,
    // #hud-actions can NEVER overlap the tray below it!
    const distFromBottom = Math.max(0, Math.round(game.h - layout.tray.y + 8));
    hudActions.style.top = 'auto';
    hudActions.style.bottom = `${distFromBottom}px`;
  },
  onStateChange(state) {
    const isMenu = state === 'menu';
    screenTitle.classList.toggle('visible', isMenu && menuView === 'title');
    screenMenu.classList.toggle('visible', isMenu && menuView === 'trips');
    screenResult.classList.toggle('visible', state === 'result');

    const inGame = state !== 'menu';
    hudTop.classList.toggle('hidden', !inGame);
    hudActions.classList.toggle('hidden', state !== 'packing');

    const inZip = state === 'closing_lid' || state === 'zipping' || state === 'snagged';
    hudZipper.classList.toggle('hidden', !inZip);

    if (state === 'zipping') {
      zipperTitle.textContent = 'DRAG THE ZIPPER SHUT!';
      zipperSub.textContent =
        game.metrics.strain > 20
          ? `⚠️ ${game.metrics.strain}% Bulge — watch out for snags!`
          : 'Slide the gold pull smoothly to the TSA lock';
      btnPressDown.classList.add('hidden');
    } else if (state === 'snagged') {
      zipperTitle.textContent = 'ZIPPER SNAGGED!!';
      zipperSub.textContent = 'Press down on the suitcase before it bursts!';
      btnPressDown.classList.remove('hidden');
    } else {
      btnPressDown.classList.add('hidden');
    }

    if (state === 'packing') {
      // Re-sync layout right after HUD becomes visible (important on iOS WebView!)
      requestAnimationFrame(handleResize);
    }
    if (state === 'menu') {
      renderTripMenu();
      ads.showHomeBanner();
    } else {
      ads.hideBanner();
    }
  },
  onHudUpdate(m, trip) {
    hudTripCode.textContent = trip.code;
    hudTripCode.style.background = trip.badgeColor;
    hudTripName.textContent = trip.name;

    // Weight gauge
    const effMaxW = m.maxWeight || trip.maxWeight;
    valWeight.textContent = `${m.weight.toFixed(1)}/${effMaxW.toFixed(1)}kg`;
    const wPct = Math.min(100, (m.weight / effMaxW) * 100);
    barWeight.style.width = `${wPct}%`;
    const wOver = m.weight > effMaxW;
    const wWarn = !wOver && wPct >= 85;
    gaugeWeight.classList.toggle('danger', wOver);
    gaugeWeight.classList.toggle('warn', wWarn);
    barWeight.classList.toggle('danger', wOver);
    barWeight.classList.toggle('warn', wWarn);

    // Liquid gauge
    valLiquid.textContent = `${m.liquid}/${trip.maxLiquid}ml`;
    const lPct = Math.min(100, (m.liquid / trip.maxLiquid) * 100);
    barLiquid.style.width = `${lPct}%`;
    gaugeLiquid.classList.toggle('warn', lPct >= 90);

    // Bulge / Strain gauge
    valStrain.textContent = `${m.strain}%`;
    barStrain.style.width = `${Math.min(100, m.strain)}%`;
    const sDanger = m.strain > 95;
    const sWarn = m.strain > 20 && !sDanger;
    gaugeStrain.classList.toggle('danger', sDanger);
    gaugeStrain.classList.toggle('warn', sWarn);
    barStrain.classList.toggle('danger', sDanger);
    barStrain.classList.toggle('warn', sWarn);

    // Checklist pill
    checklistReq.textContent = `Essentials ${m.reqPacked}/${m.reqTotal}`;
    checklistReq.className = m.readyToZip ? 'done' : '';
    checklistBonus.textContent = `VIP ★ ${m.vipPacked}/${m.vipTotal}`;
    checklistBonus.className = m.vipPacked > 0 ? 'vip' : '';

    // Clear strain reason chip (explains WHY zipper strain is rising, or shows active flight twist!)
    const overKg = Math.round((m.weight - effMaxW) * 10) / 10;
    const reasons = [];
    if (m.boosted) reasons.push('⚡ BOOSTED');
    if (overKg > 0) reasons.push(`+${overKg.toFixed(1)}kg OVER`);
    if (m.cramCount > 0) reasons.push(`CRAM ×${m.cramCount}`);
    if (reasons.length > 0) {
      strainReasonEl.textContent = reasons.join(' • ');
      strainReasonEl.classList.remove('hidden');
      strainReasonEl.classList.toggle('danger', m.strain > 95);
    } else if (trip.difficulty !== 'EASY') {
      strainReasonEl.textContent = trip.twist;
      strainReasonEl.classList.remove('hidden', 'danger');
    } else {
      strainReasonEl.classList.add('hidden');
    }

    // Zip button state
    btnZip.disabled = !m.readyToZip;
    btnZip.classList.toggle('risky', m.readyToZip && m.strain > 25);
    if (!m.readyToZip) {
      const rem = m.reqTotal - m.reqPacked;
      btnZipLabel.textContent = `PACK ${rem} MORE ESSENTIAL${rem > 1 ? 'S' : ''}`;
    } else if (m.strain > 95) {
      btnZipLabel.textContent = 'ZIP IT! (BURST RISK!)';
    } else if (m.strain > 25) {
      btnZipLabel.textContent = 'CRAM & ZIP IT SHUT!';
    } else {
      btnZipLabel.textContent = 'ZIP IT SHUT!';
    }
  },
  onToast(msg) {
    showToast(msg);
  },
  onTutorialComplete() {
    progress = markTutorialDone();
  },
  onResult(res) {
    if (!res.burst) {
      ads.recordTripWin();
      progress = saveTripResult(game.trip.id, {
        stars: res.stars,
        score: res.score,
        perfect: res.perfect,
        efficiency: res.efficiency,
      });
    }

    // Show Rewarded Ad Boost button on Burst (unless already boosted)
    btnResultBoost.classList.toggle('hidden', !res.burst || Boolean(game.activeBoost));

    resultCard.classList.toggle('burst', res.burst);
    resultHero.style.setProperty('--hero-c1', game.trip.shellColor);
    resultHero.style.setProperty('--hero-c2', game.trip.shellDark);
    resultCode.textContent = game.trip.code;
    resultScore.textContent = res.burst ? 'BURST!' : `+${res.score.toLocaleString()} PTS`;
    resultSerial.textContent = `CARRY-ON // ${game.trip.code}-0${game.tripIndex + 1}`;
    resultStamp.textContent = res.burst
      ? 'OVERPACKED!'
      : res.perfect
      ? 'PERFECT PACK!'
      : game.trip.stampLabel;
    resultEmoji.textContent = res.burst ? '💥' : game.trip.emoji;
    resultTitle.textContent = res.title;
    resultSubtitle.textContent = res.subtitle;

    // Animated stars
    const starEls = resultStars.querySelectorAll('.star');
    starEls.forEach((el, idx) => {
      el.classList.remove('lit');
      if (!res.burst && idx < res.stars) {
        setTimeout(() => {
          el.classList.add('lit');
          sound.playStar(idx);
        }, 180 + idx * 180);
      }
    });

    const isOverWeight = game.metrics.weight > game.trip.maxWeight;
    const isAllVip = game.metrics.vipPacked === game.metrics.vipTotal;
    resultStats.innerHTML = `
      <div class="stat-box${isOverWeight ? ' accent-warn' : ''}">
        <div class="k">Weight${isOverWeight ? ' • OVER' : ''}</div>
        <div class="v">${res.weightText}</div>
      </div>
      <div class="stat-box">
        <div class="k">TSA Liquids</div>
        <div class="v">${res.liquidText}</div>
      </div>
      <div class="stat-box">
        <div class="k">Space Used</div>
        <div class="v">${res.efficiency}%</div>
      </div>
      <div class="stat-box${isAllVip ? ' accent-gold' : ''}">
        <div class="k">VIP Bonuses</div>
        <div class="v">★ ${res.vipText}</div>
      </div>
    `;

    const hasNext = game.tripIndex + 1 < TRIPS.length;
    const nextTrip = hasNext ? TRIPS[game.tripIndex + 1] : null;
    const nextUnlocked = nextTrip && getTotalStars(progress) >= nextTrip.unlockStars;

    if (res.burst) {
      btnResultRepack.textContent = '↺ Tweak Bag';
      btnResultNext.textContent = 'Empty & Retry';
    } else {
      btnResultRepack.textContent = '↺ Repack';
      btnResultNext.textContent = nextUnlocked ? `Fly to ${nextTrip.code} →` : 'All Trips →';
    }
  },
});

// --- Render Title Screen, Menu & Passport ---
function getRecommendedTripIndex() {
  const totalStars = getTotalStars(progress);
  const unlockedTrips = progress.unlockedTrips || [];
  // Pick the first unlocked trip that doesn't have 3 stars yet (or 0 stars first!)
  const firstUnplayed = TRIPS.findIndex((t) => {
    const unlocked = totalStars >= t.unlockStars || unlockedTrips.includes(t.id);
    return unlocked && !(progress.trips[t.id]?.stars >= 1);
  });
  if (firstUnplayed >= 0) return firstUnplayed;
  const firstUnperfected = TRIPS.findIndex((t) => {
    const unlocked = totalStars >= t.unlockStars || unlockedTrips.includes(t.id);
    return unlocked && (progress.trips[t.id]?.stars || 0) < 3;
  });
  return firstUnperfected >= 0 ? firstUnperfected : 0;
}

function renderTitleScreen() {
  const totalStars = getTotalStars(progress);
  const maxStars = TRIPS.length * 3;
  const stamps = getStampCount(progress);
  titleStarSummary.textContent = `${totalStars} / ${maxStars}`;
  btnPassportCount.textContent = stamps > 0 ? `Passport (${stamps})` : 'Passport';

  const nextIdx = getRecommendedTripIndex();
  const nextTrip = TRIPS[nextIdx];
  btnPlayLabel.textContent = stamps === 0 ? 'PLAY NOW' : 'CONTINUE';
  btnPlaySub.textContent = `${nextTrip.emoji} ${nextTrip.name} • ${nextTrip.difficulty}`;
}

function showMenuView(view) {
  menuView = view;
  if (game.state === 'menu') {
    screenTitle.classList.toggle('visible', view === 'title');
    screenMenu.classList.toggle('visible', view === 'trips');
  }
}

function renderTripMenu() {
  renderTitleScreen();
  const totalStars = getTotalStars(progress);
  const maxStars = TRIPS.length * 3;
  const stamps = getStampCount(progress);
  menuStampCount.textContent = `${stamps} / ${TRIPS.length} STAMPS`;
  menuStarCount.textContent = `★ ${totalStars} / ${maxStars}`;
  menuProgFill.style.width = `${Math.round((totalStars / maxStars) * 100)}%`;
  btnPassportSub.textContent =
    stamps === 0
      ? 'Complete trips to collect stamps'
      : `${stamps} stamp${stamps > 1 ? 's' : ''} collected • View rank`;

  tripGrid.innerHTML = '';
  TRIPS.forEach((trip, idx) => {
    const saved = progress.trips[trip.id];
    const unlocked =
      totalStars >= trip.unlockStars || (progress.unlockedTrips || []).includes(trip.id);
    const stars = saved?.stars || 0;

    const btn = document.createElement('button');
    btn.className = `trip-card${unlocked ? '' : ' locked'}`;
    btn.style.setProperty('--trip-accent', trip.badgeColor);
    btn.style.setProperty('--trip-shell', trip.shellColor);
    btn.style.setProperty('--trip-shell-dark', trip.shellDark);
    btn.innerHTML = `
      <div class="trip-card-banner">
        <span class="trip-card-emoji">${trip.emoji}</span>
        <div class="trip-card-banner-right">
          <span class="trip-card-code">${trip.code}</span>
          <span class="trip-diff-pill ${trip.diffClass}">${trip.difficulty}</span>
        </div>
      </div>
      <div class="trip-card-content">
        <div class="trip-card-title">${trip.name}</div>
        <div class="trip-card-meta">${trip.cols}×${trip.rows} • ${trip.maxWeight}kg • ${trip.maxLiquid}ml</div>
        <div class="trip-card-twist">${trip.twist}</div>
        ${
          unlocked
            ? `<div class="trip-card-footer">
                <div class="trip-card-stars">${[0, 1, 2]
                  .map((s) => `<span class="${s < stars ? 'lit' : ''}">★</span>`)
                  .join('')}</div>
                ${saved?.perfect ? '<span class="trip-perfect-chip">👑 MAX</span>' : ''}
              </div>`
            : `<div class="trip-card-lock-ad">🎬 Ad or ★${trip.unlockStars}</div>`
        }
      </div>
    `;
    if (unlocked) {
      btn.addEventListener('click', () => {
        sound.ensure();
        sound.playPickup();
        const showGuide = !progress.tutorialDone;
        game.startTrip(idx, showGuide);
      });
    } else {
      btn.addEventListener('click', async () => {
        sound.ensure();
        showToast(`Loading ad to unlock ${trip.name}...`);
        const earned = await ads.showRewarded();
        if (earned) {
          progress = unlockTripViaAd(trip.id);
          sound.playLockClick();
          showToast(`🎉 ${trip.name} Unlocked!`);
          renderTripMenu();
        } else {
          sound.playInvalid();
          showToast(`Ad unavailable — earn ★${trip.unlockStars} to unlock!`);
        }
      });
    }
    tripGrid.appendChild(btn);
  });
}

function renderPassportModal() {
  const totalStars = getTotalStars(progress);
  const stamps = getStampCount(progress);
  const angles = [-10, 7, -6, 9, -8, 6, -11, 8];

  passportGrid.innerHTML = '';
  TRIPS.forEach((trip, i) => {
    const saved = progress.trips[trip.id];
    const earned = (saved?.stars || 0) >= 1;
    const tile = document.createElement('div');
    tile.className = `stamp-tile${earned ? '' : ' unearned'}${saved?.perfect ? ' perfect' : ''}`;
    tile.style.setProperty('--stamp-rot', `${angles[i % angles.length]}deg`);
    tile.innerHTML = `
      <div class="stamp-ring" style="color:${earned ? trip.badgeColor : 'inherit'}">
        ${earned ? trip.emoji : '?'}
      </div>
      <div class="stamp-name">${trip.name}</div>
      <div class="stamp-stars">
        ${earned ? '★'.repeat(saved.stars) + '☆'.repeat(3 - saved.stars) : trip.code}
        ${saved?.perfect ? ' 👑' : ''}
      </div>
    `;
    passportGrid.appendChild(tile);
  });

  let rank = 'ROOKIE PACKER';
  if (stamps >= 12 && totalStars >= 34) rank = 'WORLD CARRY-ON LEGEND 👑';
  else if (stamps >= 9) rank = 'PLATINUM GLOBETROTTER';
  else if (stamps >= 6) rank = 'ORIGAMI ZIPPER PRO';
  else if (stamps >= 3) rank = 'JETSETTER';

  passportRank.textContent = `RANK: ${rank}  •  ★ ${totalStars}/${TRIPS.length * 3}`;
}

// --- Sound Toggle Sync ---
const SVG_SOUND_ON = `<svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;
const SVG_SOUND_OFF = `<svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;

function syncSoundIcons() {
  const svg = sound.enabled ? SVG_SOUND_ON : SVG_SOUND_OFF;
  document.getElementById('btn-sound').innerHTML = svg;
  document.getElementById('btn-sound-menu').innerHTML = svg;
  document.getElementById('btn-sound-title').innerHTML = svg;
}

// --- Button Bindings ---
btnPlayNow.addEventListener('click', () => {
  sound.ensure();
  sound.playPickup();
  const nextIdx = getRecommendedTripIndex();
  const showGuide = !progress.tutorialDone;
  game.startTrip(nextIdx, showGuide);
});

document.getElementById('btn-open-trips').addEventListener('click', () => {
  sound.ensure();
  sound.playPickup();
  renderTripMenu();
  showMenuView('trips');
});

document.getElementById('btn-open-passport').addEventListener('click', () => {
  sound.ensure();
  sound.playPickup();
  renderPassportModal();
  screenPassport.classList.add('visible');
});

document.getElementById('btn-home-back').addEventListener('click', () => {
  sound.playRemove();
  renderTitleScreen();
  showMenuView('title');
});

document.getElementById('btn-sound-title').addEventListener('click', () => {
  sound.toggle();
  syncSoundIcons();
});

document.getElementById('btn-back').addEventListener('click', () => {
  sound.playRemove();
  menuView = 'trips';
  game.returnToMenu();
});

document.getElementById('btn-reset-bag').addEventListener('click', () => {
  sound.playRemove();
  game.repackCurrent(false);
  showToast('Suitcase emptied!');
});

document.getElementById('btn-sound').addEventListener('click', () => {
  sound.toggle();
  syncSoundIcons();
});

document.getElementById('btn-sound-menu').addEventListener('click', () => {
  sound.toggle();
  syncSoundIcons();
});

document.getElementById('btn-passport').addEventListener('click', () => {
  sound.ensure();
  sound.playPickup();
  renderPassportModal();
  screenPassport.classList.add('visible');
});

document.getElementById('btn-close-passport').addEventListener('click', () => {
  screenPassport.classList.remove('visible');
});

btnRotate.addEventListener('click', () => {
  game.rotateSelectedOrDragged();
});

btnZip.addEventListener('click', () => {
  game.startZipFinale();
});

btnPressDown.addEventListener('click', () => {
  game.triggerSitPress();
});

btnAbortZip.addEventListener('click', () => {
  game.abortZipFinale();
});

btnResultRepack.addEventListener('click', () => {
  sound.playPickup();
  // When burst, keep your packed layout so you can tweak just 1 item!
  game.repackCurrent(game.didBurst);
});

btnResultBoost.addEventListener('click', async () => {
  sound.ensure();
  btnResultBoost.disabled = true;
  showToast('Loading rewarded ad...');
  const earned = await ads.showRewarded();
  btnResultBoost.disabled = false;
  if (earned) {
    sound.playLockClick();
    game.applyRewardBoost();
  } else {
    sound.playInvalid();
    showToast('Ad not ready — try Repack!');
  }
});

btnResultNext.addEventListener('click', async () => {
  sound.playPickup();
  if (game.didBurst) {
    game.repackCurrent(false);
    return;
  }
  await ads.maybeShowInterstitial();
  const nextIdx = game.tripIndex + 1;
  const nextTrip = nextIdx < TRIPS.length ? TRIPS[nextIdx] : null;
  const nextUnlocked =
    nextTrip &&
    (getTotalStars(progress) >= nextTrip.unlockStars ||
      (progress.unlockedTrips || []).includes(nextTrip.id));
  if (nextUnlocked) {
    game.startTrip(nextIdx);
  } else {
    game.returnToMenu();
  }
});

// --- Pointer / Touch / Keyboard Input ---
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) {
    // Right-click rotates!
    game.rotateSelectedOrDragged();
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  const { x, y } = getCanvasCoords(e);
  game.onPointerDown(x, y);
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = getCanvasCoords(e);
  game.onPointerMove(x, y);
});

canvas.addEventListener('pointerup', (e) => {
  const { x, y } = getCanvasCoords(e);
  game.onPointerUp(x, y);
});

canvas.addEventListener('pointercancel', (e) => {
  const { x, y } = getCanvasCoords(e);
  game.onPointerUp(x, y);
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener(
  'wheel',
  (e) => {
    if (game.state === 'packing' && game.trayMaxScroll > 0) {
      const { y } = getCanvasCoords(e);
      if (y >= game.layout.tray.y - 10) {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        game.trayScroll = Math.max(0, Math.min(game.trayMaxScroll, game.trayScroll + delta));
      }
    }
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') {
    e.preventDefault();
    game.rotateSelectedOrDragged();
  } else if (e.code === 'Space') {
    if (game.state === 'packing') {
      e.preventDefault();
      game.rotateSelectedOrDragged();
    } else if (game.state === 'snagged') {
      e.preventDefault();
      game.triggerSitPress();
    } else if (game.state === 'zipping') {
      e.preventDefault();
      game.advanceZipper(game.zipProgress + 0.08);
    }
  } else if (e.code === 'ArrowRight' && game.state === 'zipping') {
    e.preventDefault();
    game.advanceZipper(game.zipProgress + 0.07);
  }
});

// --- Safe-area probe & ResizeObserver (rock-solid on iOS Dynamic Island & Android) ---
function readSafeAreaInsets() {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;' +
    'padding-top:env(safe-area-inset-top, 0px);padding-bottom:env(safe-area-inset-bottom, 0px);';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const top = parseFloat(cs.paddingTop) || 0;
  const bottom = parseFloat(cs.paddingBottom) || 0;
  probe.remove();
  return { top, bottom };
}

function handleResize() {
  const w = shell.clientWidth || window.innerWidth;
  const h = shell.clientHeight || window.innerHeight;
  if (w <= 0 || h <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const insets = readSafeAreaInsets();
  renderer.resize(w, h, dpr);
  game.resize(w, h, insets.top, insets.bottom);
}

window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => handleResize()).observe(shell);
}
handleResize();
requestAnimationFrame(handleResize);
renderTripMenu();
syncSoundIcons();
ads.init().then(() => {
  if (game.state === 'menu') ads.showHomeBanner();
});

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  game.update(dt);
  renderer.render(game, game.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
