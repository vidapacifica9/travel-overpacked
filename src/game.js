// Core game engine for Pack the Carry-On:
// - Spatial polyomino packing with rotation & Soft-item cramming
// - Weight, TSA Liquid, and Bulge/Strain simulation
// - Interactive Zip-It-Closed finale with Snag ("Sit on Suitcase!") mini-game
// - Overstuffed Burst-Open 2D physics explosion

import { TRIPS, rotateShapeCW, getShapeCells } from './trips.js';
import { sound } from './audio.js';

export class PackGame {
  constructor(callbacks) {
    this.cb = callbacks; // { onHudUpdate, onStateChange, onToast, onResult }
    this.w = 480;
    this.h = 840;
    this.safeTop = 0;
    this.safeBottom = 0;

    this.state = 'menu'; // menu | packing | closing_lid | zipping | snagged | locked | burst | result
    this.trip = null;
    this.tripIndex = 0;

    this.itemShapes = new Map(); // item.id -> current rotated shape matrix
    this.placed = []; // { item, col, row, shape, isCrammed, crammedCells, placedAt }
    this.selectedItemId = null;
    this.activeBoost = null; // { extraWeight: 2.0, strainReduction: 0.35 } from Rewarded Ad

    this.drag = null;
    this.pointerDownPos = null;
    this.pointerMoved = false;
    this.trayScroll = 0;
    this.trayMaxScroll = 0;
    this.trayPendingCard = null;
    this.trayScrolling = false;
    this.trayScrollStartX = 0;
    this.trayScrollOrigin = 0;

    this.metrics = {
      weight: 0,
      liquid: 0,
      strain: 0,
      cramCount: 0,
      reqPacked: 0,
      reqTotal: 0,
      vipPacked: 0,
      vipTotal: 0,
      cellsFilled: 0,
      cellsUsable: 1,
      efficiency: 0,
      readyToZip: false,
    };

    // Zipper finale state
    this.lidProgress = 0;
    this.zipProgress = 0;
    this.lastZipTickProg = 0;
    this.zipDragging = false;
    this.snagPoints = [];
    this.nextSnagIdx = 0;
    this.snagHits = 0;
    this.snagTarget = 5;
    this.snagTimer = 0;
    this.snagDuration = 3.0;
    this.snagFatal = false;
    this.sitSquish = 0;

    // Lock / Burst / FX state
    this.didBurst = false;
    this.lockTimer = 0;
    this.burstTimer = 0;
    this.burstBodies = [];
    this.particles = [];
    this.callouts = [];
    this.shake = 0;
    this.time = 0;

    // Interactive first-time finger tutorial: null | 'drag' | 'rotate' | 'zip'
    this.tutorialStep = null;
    this.tutorialEnabled = false;

    this.layout = this.computeLayout();
  }

  resize(w, h, safeTop = 0, safeBottom = 0) {
    this.w = w;
    this.h = h;
    this.safeTop = safeTop;
    this.safeBottom = safeBottom;
    this.layout = this.computeLayout();
    this.cb.onLayoutChange?.(this.layout);
  }

  computeLayout() {
    const padX = 14;
    const topHudH = 108 + (this.safeTop || 0);
    const actionH = 82;
    const bottomPad = 12 + (this.safeBottom || 0);
    const trayH = Math.max(168, Math.min(212, Math.round((this.h - this.safeTop - this.safeBottom) * 0.25)));

    const availW = this.w - padX * 2;
    const availSuitcaseH = Math.max(190, this.h - topHudH - actionH - trayH - bottomPad - 26);

    const cols = this.trip ? this.trip.cols : 5;
    const rows = this.trip ? this.trip.rows : 5;

    const maxGridW = availW - 44;
    const maxGridH = availSuitcaseH - 44;
    const cell = Math.max(30, Math.min(58, Math.floor(Math.min(maxGridW / cols, maxGridH / rows))));

    const gridW = cell * cols;
    const gridH = cell * rows;
    const boxW = gridW + 38;
    const boxH = gridH + 38;

    const boxX = Math.round((this.w - boxW) / 2);
    const boxY = Math.round(topHudH + 22 + (availSuitcaseH - boxH) / 2);

    const gridX = boxX + 19;
    const gridY = boxY + 19;

    const trayY = this.h - trayH - bottomPad;
    const actionY = trayY - actionH - 8;

    return {
      box: { x: boxX, y: boxY, w: boxW, h: boxH },
      grid: { x: gridX, y: gridY, w: gridW, h: gridH, cell },
      actionY,
      tray: { x: padX, y: trayY, w: availW, h: trayH },
    };
  }

