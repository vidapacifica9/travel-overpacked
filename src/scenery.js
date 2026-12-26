// Lush, animated Canvas 2D destination backdrops for all 8 trips in Pack the Carry-On.
// Brings every destination to life behind the suitcase with rich sky gradients,
// landmarks, swaying foliage, aurora ribbons, Earth curvature, and ambient particles.

export function drawDestinationScenery(ctx, tripId, w, h, time) {
  ctx.save();

  switch (tripId) {
    case 'bali':
      drawBali(ctx, w, h, time);
      break;
    case 'ski':
      drawZermatt(ctx, w, h, time);
      break;
    case 'festival':
      drawFestival(ctx, w, h, time);
      break;
    case 'astronaut':
      drawOrbit(ctx, w, h, time);
      break;
    case 'tokyo':
      drawTokyo(ctx, w, h, time);
      break;
    case 'paris':
      drawParis(ctx, w, h, time);
      break;
    case 'arctic':
      drawArctic(ctx, w, h, time);
      break;
    case 'mars':
      drawMars(ctx, w, h, time);
      break;
    case 'sahara':
      drawSahara(ctx, w, h, time);
      break;
    case 'venice':
      drawVenice(ctx, w, h, time);
      break;
    case 'everest':
      drawEverest(ctx, w, h, time);
      break;
    case 'atlantis':
      drawAtlantis(ctx, w, h, time);
      break;
    default: {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f9f4ec');
      g.addColorStop(1, '#e8dccb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.restore();
}

function drawBali(ctx, w, h, time) {
  // Tropical sky -> turquoise sea -> warm sandy shore
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#4bcffa');
  sky.addColorStop(0.36, '#80e5ff');
  sky.addColorStop(0.56, '#18dcff');
  sky.addColorStop(0.76, '#00b894');
  sky.addColorStop(1, '#f7d794');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm sun glow
  const sun = ctx.createRadialGradient(w * 0.82, h * 0.16, 8, w * 0.82, h * 0.16, 130);
  sun.addColorStop(0, 'rgba(255, 249, 200, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 224, 130, 0.45)');
  sun.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h * 0.5);

  // Soft fluffy clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  drawCloud(ctx, ((time * 8) % (w + 140)) - 70, h * 0.14, 1.0);
  drawCloud(ctx, ((time * 5 + 220) % (w + 160)) - 80, h * 0.22, 0.78);

  // Distant tropical volcanic island silhouette
  ctx.fillStyle = 'rgba(15, 118, 110, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.54);
  ctx.quadraticCurveTo(w * 0.22, h * 0.42, w * 0.45, h * 0.54);
  ctx.quadraticCurveTo(w * 0.75, h * 0.46, w, h * 0.54);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(0, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Shimmering ocean wave bands
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const wy = h * 0.57 + i * 24;
    const shift = Math.sin(time * 1.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(20 + shift, wy);
    ctx.quadraticCurveTo(w * 0.5 + shift, wy - 6, w - 20 + shift, wy);
    ctx.stroke();
  }

  // Swaying palm fronds framing top-left and top-right corners
  drawPalmFrond(ctx, -10, h * 0.12, 1, Math.sin(time * 1.3) * 0.05);
  drawPalmFrond(ctx, w + 10, h * 0.16, -1, Math.cos(time * 1.1) * 0.05);
}

function drawZermatt(ctx, w, h, time) {
  // Crisp alpine sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2e6bc6');
  sky.addColorStop(0.42, '#74b9ff');
  sky.addColorStop(0.75, '#dff2ff');
  sky.addColorStop(1, '#eef5fc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Back snow-capped Alpine peaks (Matterhorn inspired!)
  ctx.fillStyle = 'rgba(46, 93, 169, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.65);
  ctx.lineTo(w * 0.18, h * 0.28);
  ctx.lineTo(w * 0.4, h * 0.54);
  ctx.lineTo(w * 0.68, h * 0.22);
  ctx.lineTo(w * 0.92, h * 0.52);
  ctx.lineTo(w, h * 0.44);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Sunlit snow caps on peaks
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.moveTo(w * 0.68, h * 0.22);
  ctx.lineTo(w * 0.75, h * 0.32);
  ctx.lineTo(w * 0.67, h * 0.31);
  ctx.lineTo(w * 0.61, h * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.28);
  ctx.lineTo(w * 0.24, h * 0.37);
  ctx.lineTo(w * 0.16, h * 0.36);
  ctx.lineTo(w * 0.11, h * 0.39);
  ctx.closePath();
  ctx.fill();

  // Gently falling snowflakes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 53 + Math.sin(time + i) * 18) % w + w) % w;
    const sy = ((i * 37 + time * (22 + (i % 4) * 9)) % h + h) % h;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFestival(ctx, w, h, time) {
  // Electric desert sunset
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#4a1c6b');
  sky.addColorStop(0.32, '#c44569');
  sky.addColorStop(0.62, '#f78fb3');
  sky.addColorStop(0.84, '#f5a623');
  sky.addColorStop(1, '#f3d19c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Giant sunset sun
  const sun = ctx.createRadialGradient(w * 0.5, h * 0.38, 12, w * 0.5, h * 0.38, 150);
  sun.addColorStop(0, 'rgba(255, 240, 170, 0.85)');
  sun.addColorStop(0.5, 'rgba(255, 159, 67, 0.35)');
  sun.addColorStop(1, 'rgba(255, 159, 67, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h * 0.75);

  // Desert mesa silhouettes
  ctx.fillStyle = 'rgba(65, 24, 62, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.64);
  ctx.lineTo(w * 0.14, h * 0.52);
  ctx.lineTo(w * 0.3, h * 0.52);
  ctx.lineTo(w * 0.38, h * 0.62);
  ctx.lineTo(w * 0.7, h * 0.62);
  ctx.lineTo(w * 0.78, h * 0.5);
  ctx.lineTo(w * 0.94, h * 0.5);
  ctx.lineTo(w, h * 0.6);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Warm floating festival bokeh lights
  for (let i = 0; i < 18; i++) {
    const bx = ((i * 71 + Math.sin(time * 0.7 + i) * 14) % w + w) % w;
    const by = ((i * 49 - time * 12) % (h * 0.8) + h * 0.8) % (h * 0.8);
    const pulse = 0.35 + 0.3 * Math.sin(time * 3 + i);
    ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 102, ${pulse})` : `rgba(255, 130, 178, ${pulse})`;
    ctx.beginPath();
    ctx.arc(bx, by, 3 + (i % 4) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrbit(ctx, w, h, time) {
  // Deep cosmos
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b1021');
  sky.addColorStop(0.55, '#162447');
  sky.addColorStop(1, '#1f4068');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 42; i++) {
    const sx = (i * 89) % w;
    const sy = (i * 53) % (h * 0.78);
    const a = 0.35 + 0.55 * Math.abs(Math.sin(time * 1.8 + i));
    ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curved glowing Earth horizon at bottom
  const earthR = w * 1.35;
  const ex = w * 0.5;
  const ey = h + earthR - h * 0.28;
  const halo = ctx.createRadialGradient(ex, ey, earthR - 14, ex, ey, earthR + 42);
  halo.addColorStop(0, 'rgba(52, 172, 224, 0.85)');
  halo.addColorStop(0.45, 'rgba(84, 160, 255, 0.35)');
  halo.addColorStop(1, 'rgba(84, 160, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, h * 0.5, w, h * 0.5);

  ctx.fillStyle = '#1b6ca8';
  ctx.beginPath();
  ctx.arc(ex, ey, earthR, 0, Math.PI * 2);
  ctx.fill();
}

function drawTokyo(ctx, w, h, time) {
  // Sakura twilight gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#ff9ff3');
  sky.addColorStop(0.35, '#fec8d8');
  sky.addColorStop(0.7, '#ffe6eb');
  sky.addColorStop(1, '#f8e9f0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Distant Mount Fuji silhouette
  ctx.fillStyle = 'rgba(130, 88, 159, 0.25)';
  ctx.beginPath();
  ctx.moveTo(w * 0.05, h * 0.62);
  ctx.lineTo(w * 0.42, h * 0.34);
  ctx.lineTo(w * 0.58, h * 0.34);
  ctx.lineTo(w * 0.95, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Snow cap on Fuji
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.34);
  ctx.lineTo(w * 0.58, h * 0.34);
  ctx.lineTo(w * 0.64, h * 0.41);
  ctx.lineTo(w * 0.5, h * 0.39);
  ctx.lineTo(w * 0.36, h * 0.41);
  ctx.closePath();
  ctx.fill();

  // Drifting cherry blossom petals
  for (let i = 0; i < 22; i++) {
    const px = ((i * 67 + time * 18 + Math.sin(time * 2 + i) * 16) % w + w) % w;
    const py = ((i * 43 + time * 26) % h + h) % h;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(time + i);
    ctx.fillStyle = 'rgba(255, 118, 168, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParis(ctx, w, h, time) {
  // Golden-hour Parisian lavender & peach sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#786fa6');
  sky.addColorStop(0.38, '#cf6a87');
  sky.addColorStop(0.72, '#f8a5c2');
  sky.addColorStop(1, '#f7d794');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle Eiffel Tower silhouette on right
  ctx.fillStyle = 'rgba(60, 40, 75, 0.22)';
  const tx = w * 0.8;
  ctx.beginPath();
  ctx.moveTo(tx, h * 0.16);
  ctx.lineTo(tx + 8, h * 0.44);
  ctx.lineTo(tx + 34, h * 0.68);
  ctx.lineTo(tx + 14, h * 0.68);
  ctx.quadraticCurveTo(tx, h * 0.56, tx - 14, h * 0.68);
  ctx.lineTo(tx - 34, h * 0.68);
  ctx.lineTo(tx - 8, h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Warm café bokeh sparkles
  for (let i = 0; i < 16; i++) {
    const bx = (i * 73) % w;
    const by = (i * 59) % h;
    const a = 0.22 + 0.22 * Math.sin(time * 2.2 + i);
    ctx.fillStyle = `rgba(255, 238, 180, ${a})`;
    ctx.beginPath();
    ctx.arc(bx, by, 5 + (i % 4) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArctic(ctx, w, h, time) {
  // Polar night sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a192f');
  sky.addColorStop(0.55, '#133b5c');
  sky.addColorStop(1, '#1e5f74');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Shimmering animated Aurora Borealis ribbons!
  for (let band = 0; band < 3; band++) {
    const ag = ctx.createLinearGradient(0, h * 0.08, w, h * 0.42);
    ag.addColorStop(0, 'rgba(39, 211, 162, 0)');
    ag.addColorStop(0.35, band === 1 ? 'rgba(130, 88, 255, 0.36)' : 'rgba(39, 211, 162, 0.42)');
    ag.addColorStop(0.7, 'rgba(0, 210, 211, 0.32)');
    ag.addColorStop(1, 'rgba(39, 211, 162, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    const baseY = h * (0.15 + band * 0.08);
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 24) {
      const y = baseY + Math.sin(x * 0.014 + time * (0.9 + band * 0.3) + band) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + 54);
    ctx.lineTo(0, baseY + 54);
    ctx.closePath();
    ctx.fill();
  }

  // Snowflakes
  ctx.fillStyle = 'rgba(220, 245, 255, 0.7)';
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 59 + Math.sin(time + i) * 14) % w + w) % w;
    const sy = ((i * 41 + time * 24) % h + h) % h;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMars(ctx, w, h, time) {
  // Dramatic Martian rust sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#3d1518');
  sky.addColorStop(0.4, '#8b2e24');
  sky.addColorStop(0.75, '#d35400');
  sky.addColorStop(1, '#e67e22');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twin Martian moons
  ctx.fillStyle = 'rgba(255, 234, 210, 0.8)';
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.17, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.32, h * 0.22, 6, 0, Math.PI * 2);
  ctx.fill();

  // Red canyon cliffs
  ctx.fillStyle = 'rgba(61, 21, 24, 0.42)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.6);
  ctx.lineTo(w * 0.25, h * 0.46);
  ctx.lineTo(w * 0.45, h * 0.56);
  ctx.lineTo(w * 0.75, h * 0.44);
  ctx.lineTo(w, h * 0.58);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Drifting red dust motes
  ctx.fillStyle = 'rgba(255, 200, 150, 0.4)';
  for (let i = 0; i < 20; i++) {
    const dx = ((i * 63 + time * 30) % w + w) % w;
    const dy = (i * 47 + Math.sin(time + i) * 10) % h;
    ctx.beginPath();
    ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSahara(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#f39c12');
  sky.addColorStop(0.4, '#f8c291');
  sky.addColorStop(0.75, '#e58e26');
  sky.addColorStop(1, '#b76e1d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Blazing desert sun
  const sun = ctx.createRadialGradient(w * 0.78, h * 0.19, 10, w * 0.78, h * 0.19, 120);
  sun.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
  sun.addColorStop(0.45, 'rgba(255, 200, 90, 0.4)');
  sun.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h * 0.5);

  // Sweeping layered sand dunes
  ctx.fillStyle = 'rgba(183, 100, 20, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.56);
  ctx.quadraticCurveTo(w * 0.3, h * 0.44, w * 0.62, h * 0.55);
  ctx.quadraticCurveTo(w * 0.85, h * 0.62, w, h * 0.5);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Warm wind-blown sand sparkles
  ctx.fillStyle = 'rgba(255, 240, 200, 0.45)';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 67 + time * 36) % w + w) % w;
    const sy = (i * 51 + Math.sin(time + i) * 8) % h;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVenice(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2c3e50');
  sky.addColorStop(0.38, '#5f6caf');
  sky.addColorStop(0.68, '#16a085');
  sky.addColorStop(1, '#0e6655');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Venetian dome & bell tower silhouette
  ctx.fillStyle = 'rgba(25, 35, 55, 0.35)';
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.48, 34, Math.PI, 0);
  ctx.lineTo(w * 0.3, h * 0.62);
  ctx.lineTo(w * 0.14, h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(w * 0.78, h * 0.26, 22, h * 0.36);

  // Shimmering golden canal lantern reflections
  for (let i = 0; i < 14; i++) {
    const rx = (i * 41 + 20) % w;
    const ry = h * 0.64 + (i % 5) * 26;
    const pulse = 0.28 + 0.25 * Math.sin(time * 2.5 + i);
    ctx.fillStyle = `rgba(255, 214, 102, ${pulse})`;
    ctx.fillRect(rx, ry, 24 + (i % 3) * 10, 3);
  }
}

function drawEverest(ctx, w, h, time) {
  // Golden Himalayan sunrise over deep indigo peaks
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1e272e');
  sky.addColorStop(0.32, '#c0392b');
  sky.addColorStop(0.58, '#f39c12');
  sky.addColorStop(0.82, '#d6eaf8');
  sky.addColorStop(1, '#ebf5fb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Towering Himalayan ridge
  ctx.fillStyle = 'rgba(30, 40, 60, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.66);
  ctx.lineTo(w * 0.2, h * 0.32);
  ctx.lineTo(w * 0.38, h * 0.48);
  ctx.lineTo(w * 0.56, h * 0.2);
  ctx.lineTo(w * 0.82, h * 0.46);
  ctx.lineTo(w, h * 0.34);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Blowing high-altitude snow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 53 + time * 42) % w + w) % w;
    const sy = ((i * 37 + time * 18) % h + h) % h;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAtlantis(ctx, w, h, time) {
  // Bioluminescent deep ocean abyss
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#041c32');
  sky.addColorStop(0.45, '#04293a');
  sky.addColorStop(0.8, '#064663');
  sky.addColorStop(1, '#006266');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Volumetric underwater light shafts from surface
  ctx.fillStyle = 'rgba(72, 219, 251, 0.08)';
  for (let i = 0; i < 3; i++) {
    const lx = w * (0.15 + i * 0.32) + Math.sin(time * 0.6 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + 46, 0);
    ctx.lineTo(lx + 110, h);
    ctx.lineTo(lx + 16, h);
    ctx.closePath();
    ctx.fill();
  }

  // Rising bioluminescent bubbles
  for (let i = 0; i < 24; i++) {
    const bx = ((i * 61 + Math.sin(time * 1.5 + i) * 14) % w + w) % w;
    const by = ((h - ((i * 49 + time * (24 + (i % 4) * 8)) % h)) + h) % h;
    const r = 2 + (i % 4) * 1.4;
    ctx.strokeStyle = 'rgba(116, 235, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 20 * s, y - 8 * s, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 44 * s, y, 20 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalmFrond(ctx, x, y, dir, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.fillStyle = 'rgba(13, 92, 74, 0.38)';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.24 * dir);
    ctx.beginPath();
    ctx.ellipse(dir * 42, 0, 46, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
