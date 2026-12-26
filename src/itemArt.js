// Bespoke Canvas 2D vector illustrator for travel items in Pack the Carry-On.
// Draws tactile, charming, illustrated physical objects (folded coats, stitched sweaters,
// rolled towels, sunscreen bottles with caps, DSLR lenses, ski goggles, space helmets,
// snowglobes, boots, tents, speakers, etc.) directly inside each item's polyomino silhouette!

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Draws rich physical texture & vector object details onto an item's bounding box.
 * Called right after the unified polyomino silhouette is filled & clipped!
 */
export function drawItemIllustration(ctx, item, x, y, w, h, cx, cy, cell, inTray, time) {
  const id = item.id;
  const s = Math.min(w, h);

  ctx.save();

  // --- 1. TEXTILES / CLOTHES (ribbed quilting, collars, zippers, stripes, folds) ---
  if (id === 'towel') {
    // Striped rolled beach towel with spiral end
    const stripes = ['#ffffff', item.accent, '#ffd166', '#ffffff'];
    const bandH = h / 6;
    ctx.globalAlpha = 0.45;
    stripes.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y + bandH * (i + 1), w, bandH * 0.55);
    });
    ctx.globalAlpha = 1;
    // Rolled fabric highlight
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, 'rgba(0,0,0,0.16)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // Decorative tassel fringe on bottom
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    for (let fx = x + 8; fx < x + w - 6; fx += 7) {
      ctx.beginPath();
      ctx.moveTo(fx, y + h - 8);
      ctx.lineTo(fx, y + h - 2);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  if (id === 'puffer' || id === 'parka' || id === 'trench') {
    // Quilted puffer baffles + center metal zipper + collar!
    const rows = Math.max(3, Math.round(h / (cell * 0.55)));
    const bh = h / rows;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < rows; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 4, y + i * bh);
      ctx.lineTo(x + w - 4, y + i * bh);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + i * bh + 1.5);
      ctx.lineTo(x + w - 4, y + i * bh + 1.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    }
    // Center zipper seam
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 10);
    ctx.lineTo(x + w / 2, y + h - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    // Collar V-neck at top
    ctx.fillStyle = 'rgba(31,27,24,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - cell * 0.34, y + 3);
    ctx.lineTo(x + w / 2 + cell * 0.34, y + 3);
    ctx.lineTo(x + w / 2, y + cell * 0.36);
    ctx.closePath();
    ctx.fill();
    // Zipper pull tab
    ctx.fillStyle = '#ffd166';
    rr(ctx, x + w / 2 - 3.5, y + cell * 0.34, 7, 10, 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (id === 'thermals' || id === 'hoodie' || id === 'kimono' || id === 'mars_suit' || id === 'evasuit') {
    // Cozy folded knit sweater / hoodie / suit with collar & knit chevrons
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 2;
    for (let ky = y + 12; ky < y + h - 8; ky += 12) {
      ctx.beginPath();
      for (let kx = x + 6; kx < x + w - 6; kx += 12) {
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + 6, ky + 4);
        ctx.lineTo(kx + 12, ky);
      }
      ctx.stroke();
    }
    // Folded crew collar & center seam
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(cx, y + 5, Math.min(18, w * 0.22), 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pocket or chest emblem
    if (id === 'mars_suit' || id === 'evasuit') {
      ctx.fillStyle = '#2d7ff9';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(13, s * 0.22), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      rr(ctx, cx - s * 0.24, cy - s * 0.14, s * 0.48, s * 0.3, 6);
      ctx.fill();
    }
    ctx.restore();
    return true;
  }

  if (id === 'gloves' || id === 'swimwear' || id === 'beret' || id === 'sleepingbag' || id === 'hab_tarp') {
    // Quilted soft fabric ribs + woven label tag
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 1.6;
    for (let i = 10; i < Math.max(w, h); i += 11) {
      ctx.beginPath();
      if (w >= h) {
        ctx.moveTo(x + i, y + 4);
        ctx.lineTo(x + i, y + h - 4);
      } else {
        ctx.moveTo(x + 4, y + i);
        ctx.lineTo(x + w - 4, y + i);
      }
      ctx.stroke();
    }
    // Cute woven brand tag
    ctx.fillStyle = '#fffdf9';
    rr(ctx, cx - 10, cy - 6, 20, 12, 3);
    ctx.fill();
    ctx.fillStyle = item.accent;
    ctx.fillRect(cx - 6, cy - 2, 12, 4);
    ctx.restore();
    return true;
  }

  // --- 2. LIQUIDS & BOTTLES (cap, label band, animated sloshing meniscus!) ---
  if (item.liquid > 0) {
    const vertical = h >= w;
    // Translucent glass/bottle body highlight
    const slosh = Math.sin(time * 3.5 + x) * 2.5;
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    if (vertical) {
      // Bottle cap at top
      ctx.fillStyle = '#fffdf9';
      rr(ctx, x + w * 0.26, y + 3, w * 0.48, Math.max(8, h * 0.16), 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Label wrap in middle
      ctx.fillStyle = 'rgba(255,253,249,0.88)';
      rr(ctx, x + 5, y + h * 0.32, w - 10, h * 0.4, 5);
      ctx.fill();

      // Liquid wave stripe inside label
      ctx.fillStyle = item.accent;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + h * 0.56 + slosh);
      ctx.quadraticCurveTo(x + w / 2, y + h * 0.5 - slosh, x + w - 5, y + h * 0.56 + slosh);
      ctx.lineTo(x + w - 5, y + h * 0.72);
      ctx.lineTo(x + 5, y + h * 0.72);
      ctx.closePath();
      ctx.fill();

      // Gloss reflection stripe
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      rr(ctx, x + 7, y + h * 0.22, 4, h * 0.65, 2);
      ctx.fill();
    } else {
      // Horizontal bottle / pouch
      ctx.fillStyle = '#fffdf9';
      rr(ctx, x + w - Math.max(10, w * 0.18), y + h * 0.25, Math.max(8, w * 0.15), h * 0.5, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,253,249,0.85)';
      rr(ctx, x + w * 0.14, y + 6, w * 0.56, h - 12, 5);
      ctx.fill();
      ctx.fillStyle = item.accent;
      ctx.fillRect(x + w * 0.18, y + h * 0.54, w * 0.48, h * 0.22);
    }
    ctx.restore();
    return true;
  }

  // --- 3. CAMERAS (DSLR / Polaroid / Action Cam with multi-ring glass lens!) ---
  if (id === 'dslr' || id === 'polaroid') {
    const lensR = Math.min(w, h) * 0.28;
    // Camera top flash & shutter button
    ctx.fillStyle = '#ffd166';
    rr(ctx, x + 8, y + 6, Math.max(10, w * 0.18), 6, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    rr(ctx, x + w - 20, y + 6, 12, 7, 2);
    ctx.fill();

    // Multi-ring camera lens
    ctx.fillStyle = '#1b1e23';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, lensR + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8d6e5';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const glass = ctx.createRadialGradient(cx - 3, cy - 2, 2, cx, cy + 2, lensR);
    glass.addColorStop(0, '#54a0ff');
    glass.addColorStop(0.5, '#192a56');
    glass.addColorStop(1, '#0c1220');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, lensR - 1, 0, Math.PI * 2);
    ctx.fill();

    // Specular lens glint
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(cx - lensR * 0.35, cy - lensR * 0.25, Math.max(2.5, lensR * 0.22), 0, Math.PI * 2);
    ctx.fill();

    if (id === 'polaroid') {
      // Rainbow stripe
      const rb = ['#ff5252', '#ffb142', '#33d9b2', '#34ace0'];
      rb.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(x + w * 0.5 - 12 + idx * 6, y + h - 10, 6, 7);
      });
    }
    ctx.restore();
    return true;
  }

  // --- 4. GOGGLES / SUNGLASSES (dual reflective lenses + bridge!) ---
  if (id === 'goggles' || id === 'shades' || id === 'sunglasses') {
    const horiz = w >= h;
    const lensW = horiz ? w * 0.36 : w * 0.68;
    const lensH = horiz ? h * 0.58 : h * 0.34;

    const drawLens = (lx, ly) => {
      const lg = ctx.createLinearGradient(lx, ly, lx + lensW, ly + lensH);
      lg.addColorStop(0, '#1e272e');
      lg.addColorStop(0.45, id === 'goggles' ? '#ff9f43' : '#485460');
      lg.addColorStop(1, id === 'goggles' ? '#ee5253' : '#1e272e');
      ctx.fillStyle = lg;
      rr(ctx, lx, ly, lensW, lensH, 7);
      ctx.fill();
      ctx.strokeStyle = '#fffdf9';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Diagonal sheen
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx + 4, ly + lensH - 4);
      ctx.lineTo(lx + lensW * 0.55, ly + 4);
      ctx.stroke();
    };

    if (horiz) {
      drawLens(x + w * 0.09, y + (h - lensH) / 2);
      drawLens(x + w * 0.55, y + (h - lensH) / 2);
      // Bridge
      ctx.strokeStyle = '#fffdf9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.45, y + h / 2);
      ctx.lineTo(x + w * 0.55, y + h / 2);
      ctx.stroke();
    } else {
      drawLens(x + (w - lensW) / 2, y + h * 0.1);
      drawLens(x + (w - lensW) / 2, y + h * 0.56);
    }
    ctx.restore();
    return true;
  }

  // --- 5. SPACE HELMET (gold reflective astronaut visor!) ---
  if (id === 'helmet') {
    const r = Math.min(w, h) * 0.38;
    ctx.fillStyle = '#f5f6fa';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f8fa6';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Gold visor
    const vg = ctx.createLinearGradient(cx - r, cy - r * 0.4, cx + r, cy + r * 0.5);
    vg.addColorStop(0, '#ffeaa7');
    vg.addColorStop(0.45, '#f39c12');
    vg.addColorStop(1, '#b33939');
    ctx.fillStyle = vg;
    rr(ctx, cx - r * 0.72, cy - r * 0.42, r * 1.44, r * 0.86, r * 0.4);
    ctx.fill();

    // Visor shine
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    rr(ctx, cx - r * 0.5, cy - r * 0.28, r * 0.42, r * 0.16, 4);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // --- 6. SNOWGLOBE (glass dome + alpine peak + snow base!) ---
  if (id === 'snowglobe') {
    const r = Math.min(w, h) * 0.34;
    // Wooden pedestal
    ctx.fillStyle = '#6f4e37';
    rr(ctx, cx - r * 0.75, cy + r * 0.45, r * 1.5, r * 0.5, 5);
    ctx.fill();
    // Glass sphere
    const sg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy - 2, r);
    sg.addColorStop(0, '#dff9fb');
    sg.addColorStop(0.7, '#7ed6df');
    sg.addColorStop(1, '#30336b');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Tiny alpine peak inside
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy + r * 0.35);
    ctx.lineTo(cx, cy - r * 0.42);
    ctx.lineTo(cx + r * 0.55, cy + r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return true;
  }

  // --- 7. SPEAKER (dual woofer cones!) ---
  if (id === 'speaker') {
    const r = Math.min(w, h) * 0.22;
    [
      [cx - r * 0.85, cy],
      [cx + r * 0.85, cy],
    ].forEach(([sx, sy]) => {
      ctx.fillStyle = '#1e272e';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5e57';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#485460';
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    return true;
  }

  // --- 8. BOOTS / SNEAKERS / FLIP-FLOPS (laces & sole tread!) ---
  if (id === 'skiboots' || id === 'sneakers' || id === 'heels' || id === 'flipflops') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.2;
    // Buckles / laces across
    const count = 3;
    for (let i = 0; i < count; i++) {
      const ly = y + h * (0.25 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(x + 8, ly);
      ctx.lineTo(x + Math.min(w - 8, cell * 0.85), ly);
      ctx.stroke();
    }
    // Rubber sole stripe along bottom
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 3, y + h - 8, w - 6, 5);
    ctx.restore();
    return true;
  }

  // --- 9. POWER BANK / CONSOLE / TABLET / FUSION CELL (tech bezel & glowing LEDs!) ---
  if (id === 'powerbank' || id === 'tablet' || id === 'handheld' || id === 'rover_bat' || id === 'compass') {
    // Dark tech screen bezel
    ctx.fillStyle = 'rgba(18, 22, 29, 0.72)';
    rr(ctx, x + 7, y + 7, w - 14, h - 14, 7);
    ctx.fill();
    // Glowing status bars
    ctx.fillStyle = '#27d3a2';
    const bars = 4;
    for (let i = 0; i < bars; i++) {
      rr(ctx, x + 12 + i * 9, y + h - 15, 6, 4, 2);
      ctx.fill();
    }
    ctx.restore();
    return true;
  }

  // --- 10. OXYGEN CANISTER / TENT / RATIONS / DEFAULT TACTILE FINISH ---
  // Subtle ribbed metallic / canvas sheen for remaining items
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + h * 0.35);
  ctx.lineTo(x + w - 6, y + h * 0.35);
  ctx.moveTo(x + 6, y + h * 0.65);
  ctx.lineTo(x + w - 6, y + h * 0.65);
  ctx.stroke();

  ctx.restore();
  return false;
}