  startTrip(tripIndex, enableTutorial = false) {
    this.tripIndex = tripIndex;
    this.trip = TRIPS[tripIndex];
    this.itemShapes.clear();
    for (const item of this.trip.items) {
      this.itemShapes.set(item.id, item.shape.map((r) => [...r]));
    }
    this.placed = [];
    this.selectedItemId = null;
    this.activeBoost = null;
    this.drag = null;
    this.trayScroll = 0;
    this.didBurst = false;
    this.burstBodies = [];
    this.particles = [];
    this.callouts = [];
    this.lidProgress = 0;
    this.zipProgress = 0;
    this.state = 'packing';
    this.tutorialEnabled = Boolean(enableTutorial);
    this.tutorialStep = this.tutorialEnabled ? 'drag' : null;

    this.layout = this.computeLayout();
    this.cb.onLayoutChange?.(this.layout);
    this.recomputeMetrics();
    this.cb.onStateChange?.(this.state);
    this.cb.onHudUpdate?.(this.metrics, this.trip);
    if (!this.tutorialEnabled) {
      this.cb.onToast?.(`${this.trip.twist}: ${this.trip.twistDesc}`);
    }
  }

  applyRewardBoost() {
    this.activeBoost = { extraWeight: 2.0, strainReduction: 0.35 };
    this.repackCurrent(true);
    this.cb.onToast?.('⚡ Heavy-Duty Zipper Active! +2.0kg & -35% Strain!');
  }

  getEffectiveMaxWeight() {
    if (!this.trip) return 10;
    return this.trip.maxWeight + (this.activeBoost ? this.activeBoost.extraWeight : 0);
  }

  repackCurrent(keepLayout = false) {
    if (!this.trip) return;
    if (!keepLayout) {
      this.placed = [];
      for (const item of this.trip.items) {
        this.itemShapes.set(item.id, item.shape.map((r) => [...r]));
      }
    }
    this.drag = null;
    this.didBurst = false;
    this.burstBodies = [];
    this.lidProgress = 0;
    this.zipProgress = 0;
    this.state = 'packing';
    this.recomputeMetrics();
    this.cb.onStateChange?.(this.state);
    this.cb.onHudUpdate?.(this.metrics, this.trip);
  }

  returnToMenu() {
    this.state = 'menu';
    this.drag = null;
    this.cb.onStateChange?.(this.state);
  }

  // --- Tray layout ---
  getUnpackedItems() {
    if (!this.trip) return [];
    const packedIds = new Set(this.placed.map((p) => p.item.id));
    // Essentials first, then VIP Bonus items
    const unpacked = this.trip.items.filter((it) => !packedIds.has(it.id));
    return [
      ...unpacked.filter((it) => it.required),
      ...unpacked.filter((it) => !it.required),
    ];
  }

  getTrayCardRects() {
    const items = this.getUnpackedItems();
    const { tray } = this.layout;
    if (items.length === 0) {
      this.trayMaxScroll = 0;
      this.trayScroll = 0;
      return [];
    }

    const padX = 12;
    const topOffset = 26;
    const padBottom = 14;
    const gap = 10;

    const innerW = tray.w - padX * 2;
    const cardH = Math.max(96, tray.h - topOffset - padBottom);
    // Spacious boutique card width: ~112-122px so 3+ cards show clearly and text NEVER collides!
    const cardW =
      items.length <= 3
        ? Math.min(136, Math.floor((innerW - gap * (items.length - 1)) / items.length))
        : Math.max(108, Math.min(122, Math.floor((innerW - gap * 2) / 3.18)));

    const totalW = items.length * cardW + Math.max(0, items.length - 1) * gap;
    this.trayMaxScroll = Math.max(0, totalW - innerW);
    this.trayScroll = Math.max(0, Math.min(this.trayMaxScroll, this.trayScroll));

    const startX =
      totalW < innerW
        ? tray.x + Math.round((tray.w - totalW) / 2)
        : tray.x + padX - this.trayScroll;

    return items.map((item, idx) => ({
      item,
      shape: this.itemShapes.get(item.id) || item.shape,
      x: startX + idx * (cardW + gap),
      y: tray.y + topOffset,
      w: cardW,
      h: cardH,
    }));
  }

