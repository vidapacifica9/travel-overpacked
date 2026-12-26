// Tactile HTML5 Canvas renderer for Pack the Carry-On.
// Features a 3D recessed hard-shell carry-on suitcase with corner guards & X-straps,
// seamless unified polyomino items (zero cell-gap artifacts), vivid icons,
// celebratory packed-tray preview, and an animated zipper finale with directional cues.

import { getShapeCells } from './trips.js';
import { drawItemIllustration } from './itemArt.js';
import { drawDestinationScenery } from './scenery.js';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function customRoundRect(ctx, x, y, w, h, tl, tr, br, bl) {
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function shadeHex(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + Math.round(2.55 * percent)));
  return `rgb(${r}, ${g}, ${b})`;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
  }

  resize(w, h, dpr) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  render(game, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx, game, time);

    if (!game.trip) {
      ctx.restore();
      return;
    }

    const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;
    const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    this.drawSuitcase(ctx, game, time);

    if (game.state !== 'burst') {
      this.drawPackedItems(ctx, game, time);
    }

    if (game.drag && game.state === 'packing') {
      this.drawDragGhost(ctx, game, time);
    }

    if (
      game.state === 'closing_lid' ||
      game.state === 'zipping' ||
      game.state === 'snagged' ||
      game.state === 'locked' ||
      game.state === 'result'
    ) {
      if (!game.didBurst) {
        this.drawClosedLidAndZipper(ctx, game, time);
      }
    }

    if (game.state === 'burst' || (game.state === 'result' && game.didBurst)) {
      this.drawBurstItems(ctx, game);
    }

    ctx.restore();

    if (game.state === 'packing') {
      this.drawTray(ctx, game, time);
    }

    if (game.drag && game.state === 'packing') {
      this.drawDraggedItem(ctx, game, time);
    }

    this.drawParticles(ctx, game);
    this.drawCallouts(ctx, game);

    // Interactive first-time finger tutorial overlay (hidden while actively dragging)
    if (game.tutorialStep && !game.drag && !game.zipDragging) {
      this.drawTutorialFinger(ctx, game, time);
    }

    ctx.restore();
  }

  drawBackdrop(ctx, game, time) {
    if (game && game.trip) {
      drawDestinationScenery(ctx, game.trip.id, this.w, this.h, time);
      return;
    }
    const grad = ctx.createLinearGradient(0, 0, 0, this.h);
    grad.addColorStop(0, '#f9f4ec');
    grad.addColorStop(1, '#eae0d0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  drawSuitcase(ctx, game, time) {
    const { box, grid } = game.layout;
    const trip = game.trip;
    const strain = game.metrics.strain;

    const bulgePulse =
      strain > 20
        ? Math.sin(time * (4 + strain * 0.06)) * Math.min(0.028, (strain - 20) * 0.0003)
        : 0;
    const sitSquish = game.sitSquish || 0;

    ctx.save();
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(1 + bulgePulse + sitSquish * 0.05, 1 + bulgePulse - sitSquish * 0.05);
    ctx.translate(-cx, -cy);

    // Telescoping aluminum handle at top
    const handleW = Math.min(114, box.w * 0.38);
    const handleX = cx - handleW / 2;
    const handleY = box.y - 25;

    // Metallic rods
    const rodGrad = ctx.createLinearGradient(handleX, 0, handleX + 10, 0);
    rodGrad.addColorStop(0, '#6c665f');
    rodGrad.addColorStop(0.5, '#b8b0a6');
    rodGrad.addColorStop(1, '#4d4741');
    ctx.fillStyle = rodGrad;
    roundRect(ctx, handleX + 10, handleY + 7, 8, 22, 2);
    ctx.fill();
    roundRect(ctx, handleX + handleW - 18, handleY + 7, 8, 22, 2);
    ctx.fill();

    // Soft-touch handle grip
    ctx.fillStyle = '#24201d';
    roundRect(ctx, handleX, handleY, handleW, 13, 6.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(ctx, handleX + 12, handleY + 2.5, handleW - 24, 3, 2);
    ctx.fill();

    // Spinner caster wheels at bottom
    const wheelY = box.y + box.h - 4;
    [box.x + 28, box.x + box.w - 48].forEach((wx) => {
      ctx.fillStyle = '#231f1c';
      roundRect(ctx, wx, wheelY, 20, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#4a433d';
      roundRect(ctx, wx + 4, wheelY + 3, 12, 3, 1.5);
      ctx.fill();
    });

    // Deep drop shadow under suitcase
    ctx.save();
    ctx.shadowColor = 'rgba(31, 27, 24, 0.28)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = trip.shellDark;
    roundRect(ctx, box.x, box.y, box.w, box.h, 25);
    ctx.fill();
    ctx.restore();

    // Outer hard-shell body
    const shellGrad = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    shellGrad.addColorStop(0, shadeHex(trip.shellColor, 10));
    shellGrad.addColorStop(0.5, trip.shellColor);
    shellGrad.addColorStop(1, trip.shellDark);
    ctx.fillStyle = shellGrad;
    roundRect(ctx, box.x, box.y, box.w, box.h, 25);
    ctx.fill();

    // Brushed metal corner guards with rivets
    this.drawCornerGuards(ctx, box);

    // Subtle specular outer rim
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    roundRect(ctx, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 23);
    ctx.stroke();

    // Zipper track fabric channel
    const pad = 11;
    ctx.strokeStyle = '#25211e';
    ctx.lineWidth = 5.5;
    roundRect(ctx, box.x + pad, box.y + pad, box.w - pad * 2, box.h - pad * 2, 16);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([3.5, 4]);
    ctx.strokeStyle = '#e6c253';
    ctx.lineWidth = 2;
    roundRect(ctx, box.x + pad, box.y + pad, box.w - pad * 2, box.h - pad * 2, 16);
    ctx.stroke();
    ctx.restore();

    // Interior quilted cavity
    const cavX = grid.x - 6;
    const cavY = grid.y - 6;
    const cavW = grid.w + 12;
    const cavH = grid.h + 12;

    ctx.fillStyle = trip.liningColor;
    roundRect(ctx, cavX, cavY, cavW, cavH, 12);
    ctx.fill();

    // Clip interior details
    ctx.save();
    roundRect(ctx, cavX, cavY, cavW, cavH, 12);
    ctx.clip();

    // Cross-hatch quilted fabric pattern
    ctx.strokeStyle = 'rgba(130, 110, 88, 0.08)';
    ctx.lineWidth = 1;
    for (let i = -cavH; i < cavW + cavH; i += 20) {
      ctx.beginPath();
      ctx.moveTo(cavX + i, cavY);
      ctx.lineTo(cavX + i + cavH, cavY + cavH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cavX + i + cavH, cavY);
      ctx.lineTo(cavX + i, cavY + cavH);
      ctx.stroke();
    }

    // Subtle elastic X-straps + buckle in background of lining
    ctx.strokeStyle = 'rgba(35, 31, 28, 0.07)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cavX + 10, cavY + 10);
    ctx.lineTo(cavX + cavW - 10, cavY + cavH - 10);
    ctx.moveTo(cavX + cavW - 10, cavY + 10);
    ctx.lineTo(cavX + 10, cavY + cavH - 10);
    ctx.stroke();

    ctx.fillStyle = 'rgba(35, 31, 28, 0.09)';
    roundRect(ctx, cx - 14, cy - 10, 28, 20, 5);
    ctx.fill();

    // Recessed inner 3D cavity shadow along top & left
    const topShade = ctx.createLinearGradient(0, cavY, 0, cavY + 14);
    topShade.addColorStop(0, 'rgba(31, 27, 24, 0.16)');
    topShade.addColorStop(1, 'rgba(31, 27, 24, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(cavX, cavY, cavW, 14);

    const leftShade = ctx.createLinearGradient(cavX, 0, cavX + 12, 0);
    leftShade.addColorStop(0, 'rgba(31, 27, 24, 0.12)');
    leftShade.addColorStop(1, 'rgba(31, 27, 24, 0)');
    ctx.fillStyle = leftShade;
    ctx.fillRect(cavX, cavY, 12, cavH);

    ctx.restore();

    // Grid slots
    const blockedSet = new Set(trip.blocked.map(([c, r]) => `${c},${r}`));
    for (let r = 0; r < trip.rows; r++) {
      for (let c = 0; c < trip.cols; c++) {
        const cxCell = grid.x + c * grid.cell;
        const cyCell = grid.y + r * grid.cell;
        const isBlocked = blockedSet.has(`${c},${r}`);

        if (isBlocked) {
          // Molded dark rubber wheel-well bumper
          const bGrad = ctx.createLinearGradient(cxCell, cyCell, cxCell, cyCell + grid.cell);
          bGrad.addColorStop(0, '#5a534c');
          bGrad.addColorStop(1, '#3b3530');
          ctx.fillStyle = bGrad;
          roundRect(ctx, cxCell + 3, cyCell + 3, grid.cell - 6, grid.cell - 6, 9);
          ctx.fill();

          // Molded grip ribs
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 2;
          for (let rib = 0; rib < 3; rib++) {
            const ry = cyCell + grid.cell * (0.3 + rib * 0.2);
            ctx.beginPath();
            ctx.moveTo(cxCell + 10, ry);
            ctx.lineTo(cxCell + grid.cell - 10, ry);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 1.2;
          roundRect(ctx, cxCell + 3, cyCell + 3, grid.cell - 6, grid.cell - 6, 9);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
          roundRect(ctx, cxCell + 2.5, cyCell + 2.5, grid.cell - 5, grid.cell - 5, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(135, 118, 100, 0.2)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // Strain pulse ring around suitcase when strained
    if (strain > 25) {
      const alpha = Math.min(0.7, ((strain - 25) / 80) * (0.5 + 0.4 * Math.sin(time * 8)));
      ctx.strokeStyle = strain > 95 ? `rgba(229, 57, 53, ${alpha})` : `rgba(245, 166, 35, ${alpha})`;
      ctx.lineWidth = 5;
      roundRect(ctx, box.x - 2, box.y - 2, box.w + 4, box.h + 4, 27);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawCornerGuards(ctx, box) {
    // Luxury warm brushed-brass & stitched-leather corner protectors!
    const corners = [
      { x: box.x, y: box.y, dx: 1, dy: 1 },
      { x: box.x + box.w, y: box.y, dx: -1, dy: 1 },
      { x: box.x, y: box.y + box.h, dx: 1, dy: -1 },
      { x: box.x + box.w, y: box.y + box.h, dx: -1, dy: -1 },
    ];
    ctx.save();
    for (const c of corners) {
      const gx = c.x + c.dx * 15;
      const gy = c.y + c.dy * 15;
      const brass = ctx.createRadialGradient(gx - 3, gy - 3, 2, gx, gy, 15);
      brass.addColorStop(0, '#ffe89c');
      brass.addColorStop(0.55, '#d9a441');
      brass.addColorStop(1, '#9c6b1c');
      ctx.fillStyle = brass;
      ctx.beginPath();
      ctx.arc(gx, gy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 46, 10, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Twin tiny brass rivets
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(c.x + c.dx * 11, c.y + c.dy * 11, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 46, 10, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPackedItems(ctx, game, time) {
    const { grid } = game.layout;
    const baseItems = game.placed.filter((p) => !p.isCrammed);
    const topItems = game.placed.filter((p) => p.isCrammed);

    for (const placed of [...baseItems, ...topItems]) {
      if (game.drag && game.drag.fromPlacedId === placed.item.id) continue;
      const px = grid.x + placed.col * grid.cell;
      const py = grid.y + placed.row * grid.cell;

      const age = Math.min(1, (time - placed.placedAt) * 5.5);
      const scale = age < 1 ? 0.88 + Math.sin(age * Math.PI * 0.75) * 0.15 : 1;

      this.drawPolyominoItem(ctx, placed.item, placed.shape, px, py, grid.cell, {
        scale,
        isCrammed: placed.isCrammed,
        selected: game.selectedItemId === placed.item.id,
        time,
      });
    }
  }

  drawPolyominoItem(ctx, item, shape, x, y, cell, opts = {}) {
    const {
      scale = 1,
      alpha = 1,
      isCrammed = false,
      selected = false,
      inTray = false,
      time = 0,
    } = opts;

    const rows = shape.length;
    const cols = shape[0].length;
    const cells = getShapeCells(shape);
    const w = cols * cell;
    const h = rows * cell;
    const cx = x + w / 2;
    const cy = y + h / 2;

    const has = (c, r) => r >= 0 && r < rows && c >= 0 && c < cols && shape[r][c] === 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (isCrammed) {
      ctx.rotate(Math.sin(time * 4 + cx) * 0.02 + 0.025);
      ctx.translate(0, -3.5);
    }
    ctx.translate(-cx, -cy);

    const pad = Math.max(2, cell * 0.065);
    const rad = Math.max(6, cell * 0.24);

    // 1. Unified base silhouette with soft drop shadow (ZERO internal gaps!)
    ctx.save();
    ctx.shadowColor = isCrammed ? 'rgba(229, 57, 53, 0.38)' : 'rgba(31, 27, 24, 0.22)';
    ctx.shadowBlur = isCrammed ? 14 : 7;
    ctx.shadowOffsetY = isCrammed ? 6 : 3.5;

    const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
    bodyGrad.addColorStop(0, shadeHex(item.color, 10));
    bodyGrad.addColorStop(1, shadeHex(item.color, -10));
    ctx.fillStyle = bodyGrad;

    for (const [c, r] of cells) {
      const top = has(c, r - 1);
      const bot = has(c, r + 1);
      const lft = has(c - 1, r);
      const rgt = has(c + 1, r);

      const bx = x + c * cell + (lft ? 0 : pad);
      const by = y + r * cell + (top ? 0 : pad);
      const bw = cell - (lft ? 0 : pad) - (rgt ? 0 : pad) + (rgt ? 0.6 : 0);
      const bh = cell - (top ? 0 : pad) - (bot ? 0 : pad) + (bot ? 0.6 : 0);

      const tl = !top && !lft ? rad : 0;
      const tr = !top && !rgt ? rad : 0;
      const br = !bot && !rgt ? rad : 0;
      const bl = !bot && !lft ? rad : 0;

      customRoundRect(ctx, bx, by, bw, bh, tl, tr, br, bl);
      ctx.fill();
    }
    ctx.restore();

    // 1b. Clip to unified polyomino cells and paint bespoke physical vector illustration!
    ctx.save();
    ctx.beginPath();
    for (const [c, r] of cells) {
      const top = has(c, r - 1);
      const bot = has(c, r + 1);
      const lft = has(c - 1, r);
      const rgt = has(c + 1, r);

      const bx = x + c * cell + (lft ? 0 : pad);
      const by = y + r * cell + (top ? 0 : pad);
      const bw = cell - (lft ? 0 : pad) - (rgt ? 0 : pad) + (rgt ? 0.6 : 0);
      const bh = cell - (top ? 0 : pad) - (bot ? 0 : pad) + (bot ? 0.6 : 0);
      ctx.rect(bx, by, bw, bh);
    }
    ctx.clip();

    // Compute clean center for illustration
    let ic = 0;
    let ir = 0;
    for (const [c, r] of cells) {
      ic += c + 0.5;
      ir += r + 0.5;
    }
    ic /= cells.length;
    ir /= cells.length;
    const isRectInit = cells.length === rows * cols;
    let artCx = x + ic * cell;
    let artCy = y + ir * cell;
    if (!isRectInit) {
      let bestC = cells[0];
      let bestD = Infinity;
      for (const [c, r] of cells) {
        const d = (c + 0.5 - ic) ** 2 + (r + 0.5 - ir) ** 2;
        if (d < bestD) {
          bestD = d;
          bestC = [c, r];
        }
      }
      artCx = x + (bestC[0] + 0.5) * cell;
      artCy = y + (bestC[1] + 0.5) * cell;
    }

    const hasCustomArt = drawItemIllustration(
      ctx,
      item,
      x + pad,
      y + pad,
      w - pad * 2,
      h - pad * 2,
      artCx,
      artCy,
      cell,
      inTray,
      time
    );
    ctx.restore();

    // 2. Subtle top gloss along top-exposed cells + bottom depth lip along bottom-exposed cells
    for (const [c, r] of cells) {
      const top = has(c, r - 1);
      const bot = has(c, r + 1);
      const lft = has(c - 1, r);
      const rgt = has(c + 1, r);

      const bx = x + c * cell + (lft ? 0 : pad);
      const by = y + r * cell + (top ? 0 : pad);
      const bw = cell - (lft ? 0 : pad) - (rgt ? 0 : pad);
      const bh = cell - (top ? 0 : pad) - (bot ? 0 : pad);

      if (!top) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        customRoundRect(
          ctx,
          bx + (lft ? 0 : 3),
          by + 2.5,
          bw - (lft ? 0 : 3) - (rgt ? 0 : 3),
          Math.max(4, cell * 0.16),
          lft ? 0 : rad * 0.5,
          rgt ? 0 : rad * 0.5,
          2,
          2
        );
        ctx.fill();
      }
      if (!bot) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        customRoundRect(
          ctx,
          bx + (lft ? 0 : 2),
          by + bh - Math.max(4, cell * 0.13),
          bw - (lft ? 0 : 2) - (rgt ? 0 : 2),
          Math.max(4, cell * 0.13),
          0,
          0,
          rgt ? 0 : rad * 0.55,
          lft ? 0 : rad * 0.55
        );
        ctx.fill();
      }
    }

    // 3. Outer perimeter contour (clean border + Soft dashed fabric stitch!)
    const strokeColor = isCrammed
      ? '#ff3b30'
      : selected
      ? '#ffffff'
      : !item.required
      ? '#ffd166'
      : 'rgba(31, 27, 24, 0.22)';
    const strokeWidth = isCrammed || selected ? 2.8 : !item.required ? 2.2 : 1.5;

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    for (const [c, r] of cells) {
      const top = has(c, r - 1);
      const bot = has(c, r + 1);
      const lft = has(c - 1, r);
      const rgt = has(c + 1, r);

      const x0 = x + c * cell + (lft ? 0 : pad);
      const y0 = y + r * cell + (top ? 0 : pad);
      const x1 = x + (c + 1) * cell - (rgt ? 0 : pad);
      const y1 = y + (r + 1) * cell - (bot ? 0 : pad);

      ctx.beginPath();
      if (!top) {
        ctx.moveTo(x0 + (!lft ? rad * 0.55 : 0), y0);
        ctx.lineTo(x1 - (!rgt ? rad * 0.55 : 0), y0);
      }
      if (!bot) {
        ctx.moveTo(x0 + (!lft ? rad * 0.55 : 0), y1);
        ctx.lineTo(x1 - (!rgt ? rad * 0.55 : 0), y1);
      }
      if (!lft) {
        ctx.moveTo(x0, y0 + (!top ? rad * 0.55 : 0));
        ctx.lineTo(x0, y1 - (!bot ? rad * 0.55 : 0));
      }
      if (!rgt) {
        ctx.moveTo(x1, y0 + (!top ? rad * 0.55 : 0));
        ctx.lineTo(x1, y1 - (!bot ? rad * 0.55 : 0));
      }
      ctx.stroke();
    }

    // Soft cloth inner stitch line along outer edges
    if (item.soft && !inTray) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 1.4;
      const inset = pad + 4;
      for (const [c, r] of cells) {
        const top = has(c, r - 1);
        const bot = has(c, r + 1);
        const lft = has(c - 1, r);
        const rgt = has(c + 1, r);
        const x0 = x + c * cell + (lft ? 0 : inset);
        const y0 = y + r * cell + (top ? 0 : inset);
        const x1 = x + (c + 1) * cell - (rgt ? 0 : inset);
        const y1 = y + (r + 1) * cell - (bot ? 0 : inset);
        ctx.beginPath();
        if (!top) {
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y0);
        }
        if (!bot) {
          ctx.moveTo(x0, y1);
          ctx.lineTo(x1, y1);
        }
        if (!lft) {
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0, y1);
        }
        if (!rgt) {
          ctx.moveTo(x1, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // 4. Visual centroid for vivid Emoji medallion
    let avgC = 0;
    let avgR = 0;
    for (const [c, r] of cells) {
      avgC += c + 0.5;
      avgR += r + 0.5;
    }
    avgC /= cells.length;
    avgR /= cells.length;

    // For solid rectangular shapes, use exact center; for irregular shapes (L/T/Z/U),
    // snap cleanly to the center of the occupied cell closest to the centroid so the medallion never clips an inner notch.
    const isRect = cells.length === rows * cols;
    let ex = x + avgC * cell;
    let ey = y + avgR * cell;
    if (!isRect) {
      let bestCell = cells[0];
      let bestDist = Infinity;
      for (const [c, r] of cells) {
        const d = (c + 0.5 - avgC) ** 2 + (r + 0.5 - avgR) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestCell = [c, r];
        }
      }
      ex = x + (bestCell[0] + 0.5) * cell;
      ey = y + (bestCell[1] + 0.5) * cell;
    }

    // Only draw the emoji medallion when no bespoke vector illustration covers this item,
    // so illustrated items (cameras, coats, bottles, goggles, speakers, etc.) stay super clean!
    const medR = Math.max(8, Math.min(19, cell * (inTray ? 0.38 : 0.35)));
    if (!hasCustomArt) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.arc(ex, ey, medR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.fillStyle = '#1f1b18';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      const emojiSize = Math.max(12, Math.min(26, cell * (inTray ? 0.54 : 0.54)));
      ctx.font = `${emojiSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.emoji, ex, ey + 1);
      ctx.restore();
    }

    // 5. Crisp corner attribute badge on packed/dragged items
    if (!inTray) {
      // Pick top-rightmost occupied cell for the badge
      let badgeCell = cells[0];
      for (const [c, r] of cells) {
        if (r < badgeCell[1] || (r === badgeCell[1] && c > badgeCell[0])) {
          badgeCell = [c, r];
        }
      }
      const bx = x + (badgeCell[0] + 1) * cell - pad - 8;
      const by = y + badgeCell[1] * cell + pad + 8;

      if (!item.required) {
        this.drawMiniBadge(ctx, bx, by, '★', '#ffd166', '#1f1b18');
      } else if (item.liquid > 0) {
        this.drawMiniBadge(ctx, bx, by, '💧', '#2d7ff9', '#ffffff');
      } else if (item.fragile) {
        this.drawMiniBadge(ctx, bx, by, '⚡', '#1f1b18', '#ffd166');
      } else if (item.soft) {
        this.drawMiniBadge(ctx, bx, by, '☁', 'rgba(255,255,255,0.94)', '#1f1b18');
      }

      if (isCrammed) {
        ctx.fillStyle = '#e53935';
        roundRect(ctx, ex - 23, ey + medR - 4, 46, 15, 7.5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CRAM!', ex, ey + medR + 3.8);
      }
    }

    ctx.restore();
  }

  drawMiniBadge(ctx, x, y, text, bg, fg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = fg;
    ctx.font = '800 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawDragGhost(ctx, game, time) {
    const hover = game.getHoverPlacement();
    if (!hover) return;

    const { grid } = game.layout;
    const cells = getShapeCells(game.drag.shape);
    const pad = 3;

    let fill = 'rgba(23, 155, 135, 0.28)';
    let stroke = '#179b87';
    if (!hover.valid) {
      fill = 'rgba(229, 57, 53, 0.28)';
      stroke = '#e53935';
    } else if (hover.isCram) {
      const pulse = 0.28 + 0.14 * Math.sin(time * 10);
      fill = `rgba(245, 166, 35, ${pulse})`;
      stroke = '#f5a623';
    }

    ctx.save();
    for (const [c, r] of cells) {
      const gc = hover.col + c;
      const gr = hover.row + r;
      if (gc < 0 || gc >= game.trip.cols || gr < 0 || gr >= game.trip.rows) continue;
      const x = grid.x + gc * grid.cell;
      const y = grid.y + gr * grid.cell;
      ctx.fillStyle = fill;
      roundRect(ctx, x + pad, y + pad, grid.cell - pad * 2, grid.cell - pad * 2, 8);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    if (hover.isCram && hover.valid) {
      const gx = grid.x + (hover.col + game.drag.shape[0].length / 2) * grid.cell;
      const gy = grid.y + hover.row * grid.cell - 12;
      ctx.fillStyle = '#f5a623';
      roundRect(ctx, gx - 54, gy - 10, 108, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#1f1b18';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CRAM! +${hover.cramStrain}%`, gx, gy);
    } else if (!hover.valid && hover.reason) {
      const gx = grid.x + (hover.col + game.drag.shape[0].length / 2) * grid.cell;
      const gy = grid.y + hover.row * grid.cell - 12;
      ctx.fillStyle = '#e53935';
      roundRect(ctx, gx - 60, gy - 10, 120, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hover.reason, gx, gy);
    }

    ctx.restore();
  }

  drawTray(ctx, game, time) {
    const { tray } = game.layout;
    const cards = game.getTrayCardRects();

    ctx.save();
    // Tray container with warm luxury parchment-and-gold card depth floating over scenery
    ctx.shadowColor = 'rgba(24, 20, 17, 0.24)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(255, 252, 245, 0.95)';
    roundRect(ctx, tray.x, tray.y, tray.w, tray.h, 22);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#d8b26e';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(216, 178, 110, 0.32)';
    ctx.lineWidth = 1;
    roundRect(ctx, tray.x + 4, tray.y + 4, tray.w - 8, tray.h - 8, 18);
    ctx.stroke();

    // Header legend strip
    ctx.fillStyle = '#7b6f64';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const leftHint =
      game.trayMaxScroll > 0 ? 'SWIPE ◄ ►  •  DRAG UP TO PACK' : 'DRAG UP TO PACK  •  TAP TO ROTATE';
    ctx.fillText(leftHint, tray.x + 14, tray.y + 8);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b7d70';
    ctx.fillText('● Essential  ★ VIP  ☁ Soft', tray.x + tray.w - 14, tray.y + 8);

    if (cards.length === 0) {
      // Celebratory "All Gear Packed" summary inside tray!
      const m = game.metrics;
      const cx = tray.x + tray.w / 2;
      const cy = tray.y + tray.h / 2 + 6;

      ctx.fillStyle = '#f2fbf8';
      roundRect(ctx, tray.x + 14, tray.y + 28, tray.w - 28, tray.h - 42, 16);
      ctx.fill();
      ctx.strokeStyle = '#b9e8dc';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#15937c';
      ctx.font = '700 17px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨ ALL ITEMS PACKED! ✨', cx, cy - 22);

      // Projected stars
      ctx.fillStyle = '#f5a623';
      ctx.font = '700 22px sans-serif';
      ctx.fillText('★ ★ ★', cx, cy + 4);

      const effMaxW = m.maxWeight || game.trip.maxWeight;
      const note =
        m.strain > 95
          ? `💥 ${m.strain}% Strain — Guaranteed Burst! Unpack 1 item.`
          : m.weight > effMaxW
          ? `⚠️ Overweight (+${(m.weight - effMaxW).toFixed(1)}kg) — Ready to fight a zipper snag!`
          : m.cramCount > 0
          ? `⚠️ Crammed bag (${m.strain}% strain) — Tap fast if it snags!`
          : `🎯 ${m.efficiency}% space filled • Smooth zip guaranteed!`;

      ctx.fillStyle = m.strain > 25 ? '#b35309' : '#4a5568';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(note, cx, cy + 32, tray.w - 40);

      ctx.restore();
      return;
    }

    // Clip horizontally scrollable shelf cleanly inside tray frame
    ctx.save();
    roundRect(ctx, tray.x + 8, tray.y + 22, tray.w - 16, tray.h - 30, 14);
    ctx.clip();

    for (const card of cards) {
      const { item, shape, x, y, w, h } = card;
      if (x + w < tray.x || x > tray.x + tray.w) continue; // cull off-screen cards

      const isDraggingThis = game.drag && game.drag.item.id === item.id;
      const isSelected = game.selectedItemId === item.id;

      ctx.save();
      if (isDraggingThis) ctx.globalAlpha = 0.22;

      // Boutique parchment card surface
      ctx.fillStyle = !item.required ? '#fff9eb' : '#faf4ea';
      roundRect(ctx, x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = isSelected
        ? '#e85d3f'
        : !item.required
        ? '#f2b841'
        : '#e2d5c2';
      ctx.lineWidth = isSelected ? 2.4 : 1.6;
      ctx.stroke();

      // Top status badge (cleanly positioned inside top bar)
      if (!item.required) {
        ctx.fillStyle = '#ffd166';
        roundRect(ctx, x + w - 38, y + 6, 32, 15, 7.5);
        ctx.fill();
        ctx.fillStyle = '#1f1b18';
        ctx.font = '800 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VIP★', x + w - 22, y + 13.8);
      } else {
        ctx.fillStyle = '#e85d3f';
        ctx.beginPath();
        ctx.arc(x + w - 11, y + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spacious item preview stage with guaranteed clearance above text footer
      const rows = shape.length;
      const cols = shape[0].length;
      const stageTop = y + 22;
      const stageH = Math.max(24, h - 62);
      const stageW = w - 20;
      const miniCell = Math.max(12, Math.min(28, Math.floor(Math.min(stageW / cols, stageH / rows))));
      const pw = cols * miniCell;
      const ph = rows * miniCell;
      const px = x + (w - pw) / 2;
      const py = stageTop + (stageH - ph) / 2;

      this.drawPolyominoItem(ctx, item, shape, px, py, miniCell, {
        inTray: true,
        time,
      });

      // Clean divider line above footer
      ctx.strokeStyle = 'rgba(180, 162, 138, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + h - 36);
      ctx.lineTo(x + w - 10, y + h - 36);
      ctx.stroke();

      // Item name (guaranteed inside card width!)
      ctx.fillStyle = '#1f1b18';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(item.name, x + w / 2, y + h - 19, w - 14);

      // Compact weight / liquid / soft meta caption (guaranteed inside card width!)
      const meta =
        item.liquid > 0
          ? `${item.weight.toFixed(1)}kg • 💧${item.liquid}ml`
          : item.soft
          ? `${item.weight.toFixed(1)}kg • ☁Soft`
          : item.fragile
          ? `${item.weight.toFixed(1)}kg • ⚡Fragile`
          : `${item.weight.toFixed(1)}kg`;
      ctx.fillStyle = item.liquid > 0 ? '#2d7ff9' : '#7b6f64';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillText(meta, x + w / 2, y + h - 6, w - 14);

      ctx.restore();
    }

    ctx.restore(); // end clip

    // Sleek horizontal scroll indicator track at bottom of tray when scrollable
    if (game.trayMaxScroll > 0) {
      const barW = Math.min(140, tray.w * 0.42);
      const barX = tray.x + (tray.w - barW) / 2;
      const barY = tray.y + tray.h - 8;
      ctx.fillStyle = 'rgba(160, 142, 118, 0.24)';
      roundRect(ctx, barX, barY, barW, 4, 2);
      ctx.fill();

      const thumbW = Math.max(28, barW * (tray.w / (tray.w + game.trayMaxScroll)));
      const frac = game.trayScroll / game.trayMaxScroll;
      const thumbX = barX + (barW - thumbW) * frac;
      ctx.fillStyle = '#d8a648';
      roundRect(ctx, thumbX, barY, thumbW, 4, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawDraggedItem(ctx, game, time) {
    const drag = game.drag;
    const { grid } = game.layout;
    const cell = grid.cell;
    const w = drag.shape[0].length * cell;
    const h = drag.shape.length * cell;
    const x = drag.x - w / 2;
    const y = drag.y - h / 2 - 14;

    this.drawPolyominoItem(ctx, drag.item, drag.shape, x, y, cell, {
      scale: 1.05,
      selected: true,
      time,
    });
  }

  drawClosedLidAndZipper(ctx, game, time) {
    const { box } = game.layout;
    const trip = game.trip;
    const lidProg = game.lidProgress;
    const strain = game.metrics.strain;
    const sitSquish = game.sitSquish || 0;

    ctx.save();
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    const bulgeWobble =
      game.state === 'snagged'
        ? Math.sin(time * 42) * 0.035
        : Math.sin(time * 9) * Math.min(0.02, strain * 0.0002);

    ctx.translate(cx, cy);
    ctx.scale(
      1 + bulgeWobble + sitSquish * 0.06,
      (0.15 + 0.85 * lidProg) * (1 - bulgeWobble - sitSquish * 0.06)
    );
    ctx.translate(-cx, -cy);

    // Closed hard-shell lid
    const lidGrad = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    lidGrad.addColorStop(0, shadeHex(trip.shellColor, 12));
    lidGrad.addColorStop(0.55, trip.shellColor);
    lidGrad.addColorStop(1, trip.shellDark);
    ctx.fillStyle = lidGrad;
    ctx.globalAlpha = 0.96 * lidProg;
    roundRect(ctx, box.x + 8, box.y + 8, box.w - 16, box.h - 16, 20);
    ctx.fill();

    // Embossed Rimowa-style horizontal ribs
    ctx.globalAlpha = 0.22 * lidProg;
    const ribCount = 6;
    const ribSpacing = (box.h - 80) / ribCount;
    for (let i = 0; i < ribCount; i++) {
      const ry = box.y + 38 + i * ribSpacing;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, box.x + 28, ry, box.w - 56, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#000000';
      roundRect(ctx, box.x + 28, ry + 5, box.w - 56, 2, 1);
      ctx.fill();
    }

    // Luggage destination tag in center
    ctx.globalAlpha = 0.98 * lidProg;
    ctx.save();
    ctx.translate(cx, cy - 12);
    ctx.rotate(-0.05);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fffdf9';
    roundRect(ctx, -68, -36, 136, 74, 13);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1f1b18';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = trip.badgeColor;
    roundRect(ctx, -58, -27, 116, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`FLIGHT ${trip.code}`, 0, -16);

    ctx.fillStyle = '#1f1b18';
    ctx.font = '700 15px "Fredoka", sans-serif';
    ctx.fillText(`${trip.emoji} ${trip.name}`, 0, 15);
    ctx.restore();

    // Snag compression meter
    if (game.state === 'snagged') {
      const barW = 168;
      const bx = cx - barW / 2;
      const by = cy + 52;
      ctx.fillStyle = 'rgba(31, 27, 24, 0.94)';
      roundRect(ctx, bx - 14, by - 24, barW + 28, 54, 15);
      ctx.fill();
      ctx.strokeStyle = '#ff5e4d';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffd166';
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ SNAGGED! SIT ON BAG!', cx, by - 8);

      ctx.fillStyle = '#4a413b';
      roundRect(ctx, bx, by + 5, barW, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#24bd9f';
      roundRect(ctx, bx, by + 5, barW * Math.min(1, game.snagHits / game.snagTarget), 14, 7);
      ctx.fill();

      const timeFrac = Math.max(0, game.snagTimer / game.snagDuration);
      ctx.fillStyle = '#ff5e4d';
      roundRect(ctx, bx, by + 22, barW * timeFrac, 4.5, 2.2);
      ctx.fill();
    }

    ctx.restore();

    // Interactive Zipper Track
    if (lidProg > 0.85) {
      const track = game.getZipperTrackPoints();
      const prog = game.zipProgress;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(track[0].x, track[0].y);
      for (let i = 1; i < track.length; i++) ctx.lineTo(track[i].x, track[i].y);
      ctx.strokeStyle = '#1f1b18';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);

      // Zipped golden teeth behind pull
      const zippedPts = game.sampleTrackUpTo(prog);
      if (zippedPts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(zippedPts[0].x, zippedPts[0].y);
        for (let i = 1; i < zippedPts.length; i++) ctx.lineTo(zippedPts[i].x, zippedPts[i].y);
        ctx.strokeStyle = game.state === 'locked' ? '#24bd9f' : '#f5a623';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Animated directional guide dots ahead of zipper pull
      if (game.state === 'zipping' && prog < 0.94) {
        for (let k = 1; k <= 3; k++) {
          const pAhead = Math.min(0.98, prog + k * 0.055 + ((time * 0.14) % 0.055));
          const pt = game.getPointOnZipperTrack(pAhead);
          ctx.fillStyle = `rgba(255, 209, 102, ${0.85 - k * 0.22})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5 - k * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // TSA Lock at end of track
      const endPt = track[track.length - 1];
      ctx.fillStyle = game.state === 'locked' ? '#24bd9f' : '#332d28';
      ctx.beginPath();
      ctx.arc(endPt.x, endPt.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(game.state === 'locked' ? '✓' : '🔒', endPt.x, endPt.y + 1);

      // Golden Zipper Pull Tab
      const pullPt = game.getPointOnZipperTrack(prog);
      const pulse = game.state === 'zipping' ? 1 + 0.11 * Math.sin(time * 8) : 1;
      ctx.save();
      ctx.translate(pullPt.x, pullPt.y);
      ctx.scale(pulse, pulse);

      if (game.state === 'zipping') {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#1f1b18';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#1f1b18';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', 0, 1);
      ctx.restore();

      // High-contrast Boarding Stamp slam on lock!
      if (game.state === 'locked' || (game.state === 'result' && !game.didBurst)) {
        const sProg = Math.min(1, game.lockTimer * 4);
        const sScale = 2.0 - 1.0 * Math.min(1, sProg * 1.4);
        ctx.save();
        ctx.translate(cx, cy + 68);
        ctx.rotate(-0.08);
        ctx.scale(sScale, sScale);
        ctx.globalAlpha = Math.min(1, sProg * 2);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(255, 253, 249, 0.96)';
        roundRect(ctx, -90, -22, 180, 44, 10);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#16917a';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.fillStyle = '#16917a';
        ctx.font = '800 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(trip.stampLabel, 0, 1);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  drawBurstItems(ctx, game) {
    for (const b of game.burstBodies) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      const cell = b.cell;
      const w = b.shape[0].length * cell;
      const h = b.shape.length * cell;
      this.drawPolyominoItem(ctx, b.item, b.shape, -w / 2, -h / 2, cell, {
        isCrammed: false,
      });
      ctx.restore();
    }
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawCallouts(ctx, game) {
    for (const c of game.callouts) {
      const alpha = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(31, 27, 24, 0.85)';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }

  drawTutorialFinger(ctx, game, time) {
    const step = game.tutorialStep;
    const { grid, box } = game.layout;

    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const drawHand = (hx, hy, pressScale = 1, ripple = 0, rippleColor = '#ffd166') => {
      ctx.save();
      // Expanding touch ripple ring
      if (ripple > 0 && ripple < 1) {
        ctx.strokeStyle = rippleColor;
        ctx.globalAlpha = (1 - ripple) * 0.85;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hx, hy, 10 + ripple * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Soft fingertip contact dot
      ctx.fillStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.beginPath();
      ctx.arc(hx, hy, 8 * pressScale, 0, Math.PI * 2);
      ctx.fill();

      // Pointing hand emoji with clean drop shadow
      ctx.translate(hx + 6, hy + 18);
      ctx.scale(pressScale, pressScale);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#1f1b18';
      ctx.font = '36px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👆', 0, 0);
      ctx.restore();
    };

    const drawHintPill = (text, py) => {
      ctx.save();
      ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = Math.min(this.w - 32, tw + 28);
      const ph = 32;
      const px = (this.w - pw) / 2;

      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = 'rgba(28, 24, 20, 0.94)';
      roundRect(ctx, px, py, pw, ph, 16);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.8;
      roundRect(ctx, px, py, pw, ph, 16);
      ctx.stroke();

      ctx.fillStyle = '#fffdf9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, this.w / 2, py + ph / 2 + 0.5, pw - 16);
      ctx.restore();
    };

    if (step === 'drag' && game.state === 'packing') {
      const cards = game.getTrayCardRects();
      if (cards.length === 0) return;
      const c0 = cards[0];
      const sx = c0.x + c0.w / 2;
      const sy = c0.y + c0.h * 0.45;
      const ex = grid.x + grid.w * 0.32;
      const ey = grid.y + grid.h * 0.35;

      // Dashed golden guide curve from tray card up into suitcase
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * 28;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - 26, (sy + ey) / 2, ex, ey);
      ctx.stroke();
      ctx.restore();

      const cyc = (time * 0.52) % 1;
      let hx = sx;
      let hy = sy;
      let press = 1;
      let ripple = 0;
      let rippleCol = '#ffd166';

      if (cyc < 0.18) {
        const p = cyc / 0.18;
        press = 1 - 0.12 * p;
        ripple = p;
      } else if (cyc < 0.78) {
        const u = easeInOut((cyc - 0.18) / 0.6);
        const mx = sx - 26;
        const my = (sy + ey) / 2;
        hx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex;
        hy = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey;
        press = 0.88;
      } else {
        const p = (cyc - 0.78) / 0.22;
        hx = ex;
        hy = ey;
        press = 0.88 + 0.12 * p;
        ripple = p;
        rippleCol = '#27d3a2';
      }

      drawHand(hx, hy, press, ripple, rippleCol);
      drawHintPill('👆 Drag an item up into your suitcase', box.y - 40);
    } else if (step === 'rotate' && game.state === 'packing') {
      const cards = game.getTrayCardRects();
      if (cards.length === 0) return;
      const c0 = cards[0];
      const tx = c0.x + c0.w / 2;
      const ty = c0.y + c0.h * 0.45;
      const cyc = (time * 0.95) % 1;
      const tapDip = cyc < 0.35 ? Math.sin((cyc / 0.35) * Math.PI) : 0;
      const ripple = cyc > 0.15 ? Math.min(1, (cyc - 0.15) / 0.65) : 0;

      drawHand(tx, ty - tapDip * 8, 1 - tapDip * 0.14, ripple, '#ffd166');
      drawHintPill('👆 Tap any item to rotate 90°', box.y - 40);
    } else if (step === 'zip' && game.state === 'zipping') {
      const startP = game.zipProgress;
      const endP = Math.min(0.95, startP + 0.38);
      const cyc = (time * 0.58) % 1;
      const u = easeInOut(Math.min(1, cyc / 0.82));
      const curP = startP + (endP - startP) * u;
      const pt = game.getPointOnZipperTrack(curP);
      const ripple = cyc < 0.2 ? cyc / 0.2 : 0;

      drawHand(pt.x, pt.y, cyc < 0.82 ? 0.9 : 1, ripple, '#ffd166');
      drawHintPill('👆 Slide the gold zipper pull to the lock!', box.y - 40);
    }
  }
}