  // --- Placement validation & metrics ---
  getOccupancyMap(excludeItemId = null) {
    // Returns map of "c,r" -> array of placed entries occupying that cell
    const map = new Map();
    for (const p of this.placed) {
      if (p.item.id === excludeItemId) continue;
      for (const [dc, dr] of getShapeCells(p.shape)) {
        const key = `${p.col + dc},${p.row + dr}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(p);
      }
    }
    return map;
  }

  evaluatePlacement(item, shape, col, row, excludeItemId = null) {
    const trip = this.trip;
    const blocked = new Set(trip.blocked.map(([c, r]) => `${c},${r}`));
    const occ = this.getOccupancyMap(excludeItemId);
    const cells = getShapeCells(shape);

    // Check TSA liquid limit
    const currentLiquid = this.placed
      .filter((p) => p.item.id !== excludeItemId)
      .reduce((s, p) => s + p.item.liquid, 0);
    if (item.liquid > 0 && currentLiquid + item.liquid > trip.maxLiquid) {
      return {
        valid: false,
        isCram: false,
        cramCells: 0,
        cramStrain: 0,
        reason: `TSA LIMIT (${trip.maxLiquid}ml)`,
      };
    }

    let cramCells = 0;

    for (const [dc, dr] of cells) {
      const gc = col + dc;
      const gr = row + dr;
      if (gc < 0 || gc >= trip.cols || gr < 0 || gr >= trip.rows) {
        return { valid: false, isCram: false, cramCells: 0, cramStrain: 0, reason: 'OUT OF BAG' };
      }
      const key = `${gc},${gr}`;
      if (blocked.has(key)) {
        return { valid: false, isCram: false, cramCells: 0, cramStrain: 0, reason: 'WHEEL WELL' };
      }
      const existing = occ.get(key);
      if (existing && existing.length > 0) {
        // Can cram ONLY if there is 1 item there, it is SOFT, and the incoming item isn't double-crammed
        if (existing.length >= 2) {
          return { valid: false, isCram: false, cramCells: 0, cramStrain: 0, reason: 'TOO THICK!' };
        }
        const base = existing[0].item;
        if (!base.soft) {
          return {
            valid: false,
            isCram: false,
            cramCells: 0,
            cramStrain: 0,
            reason: base.fragile ? 'FRAGILE ITEM!' : 'HARD ITEM!',
          };
        }
        cramCells++;
      }
    }

    return {
      valid: true,
      isCram: cramCells > 0,
      cramCells,
      cramStrain: Math.round(cramCells * 18 * (trip.strainMult || 1)),
      reason: null,
    };
  }

  recomputeMetrics() {
    if (!this.trip) return;
    const trip = this.trip;
    let weight = 0;
    let liquid = 0;
    let cramCellsTotal = 0;
    let reqPacked = 0;
    let vipPacked = 0;

    const covered = new Set();
    for (const p of this.placed) {
      weight += p.item.weight;
      liquid += p.item.liquid;
      if (p.item.required) reqPacked++;
      else vipPacked++;
      if (p.isCrammed) cramCellsTotal += p.crammedCells || 1;
      for (const [dc, dr] of getShapeCells(p.shape)) {
        covered.add(`${p.col + dc},${p.row + dr}`);
      }
    }

    const reqTotal = trip.items.filter((i) => i.required).length;
    const vipTotal = trip.items.filter((i) => !i.required).length;
    const cellsUsable = trip.cols * trip.rows - trip.blocked.length;
    const efficiency = Math.round((covered.size / Math.max(1, cellsUsable)) * 100);

    // Strain calculation scaled by trip.strainMult (1.0x Easy -> 1.45x Boss):
    // - Crammed cells: +18% per overlapped cell
    // - Near max weight (>88%): mild tension (+0..12%)
    // - Over max weight: +34% per kg over!
    const effMaxWeight = this.getEffectiveMaxWeight();
    const mult = (trip.strainMult || 1.0) * (this.activeBoost ? 1 - this.activeBoost.strainReduction : 1);
    let strain = cramCellsTotal * 18 * mult;
    const weightRatio = weight / effMaxWeight;
    if (weightRatio > 0.88 && weightRatio <= 1.0) {
      strain += ((weightRatio - 0.88) / 0.12) * 12 * mult;
    } else if (weight > effMaxWeight) {
      strain += (12 + (weight - effMaxWeight) * 34) * mult;
    }
    strain = Math.min(160, Math.max(0, Math.round(strain)));

    this.metrics = {
      weight: Math.round(weight * 10) / 10,
      maxWeight: effMaxWeight,
      boosted: Boolean(this.activeBoost),
      liquid,
      strain,
      cramCount: cramCellsTotal,
      reqPacked,
      reqTotal,
      vipPacked,
      vipTotal,
      cellsFilled: covered.size,
      cellsUsable,
      efficiency,
      readyToZip: reqPacked === reqTotal,
    };

    this.cb.onHudUpdate?.(this.metrics, this.trip);
  }

  getHoverPlacement() {
    if (!this.drag || !this.trip) return null;
    const { grid } = this.layout;
    const rows = this.drag.shape.length;
    const cols = this.drag.shape[0].length;
    const itemW = cols * grid.cell;
    const itemH = rows * grid.cell;

    // Center of dragged item (matches renderer's -14 lift)
    const cx = this.drag.x;
    const cy = this.drag.y - 14;
    const topLeftX = cx - itemW / 2;
    const topLeftY = cy - itemH / 2;

    const col = Math.round((topLeftX - grid.x) / grid.cell);
    const row = Math.round((topLeftY - grid.y) / grid.cell);

    // Only show ghost if pointer is reasonably near the suitcase
    const { box } = this.layout;
    if (
      cx < box.x - 40 ||
      cx > box.x + box.w + 40 ||
      cy < box.y - 40 ||
      cy > box.y + box.h + 45
    ) {
      return null;
    }

    const evalRes = this.evaluatePlacement(
      this.drag.item,
      this.drag.shape,
      col,
      row,
      this.drag.fromPlacedId
    );
    return { col, row, ...evalRes };
  }

  rotateSelectedOrDragged() {
    if (this.state !== 'packing') return;
    if (this.drag) {
      this.drag.shape = rotateShapeCW(this.drag.shape);
      this.itemShapes.set(this.drag.item.id, this.drag.shape);
      sound.playRotate();
      return;
    }

    // Rotate selected item in tray or on board
    let targetId = this.selectedItemId;
    if (!targetId) {
      const unpacked = this.getUnpackedItems();
      if (unpacked.length > 0) targetId = unpacked[0].id;
    }
    if (!targetId) return;

    const placedIdx = this.placed.findIndex((p) => p.item.id === targetId);
    if (placedIdx >= 0) {
      const p = this.placed[placedIdx];
      const nextShape = rotateShapeCW(p.shape);
      const check = this.evaluatePlacement(p.item, nextShape, p.col, p.row, p.item.id);
      if (check.valid) {
        p.shape = nextShape;
        p.isCrammed = check.isCram;
        p.crammedCells = check.cramCells;
        p.placedAt = this.time;
        this.itemShapes.set(p.item.id, nextShape);
        sound.playRotate();
        this.recomputeMetrics();
      } else {
        sound.playInvalid();
        this.cb.onToast?.('No room to rotate here — drag out first!');
      }
      return;
    }

    const curShape = this.itemShapes.get(targetId);
    if (curShape) {
      this.itemShapes.set(targetId, rotateShapeCW(curShape));
      sound.playRotate();
      if (this.tutorialStep === 'rotate') {
        this.tutorialStep = null;
      }
    }
  }

  // --- Pointer handling ---
  onPointerDown(x, y) {
    sound.ensure();
    this.pointerDownPos = { x, y };
    this.pointerMoved = false;

    if (this.state === 'packing') {
      // 1. Check packed items in suitcase (top layer first!)
      const { grid } = this.layout;
      const ordered = [
        ...this.placed.filter((p) => p.isCrammed),
        ...this.placed.filter((p) => !p.isCrammed),
      ];
      for (const p of ordered) {
        for (const [dc, dr] of getShapeCells(p.shape)) {
          const cx = grid.x + (p.col + dc) * grid.cell;
          const cy = grid.y + (p.row + dr) * grid.cell;
          if (x >= cx && x <= cx + grid.cell && y >= cy && y <= cy + grid.cell) {
            this.selectedItemId = p.item.id;
            this.drag = {
              item: p.item,
              shape: p.shape.map((r) => [...r]),
              x,
              y,
              fromPlacedId: p.item.id,
              origCol: p.col,
              origRow: p.row,
              origShape: p.shape.map((r) => [...r]),
            };
            sound.playPickup();
            return;
          }
        }
      }

      // 2. Check tray cards (smart gesture: horizontal swipe scrolls shelf, upward drag picks up!)
      const { tray } = this.layout;
      if (x >= tray.x && x <= tray.x + tray.w && y >= tray.y && y <= tray.y + tray.h) {
        const cards = this.getTrayCardRects();
        let hitCard = null;
        for (const card of cards) {
          if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
            hitCard = card;
            break;
          }
        }
        if (hitCard) {
          this.selectedItemId = hitCard.item.id;
          if (this.trayMaxScroll > 0) {
            // Wait briefly for drag direction to decide scroll vs item pickup
            this.trayPendingCard = hitCard;
            this.trayScrolling = false;
            this.trayScrollStartX = x;
            this.trayScrollOrigin = this.trayScroll;
          } else {
            this.drag = {
              item: hitCard.item,
              shape: hitCard.shape.map((r) => [...r]),
              x,
              y,
              fromPlacedId: null,
            };
            sound.playPickup();
          }
          return;
        } else if (this.trayMaxScroll > 0) {
          this.trayScrolling = true;
          this.trayScrollStartX = x;
          this.trayScrollOrigin = this.trayScroll;
          return;
        }
      }
    } else if (this.state === 'zipping') {
      const pull = this.getPointOnZipperTrack(this.zipProgress);
      const dist = Math.hypot(x - pull.x, y - pull.y);
      if (dist < 62) {
        this.zipDragging = true;
      } else {
        // Also allow grabbing anywhere along the upcoming track
        const proj = this.projectToZipperTrack(x, y);
        if (proj.dist < 44 && proj.progress >= this.zipProgress - 0.05) {
          this.zipDragging = true;
        }
      }
    } else if (this.state === 'snagged') {
      // Tapping directly on the suitcase also counts as sitting on it!
      const { box } = this.layout;
      if (x >= box.x - 16 && x <= box.x + box.w + 16 && y >= box.y - 16 && y <= box.y + box.h + 16) {
        this.triggerSitPress();
      }
    }
  }

  onPointerMove(x, y) {
    if (this.pointerDownPos) {
      if (Math.hypot(x - this.pointerDownPos.x, y - this.pointerDownPos.y) > 9) {
        this.pointerMoved = true;
      }
    }

    if (this.state === 'packing') {
      if (this.trayPendingCard && this.pointerDownPos) {
        const dx = x - this.pointerDownPos.x;
        const dy = y - this.pointerDownPos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          // Horizontal swipe -> scroll tray; upward/vertical drag -> pick up item!
          if (Math.abs(dx) > Math.abs(dy) * 1.25 && dy > -10) {
            this.trayScrolling = true;
            this.trayPendingCard = null;
          } else {
            const card = this.trayPendingCard;
            this.trayPendingCard = null;
            this.drag = {
              item: card.item,
              shape: card.shape.map((r) => [...r]),
              x,
              y,
              fromPlacedId: null,
            };
            sound.playPickup();
          }
        }
      }

      if (this.trayScrolling) {
        this.trayScroll = Math.max(
          0,
          Math.min(this.trayMaxScroll, this.trayScrollOrigin - (x - this.trayScrollStartX))
        );
        return;
      }

      if (this.drag) {
        this.drag.x = x;
        this.drag.y = y;
      }
    } else if (this.state === 'zipping' && this.zipDragging) {
      const proj = this.projectToZipperTrack(x, y);
      if (proj.progress > this.zipProgress) {
        // Clamp jump so player genuinely zips around corners
        const nextProg = Math.min(proj.progress, this.zipProgress + 0.14);
        this.advanceZipper(nextProg);
      }
    }
  }

  onPointerUp(x, y) {
    if (this.state === 'packing' && this.trayPendingCard) {
      // Quick tap on a tray card rotates it!
      const card = this.trayPendingCard;
      this.trayPendingCard = null;
      this.trayScrolling = false;
      this.selectedItemId = card.item.id;
      this.rotateSelectedOrDragged();
      this.pointerDownPos = null;
      return;
    }
    if (this.trayScrolling) {
      this.trayScrolling = false;
      this.pointerDownPos = null;
      return;
    }

    if (this.state === 'packing' && this.drag) {
      const drag = this.drag;
      const wasTap = !this.pointerMoved;

      if (wasTap) {
        // Quick tap rotates the item!
        this.drag = null;
        this.selectedItemId = drag.item.id;
        this.rotateSelectedOrDragged();
        return;
      }

      const hover = this.getHoverPlacement();
      this.drag = null;

      if (hover && hover.valid) {
        // Remove old placement if moved from suitcase
        if (drag.fromPlacedId) {
          this.placed = this.placed.filter((p) => p.item.id !== drag.fromPlacedId);
        }
        this.placed.push({
          item: drag.item,
          col: hover.col,
          row: hover.row,
          shape: drag.shape,
          isCrammed: hover.isCram,
          crammedCells: hover.cramCells,
          placedAt: this.time,
        });
        this.itemShapes.set(drag.item.id, drag.shape);
        this.selectedItemId = drag.item.id;

        sound.playPlace(hover.isCram, !drag.item.required);
        this.recomputeMetrics();

        // Advance first-time finger tutorial cleanly without blocking!
        if (this.tutorialStep === 'drag') {
          this.tutorialStep = 'rotate';
        } else if (this.tutorialStep === 'rotate' && this.placed.length >= 2) {
          this.tutorialStep = null;
        }

        // Juice particles & callout
        const { grid } = this.layout;
        const px = grid.x + (hover.col + drag.shape[0].length / 2) * grid.cell;
        const py = grid.y + (hover.row + drag.shape[0].length / 2) * grid.cell;

        if (hover.isCram) {
          this.shake = 0.35;
          this.spawnSparks(px, py, '#f5a623', 10);
          this.addCallout(px, py - 12, `CRAMMED! +${hover.cramStrain}%`, '#f5a623');
        } else if (!drag.item.required) {
          this.spawnSparks(px, py, '#ffd166', 12);
          this.addCallout(px, py - 12, `VIP +${drag.item.points}!`, '#ffd166');
        } else {
          this.spawnSparks(px, py, '#27b89c', 6);
        }

        if (this.metrics.weight > this.trip.maxWeight) {
          this.cb.onToast?.('⚠️ Overweight! Zipper bulge risk is rising!');
        }
      } else if (drag.fromPlacedId) {
        // If dropped in tray area, unpack it cleanly!
        const { tray } = this.layout;
        if (y >= tray.y - 24) {
          this.placed = this.placed.filter((p) => p.item.id !== drag.fromPlacedId);
          sound.playRemove();
          this.recomputeMetrics();
        } else {
          // Invalid spot inside suitcase -> bounce back with feedback
          sound.playInvalid();
          if (hover && hover.reason) {
            this.cb.onToast?.(hover.reason);
          }
        }
      } else if (hover && !hover.valid) {
        sound.playInvalid();
        if (hover.reason) {
          this.cb.onToast?.(hover.reason);
        }
      }
    }

    this.zipDragging = false;
    this.pointerDownPos = null;
  }

  // --- Zipper Finale ---
  startZipFinale() {
    if (this.state !== 'packing' || !this.metrics.readyToZip) return;
    this.state = 'closing_lid';
    this.lidProgress = 0;
    this.zipProgress = 0;
    this.lastZipTickProg = 0;
    this.didBurst = false;
    this.nextSnagIdx = 0;

    // Decide snag points based on strain & trip difficulty parameters!
    const s = this.metrics.strain;
    const thresh = this.trip.snagThreshold ?? 20;
    const baseHits = this.trip.snagBaseHits ?? 5;
    const dur = this.trip.snagDuration ?? 3.0;

    if (s <= thresh) {
      this.snagPoints = [];
    } else if (s <= 52) {
      this.snagPoints = [{ prog: 0.48, hits: baseHits, dur, fatal: false }];
    } else if (s <= 95) {
      if (this.trip.bossSnags && s >= 70) {
        // Triple-snag Boss Zipper!
        this.snagPoints = [
          { prog: 0.28, hits: baseHits, dur, fatal: false },
          { prog: 0.56, hits: baseHits + 1, dur: dur * 0.95, fatal: false },
          { prog: 0.82, hits: baseHits + 1, dur: dur * 0.92, fatal: false },
        ];
      } else {
        this.snagPoints = [
          { prog: 0.36, hits: baseHits, dur, fatal: false },
          { prog: 0.74, hits: baseHits + 1, dur: dur * 0.94, fatal: false },
        ];
      }
    } else {
      // >95% strain: dramatic snag then guaranteed BURST OPEN!
      this.snagPoints = [
        { prog: 0.34, hits: baseHits, dur, fatal: false },
        { prog: 0.68, hits: 99, dur: 1.5, fatal: true },
      ];
    }

    sound.playLidClose();
    this.shake = 0.25;
    this.cb.onStateChange?.(this.state);
  }

  abortZipFinale() {
    if (this.state !== 'zipping' && this.state !== 'snagged' && this.state !== 'closing_lid') return;
    this.state = 'packing';
    this.lidProgress = 0;
    this.zipProgress = 0;
    this.zipDragging = false;
    sound.playRemove();
    this.cb.onStateChange?.(this.state);
  }

  getZipperTrackPoints() {
    const { box } = this.layout;
    const pad = 11;
    const left = box.x + pad;
    const right = box.x + box.w - pad;
    const top = box.y + pad;
    const bottom = box.y + box.h - pad;
    return [
      { x: left, y: bottom - 12 },
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom - 12 },
    ];
  }

  getTrackSegmentLengths(pts) {
    const lens = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lens.push(l);
      total += l;
    }
    return { lens, total };
  }

  getPointOnZipperTrack(progress) {
    const pts = this.getZipperTrackPoints();
    const { lens, total } = this.getTrackSegmentLengths(pts);
    let target = Math.max(0, Math.min(1, progress)) * total;
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] || i === lens.length - 1) {
        const t = lens[i] > 0 ? Math.min(1, target / lens[i]) : 0;
        return {
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
          y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
        };
      }
      target -= lens[i];
    }
    return pts[pts.length - 1];
  }

  sampleTrackUpTo(progress) {
    const pts = this.getZipperTrackPoints();
    const { lens, total } = this.getTrackSegmentLengths(pts);
    let target = Math.max(0, Math.min(1, progress)) * total;
    const out = [pts[0]];
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i]) {
        const t = lens[i] > 0 ? target / lens[i] : 0;
        out.push({
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
          y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
        });
        break;
      } else {
        out.push(pts[i + 1]);
        target -= lens[i];
      }
    }
    return out;
  }

  projectToZipperTrack(px, py) {
    const pts = this.getZipperTrackPoints();
    const { lens, total } = this.getTrackSegmentLengths(pts);
    let bestDist = Infinity;
    let bestProg = 0;
    let acc = 0;

    for (let i = 0; i < lens.length; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 0 ? ((px - a.x) * dx + (py - a.y) * dy) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      const dist = Math.hypot(px - cx, py - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestProg = (acc + lens[i] * t) / total;
      }
      acc += lens[i];
    }
    return { progress: bestProg, dist: bestDist };
  }

  advanceZipper(nextProg) {
    if (this.state !== 'zipping') return;
    this.zipProgress = Math.min(1, nextProg);

    if (this.tutorialStep === 'zip' && this.zipProgress >= 0.14) {
      this.tutorialStep = null;
      this.tutorialEnabled = false;
      this.cb.onTutorialComplete?.();
    }

    // Zipper tooth audio + tiny metallic sparks
    if (this.zipProgress - this.lastZipTickProg >= 0.032) {
      this.lastZipTickProg = this.zipProgress;
      sound.playZipTick(this.zipProgress, this.metrics.strain / 100);
      const pt = this.getPointOnZipperTrack(this.zipProgress);
      if (this.metrics.strain > 25) {
        this.spawnSparks(pt.x, pt.y, '#ffd166', 3);
      }
    }

    // Check snag triggers
    if (this.nextSnagIdx < this.snagPoints.length) {
      const snag = this.snagPoints[this.nextSnagIdx];
      if (this.zipProgress >= snag.prog) {
        this.zipProgress = snag.prog;
        this.zipDragging = false;
        this.state = 'snagged';
        this.snagHits = 0;
        this.snagTarget = snag.hits;
        this.snagFatal = snag.fatal;
        this.snagDuration = snag.fatal ? 1.5 : snag.dur || 3.0;
        this.snagTimer = this.snagDuration;
        this.shake = 0.65;

        const pt = this.getPointOnZipperTrack(this.zipProgress);
        const sparkColor = this.trip.frozenZipper ? '#74b9ff' : '#ff5e4d';
        this.spawnSparks(pt.x, pt.y, sparkColor, 16);
        this.addCallout(
          pt.x,
          pt.y - 16,
          snag.fatal ? 'TOO FULL!!' : this.trip.frozenZipper ? '🧊 FROZEN SNAG!' : 'SNAGGED!',
          sparkColor
        );
        sound.playSnag();
        this.cb.onStateChange?.(this.state);
        return;
      }
    }

    // Check completion!
    if (this.zipProgress >= 0.985) {
      this.zipProgress = 1;
      this.zipDragging = false;
      this.completeZipSuccess();
    }
  }

  triggerSitPress() {
    if (this.state !== 'snagged') return;
    this.sitSquish = 1.0;
    this.shake = 0.35;
    sound.playSitPress();

    const { box } = this.layout;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    this.spawnSparks(cx, cy, '#ffd166', 7);

    if (this.snagFatal) {
      // Hopelessly overstuffed — pressing accelerates the hilarious explosion!
      this.snagTimer -= 0.42;
      this.addCallout(cx, cy - 28, 'CREAAAK!!', '#ff5e4d');
      if (this.snagTimer <= 0) {
        this.triggerBurstOpen();
      }
      return;
    }

    this.snagHits++;
    this.addCallout(cx + (Math.random() - 0.5) * 60, cy - 30, 'SQUISH!', '#6ee7b7');

    if (this.snagHits >= this.snagTarget) {
      // Snag cleared! Resume zipping!
      this.nextSnagIdx++;
      this.state = 'zipping';
      this.zipProgress = Math.min(0.95, this.zipProgress + 0.04);
      this.addCallout(cx, cy - 40, 'UNSTUCK! KEEP ZIPPING!', '#27b89c');
      sound.playRotate();
      this.cb.onStateChange?.(this.state);
    }
  }

  completeZipSuccess() {
    this.state = 'locked';
    this.lockTimer = 0;
    this.shake = 0.45;
    sound.playLockClick();

    const { box } = this.layout;
    this.spawnConfetti(box.x + box.w / 2, box.y + box.h / 2, 55);
    this.cb.onStateChange?.(this.state);
  }

  triggerBurstOpen() {
    this.state = 'burst';
    this.didBurst = true;
    this.burstTimer = 0;
    this.shake = 1.3;
    sound.playBurst();

    const { box, grid } = this.layout;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    this.spawnSparks(cx, cy, '#ff5e4d', 36);
    this.spawnSparks(cx, cy, '#ffd166', 24);
    this.addCallout(cx, cy - 20, '💥 BURST OPEN!! 💥', '#ff3b30');

    // Convert every packed item into a hilarious flying 2D physics body!
    this.burstBodies = this.placed.map((p) => {
      const ix = grid.x + (p.col + p.shape[0].length / 2) * grid.cell;
      const iy = grid.y + (p.row + p.shape.length / 2) * grid.cell;
      const angle = Math.atan2(iy - cy, ix - cx) + (Math.random() - 0.5) * 0.7;
      const speed = 260 + Math.random() * 340;
      return {
        item: p.item,
        shape: p.shape,
        cell: grid.cell,
        x: ix,
        y: iy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 220,
        rot: 0,
        vrot: (Math.random() - 0.5) * 14,
      };
    });

    this.cb.onStateChange?.(this.state);
  }

  computeResult() {
    const m = this.metrics;
    if (this.didBurst) {
      return {
        burst: true,
        stars: 0,
        score: 0,
        perfect: false,
        title: 'ZIPPER EXPLODED!',
        subtitle:
          m.strain > 95
            ? 'Way too overstuffed — unpack 1 item or reorganize!'
            : 'The bulge won! Tap faster when sitting on the bag!',
        efficiency: m.efficiency,
        weightText: `${m.weight.toFixed(1)} / ${this.trip.maxWeight.toFixed(1)} kg`,
        liquidText: `${m.liquid} / ${this.trip.maxLiquid} ml`,
        vipText: `${m.vipPacked} / ${m.vipTotal}`,
      };
    }

    let stars = 1;
    const strictThreeStar =
      this.trip.difficulty === 'HARD' ||
      this.trip.difficulty === 'EXPERT' ||
      this.trip.difficulty === 'BOSS';
    if (m.vipPacked >= Math.max(1, Math.floor(m.vipTotal / 2))) stars = 2;
    if (strictThreeStar) {
      if (m.vipPacked === m.vipTotal) stars = 3;
    } else if (m.vipPacked >= Math.max(2, m.vipTotal - 1) || m.vipPacked === m.vipTotal) {
      stars = 3;
    }

    const perfect = m.vipPacked === m.vipTotal && m.reqPacked === m.reqTotal;
    const itemPoints = this.placed.reduce((s, p) => s + p.item.points, 0);
    const effBonus = m.efficiency * 4;
    const riskBonus = m.strain > 20 ? m.strain * 3 : 0;
    const score = itemPoints + effBonus + riskBonus + (perfect ? 500 : 0);

    let subtitle = 'Carry-On Traveler';
    if (perfect && m.strain > 45) subtitle = 'Daredevil Zipper Legend!';
    else if (perfect) subtitle = 'Master Origami Packer!';
    else if (stars === 3) subtitle = 'VIP Packing Pro!';
    else if (stars === 2) subtitle = 'Smart Frequent Flyer';

    return {
      burst: false,
      stars,
      score,
      perfect,
      title: perfect ? 'PERFECT PACK!' : 'CLEARED FOR TAKEOFF!',
      subtitle,
      efficiency: m.efficiency,
      weightText: `${m.weight.toFixed(1)} / ${this.trip.maxWeight.toFixed(1)} kg`,
      liquidText: `${m.liquid} / ${this.trip.maxLiquid} ml`,
      vipText: `${m.vipPacked} / ${m.vipTotal}`,
    };
  }

  // --- Update loop ---
  update(dt) {
    this.time += dt;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.8);
    }
    if (this.sitSquish > 0) {
      this.sitSquish = Math.max(0, this.sitSquish - dt * 5.5);
    }

    if (this.state === 'closing_lid') {
      this.lidProgress = Math.min(1, this.lidProgress + dt * 3.8);
      if (this.lidProgress >= 1) {
        this.state = 'zipping';
        if (this.tutorialEnabled) {
          this.tutorialStep = 'zip';
        }
        this.cb.onStateChange?.(this.state);
      }
    } else if (this.state === 'snagged') {
      this.snagTimer -= dt;
      if (Math.random() < dt * 14) {
        const pt = this.getPointOnZipperTrack(this.zipProgress);
        this.spawnSparks(pt.x, pt.y, '#ff5e4d', 2);
      }
      if (this.snagTimer <= 0) {
        this.triggerBurstOpen();
      }
    } else if (this.state === 'locked') {
      const prev = this.lockTimer;
      this.lockTimer += dt;
      if (prev < 0.25 && this.lockTimer >= 0.25) {
        sound.playStamp();
        this.shake = 0.35;
      }
      if (this.lockTimer >= 1.25) {
        this.state = 'result';
        this.cb.onStateChange?.(this.state);
        this.cb.onResult?.(this.computeResult());
      }
    } else if (this.state === 'burst') {
      this.burstTimer += dt;
      // Update burst 2D physics
      for (const b of this.burstBodies) {
        b.vy += 980 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vrot * dt;

        // Bounce off walls & floor
        if (b.x < 30) {
          b.x = 30;
          b.vx = Math.abs(b.vx) * 0.65;
        } else if (b.x > this.w - 30) {
          b.x = this.w - 30;
          b.vx = -Math.abs(b.vx) * 0.65;
        }
        if (b.y > this.h - 40) {
          b.y = this.h - 40;
          b.vy = -Math.abs(b.vy) * 0.52;
          b.vx *= 0.82;
          b.vrot *= 0.78;
        }
      }

      if (this.burstTimer >= 1.45) {
        this.state = 'result';
        this.cb.onStateChange?.(this.state);
        this.cb.onResult?.(this.computeResult());
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y -= 36 * dt;
    }
  }

  // --- FX helpers ---
  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        gravity: 340,
        size: 4 + Math.random() * 5,
        color,
        shape: 'circle',
        rot: 0,
        vrot: 0,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  spawnConfetti(x, y, count) {
    const colors = ['#f5a623', '#e85d3f', '#27b89c', '#2d7ff9', '#fd79a8', '#ffd166'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 320;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 160,
        gravity: 480,
        size: 7 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: 'rect',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 14,
        life: 1.1 + Math.random() * 0.8,
        maxLife: 1.9,
      });
    }
  }

  addCallout(x, y, text, color) {
    this.callouts.push({
      x,
      y,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }
}
