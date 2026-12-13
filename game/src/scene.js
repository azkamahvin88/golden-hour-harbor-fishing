// Golden Hour Harbor — the whole scene is drawn with canvas code.
// Parallax mangrove ridges, teal water, a wooden pier, the angler,
// and a detailed fish renderer. No image assets anywhere.
'use strict';

const PALETTES = {
  dawn:  { sky: ['#4d84c4', '#f2a65e', '#ffe3a3'], sun: '#fff3b0', sunY: 0.52,
           water: ['#15919b', '#074a5c'], ridge: '#1d6a72', ridge2: '#0d4552',
           pier: '#6b4423', pierDark: '#4a2c14', glow: 'rgba(255,190,90,' },
  noon:  { sky: ['#35a8e0', '#8fd4ee', '#e2f6f2'], sun: '#fffbe0', sunY: 0.16,
           water: ['#17b3c2', '#07657c'], ridge: '#2a8a8f', ridge2: '#16616e',
           pier: '#7d5327', pierDark: '#573816', glow: 'rgba(255,250,200,' },
  dusk:  { sky: ['#33306e', '#c95a6b', '#ffc46b'], sun: '#ffb84d', sunY: 0.56,
           water: ['#0f6a7d', '#04304a'], ridge: '#2c3a63', ridge2: '#182747',
           pier: '#54341a', pierDark: '#38200e', glow: 'rgba(255,150,70,' },
  night: { sky: ['#04102a', '#0d2a52', '#1c4a6e'], sun: '#f4f7e8', sunY: 0.20,
           water: ['#0a4266', '#021a2e'], ridge: '#10283f', ridge2: '#081a2c',
           pier: '#3d2812', pierDark: '#281806', glow: 'rgba(190,220,255,' },
};

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}
// Blend two phase palettes so dawn melts into noon, dusk into night.
function blendPalette(a, b, t) {
  if (t <= 0) return a; if (t >= 1) return b;
  const out = { sunY: lerp(a.sunY, b.sunY, t), glow: t < 0.5 ? a.glow : b.glow };
  for (const k of ['sun', 'ridge', 'ridge2', 'pier', 'pierDark']) out[k] = mixColor(a[k], b[k], t);
  out.sky = a.sky.map((c, i) => mixColor(c, b.sky[i], t));
  out.water = a.water.map((c, i) => mixColor(c, b.water[i], t));
  return out;
}

const Scene = (() => {
  const ridgeSeeds = [seeded(1234), seeded(9876)];
  const ridgePts = ridgeSeeds.map((rnd) => {
    const pts = []; let y = 0.5;
    for (let i = 0; i <= 28; i++) { y = Math.min(0.72, Math.max(0.3, y + (rnd() - 0.5) * 0.16)); pts.push(y); }
    return pts;
  });
  const stars = (() => { const r = seeded(4242); return Array.from({ length: 130 }, () => [r(), r() * 0.5, 0.6 + r() * 1.6]); })();
  const clouds = (() => { const r = seeded(777); return Array.from({ length: 9 }, () => ({ x: r(), y: 0.03 + r() * 0.20, s: 0.45 + r() * 0.8, v: 0.002 + r() * 0.005 })); })();
  const shadows = (() => { const r = seeded(31337); return Array.from({ length: 7 }, () => ({ x: r(), y: 0.7 + r() * 0.24, s: 0.5 + r(), v: (r() - 0.5) * 0.014, ph: r() * 9 })); })();

  function ridge(ctx, W, horizon, pts, color, lift, t, drift) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-40, horizon + 4);
    pts.forEach((p, i) => {
      const x = (i / (pts.length - 1)) * (W + 80) - 40 + Math.sin(t * 0.05 + i) * drift;
      ctx.lineTo(x, horizon - p * lift);
    });
    ctx.lineTo(W + 40, horizon + 4); ctx.closePath(); ctx.fill();
    // mangrove canopy blobs along the ridge
    pts.forEach((p, i) => {
      if (i % 2) return;
      const x = (i / (pts.length - 1)) * (W + 80) - 40;
      const y = horizon - p * lift;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  function mangrove(ctx, x, baseY, s, color, t) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round';
    // stilt roots
    ctx.lineWidth = 5 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x, baseY - 46 * s);
      ctx.quadraticCurveTo(x + i * 16 * s, baseY - 18 * s, x + i * 26 * s, baseY + 16 * s); ctx.stroke();
    }
    // trunk + branches
    ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(x, baseY - 40 * s);
    ctx.quadraticCurveTo(x + 6 * s, baseY - 95 * s, x - 4 * s, baseY - 135 * s); ctx.stroke();
    ctx.lineWidth = 5 * s;
    [[-58, -168], [52, -178], [0, -196]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(x - 4 * s, baseY - 130 * s);
      ctx.quadraticCurveTo(x + dx * 0.5 * s, baseY + dy * 0.8 * s, x + dx * s, baseY + dy * s); ctx.stroke();
    });
    // canopy
    const sway = Math.sin(t * 0.7 + x * 0.01) * 3 * s;
    [[-58, -182, 52], [52, -192, 58], [0, -214, 66], [-16, -168, 46]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.ellipse(x + dx * s + sway, baseY + dy * s, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawFish(ctx, x, y, len, angle, sp, t, flip) {
    const h = len * 0.34;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip ? -1 : 1, 1);
    const wag = Math.sin(t * 9) * 0.16;
    // tail fin
    ctx.fillStyle = sp.body;
    ctx.save(); ctx.translate(-len * 0.46, 0); ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-len * 0.20, -h * 0.72); ctx.quadraticCurveTo(-len * 0.12, 0, -len * 0.20, h * 0.72);
    ctx.closePath(); ctx.fill(); ctx.restore();
    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -h * 0.42); ctx.quadraticCurveTo(len * 0.02, -h * 1.05, len * 0.22, -h * 0.4);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.28, -len * 0.18, -h * 0.42); ctx.fill();
    // body
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, sp.body); g.addColorStop(0.55, sp.body); g.addColorStop(1, sp.belly);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-len * 0.48, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.12, len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.52, h * 0.16, len * 0.28, h * 0.42);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.48, 0);
    ctx.fill();
    // scale sheen
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath(); ctx.ellipse(len * 0.05, -h * 0.28, len * 0.4, h * 0.2, -0.12, 0, Math.PI * 2); ctx.fill();
    // patterns
    if (sp.pattern === 1) { // stripes
      ctx.fillStyle = 'rgba(60,30,0,0.17)';
      for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-len * 0.32 + i * len * 0.15, 0); ctx.rotate(0.35); ctx.fillRect(-len * 0.028, -h * 0.6, len * 0.056, h * 1.2); ctx.restore(); }
    } else if (sp.pattern === 2) { // spots
      ctx.fillStyle = 'rgba(40,30,10,0.35)';
      const r = seeded(sp.id * 97 + 5);
      for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc((r() - 0.45) * len * 0.85, (r() - 0.5) * h * 0.8, len * (0.02 + r() * 0.025), 0, Math.PI * 2); ctx.fill(); }
    } else if (sp.pattern === 3) { // side band
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-len * 0.48, -h * 0.09, len, h * 0.18);
    } else if (sp.pattern === 4) { // glow dots
      ctx.fillStyle = 'rgba(140,255,230,0.9)';
      const r = seeded(sp.id * 57 + 9);
      for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc((r() - 0.45) * len * 0.85, (r() - 0.5) * h * 0.75, len * 0.018, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    // pectoral fin
    ctx.fillStyle = sp.body;
    ctx.save(); ctx.translate(len * 0.14, h * 0.22); ctx.rotate(0.7 + wag * 0.6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-len * 0.16, h * 0.34, -len * 0.2, h * 0.06);
    ctx.quadraticCurveTo(-len * 0.08, -h * 0.05, 0, 0); ctx.fill(); ctx.restore();
    // gill + eye + mouth
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12222b';
    ctx.beginPath(); ctx.arc(len * 0.415, -h * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.arc(len * 0.5, h * 0.05, len * 0.045, 0.4, 2.2); ctx.stroke();
    ctx.restore();
  }

  function angler(ctx, x, deckY, s, rodTip, bend, t, reeling) {
    const hipY = deckY - 62 * s, shoulderY = deckY - 118 * s;
    ctx.lineCap = 'round';
    // legs + boots
    ctx.strokeStyle = '#33475b'; ctx.lineWidth = 13 * s;
    ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 14 * s, deckY - 4 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + 20 * s, deckY - 4 * s); ctx.stroke();
    ctx.strokeStyle = '#22262b'; ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(x - 14 * s, deckY - 3 * s); ctx.lineTo(x - 2 * s, deckY - 3 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 20 * s, deckY - 3 * s); ctx.lineTo(x + 34 * s, deckY - 3 * s); ctx.stroke();
    // torso: orange harbor jacket
    ctx.strokeStyle = '#e86a1c'; ctx.lineWidth = 26 * s;
    ctx.beginPath(); ctx.moveTo(x, hipY + 6 * s); ctx.lineTo(x + 6 * s, shoulderY); ctx.stroke();
    ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.moveTo(x + 2 * s, hipY - 18 * s); ctx.lineTo(x + 7 * s, shoulderY + 8 * s); ctx.stroke();
    // head + straw hat
    ctx.fillStyle = '#c98a5a';
    ctx.beginPath(); ctx.arc(x + 8 * s, shoulderY - 20 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.ellipse(x + 8 * s, shoulderY - 30 * s, 30 * s, 7 * s, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 8 * s, shoulderY - 36 * s, 17 * s, 11 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b06a00'; ctx.fillRect(x - 9 * s, shoulderY - 34 * s, 34 * s, 5 * s);
    // arms to the rod handle
    const handX = x + 44 * s, handY = shoulderY + 26 * s + Math.sin(t * (reeling ? 14 : 2)) * (reeling ? 3 : 1) * s;
    ctx.strokeStyle = '#e86a1c'; ctx.lineWidth = 11 * s;
    ctx.beginPath(); ctx.moveTo(x + 6 * s, shoulderY + 6 * s); ctx.quadraticCurveTo(x + 30 * s, shoulderY + 22 * s, handX, handY); ctx.stroke();
    ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(x + 4 * s, shoulderY + 12 * s); ctx.quadraticCurveTo(x + 26 * s, shoulderY + 38 * s, handX - 12 * s, handY + 12 * s); ctx.stroke();
    // rod: handle to bent tip
    const buttX = handX - 26 * s, buttY = handY + 18 * s;
    const midX = (buttX + rodTip.x) / 2, midY = (buttY + rodTip.y) / 2 - bend * 60 * s;
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.quadraticCurveTo(midX, midY, rodTip.x, rodTip.y); ctx.stroke();
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(midX, midY, rodTip.x, rodTip.y); ctx.stroke();
    // reel
    ctx.fillStyle = '#c9d4d8';
    ctx.beginPath(); ctx.arc(handX - 6 * s, handY + 14 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33475b';
    ctx.beginPath(); ctx.arc(handX - 6 * s, handY + 14 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    return { handX, handY };
  }

  function pier(ctx, W, H, horizon, pal, t, phase) {
    const deckY = horizon + H * 0.035, deckW = W * 0.30;
    // posts into the water
    ctx.fillStyle = pal.pierDark;
    [0.03, 0.11, 0.19, 0.27].forEach((fx) => ctx.fillRect(W * fx, deckY, W * 0.016, H * 0.30));
    // deck planks
    ctx.fillStyle = pal.pier;
    ctx.fillRect(0, deckY - H * 0.018, deckW, H * 0.02);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 9; i++) ctx.fillRect((deckW / 9) * i, deckY - H * 0.018, 3, H * 0.02);
    ctx.fillStyle = 'rgba(255,230,180,0.20)';
    ctx.fillRect(0, deckY - H * 0.018, deckW, 4);
    // lantern post + warm lamp (bright at dawn/dusk/night)
    const lx = W * 0.045;
    ctx.fillStyle = pal.pierDark; ctx.fillRect(lx, deckY - H * 0.21, 7, H * 0.21);
    const lampA = phase === 'noon' ? 0.25 : 0.95;
    const g = ctx.createRadialGradient(lx + 3, deckY - H * 0.225, 2, lx + 3, deckY - H * 0.225, 90);
    g.addColorStop(0, 'rgba(255,205,110,' + (0.75 * lampA) + ')');
    g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lx + 3, deckY - H * 0.225, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(lx + 3, deckY - H * 0.225, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.pierDark; ctx.lineWidth = 3;
    ctx.strokeRect(lx - 8, deckY - H * 0.225 - 13, 22, 26);
    // crate + bucket of bait
    ctx.fillStyle = pal.pier; ctx.fillRect(W * 0.225, deckY - H * 0.075, W * 0.045, H * 0.057);
    ctx.strokeStyle = pal.pierDark; ctx.lineWidth = 3;
    ctx.strokeRect(W * 0.225, deckY - H * 0.075, W * 0.045, H * 0.057);
    ctx.beginPath(); ctx.moveTo(W * 0.225, deckY - H * 0.075); ctx.lineTo(W * 0.27, deckY - H * 0.018); ctx.stroke();
    ctx.fillStyle = '#2470c9';
    ctx.beginPath();
    ctx.moveTo(W * 0.115, deckY - H * 0.052); ctx.lineTo(W * 0.148, deckY - H * 0.052);
    ctx.lineTo(W * 0.143, deckY - H * 0.018); ctx.lineTo(W * 0.12, deckY - H * 0.018);
    ctx.closePath(); ctx.fill();
    return deckY - H * 0.018;
  }

  // state: {pal, phase, weather, zone, rodTip, bend, reeling, lineTo:{x,y}|null,
  //         bobber:{x,y,bite}|null, fish:{sp,x,y,len,angle,flip}|null,
  //         particles:[], aim:{angle,power}|null, t}
  function draw(ctx, W, H, st) {
    const t = st.t, pal = st.pal, horizon = H * 0.60;
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, pal.sky[0]); sky.addColorStop(0.62, pal.sky[1]); sky.addColorStop(1, pal.sky[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 2);
    if (st.phase === 'night') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      stars.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * W, y * H, r, 0, Math.PI * 2); ctx.fill(); });
    }
    // sun / moon + glow
    const sunX = W * 0.72, sunY = horizon * pal.sunY + H * 0.04;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, W * 0.30);
    glow.addColorStop(0, pal.glow + '0.85)'); glow.addColorStop(0.25, pal.glow + '0.35)'); glow.addColorStop(1, pal.glow + '0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, horizon);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, st.phase === 'night' ? 30 : 44, 0, Math.PI * 2); ctx.fill();
    if (st.phase === 'night') { ctx.fillStyle = pal.sky[0]; ctx.beginPath(); ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2); ctx.fill(); }
    // clouds
    ctx.fillStyle = st.phase === 'night' ? 'rgba(30,50,80,0.7)' : 'rgba(255,244,220,0.52)';
    clouds.forEach((c) => {
      const cx = ((c.x + t * c.v * 0.01) % 1.2 - 0.1) * W, cy = c.y * H, s = c.s * W * 0.030;
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 1.7, s * 0.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - s * 0.8, cy + s * 0.18, s, s * 0.4, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + s * 0.85, cy + s * 0.15, s * 1.05, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // birds at dawn/dusk
    if (st.phase === 'dawn' || st.phase === 'dusk') {
      ctx.strokeStyle = 'rgba(30,40,60,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const bx = ((0.15 + i * 0.17 + t * 0.008) % 1.1) * W, by = H * (0.13 + (i % 3) * 0.045) + Math.sin(t * 2 + i) * 4;
        const flap = Math.sin(t * 7 + i * 1.7) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
      }
    }
    // parallax mangrove ridges
    ridge(ctx, W, horizon, ridgePts[0], pal.ridge, H * 0.21, t, 1.5);
    ridge(ctx, W, horizon, ridgePts[1], pal.ridge2, H * 0.14, t, 3);
    // water
    const wat = ctx.createLinearGradient(0, horizon, 0, H);
    wat.addColorStop(0, pal.water[0]); wat.addColorStop(1, pal.water[1]);
    ctx.fillStyle = wat; ctx.fillRect(0, horizon, W, H - horizon);
    // sun glitter path
    ctx.fillStyle = pal.glow + '0.5)';
    const r = seeded(2024);
    for (let i = 0; i < 46; i++) {
      const fy = i / 46, y = horizon + 6 + fy * (H - horizon - 14);
      const spread = 26 + fy * W * 0.11;
      const x = sunX + (r() - 0.5) * 2 * spread + Math.sin(t * 2.4 + i * 1.3) * 9;
      ctx.globalAlpha = 0.30 + 0.55 * (1 - fy) * (0.6 + 0.4 * Math.sin(t * 3 + i * 2.1));
      ctx.fillRect(x - (14 + fy * 42) / 2, y, 14 + fy * 42, 3.2);
    }
    ctx.globalAlpha = 1;
    // wave strokes
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = horizon + 14 + (i / 26) * (H - horizon - 24);
      const x = ((i * 0.173 + t * 0.012 * (1 + (i % 4) * 0.3)) % 1.05) * W;
      const len = 26 + (i % 5) * 13;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 3.5, x + len, y); ctx.stroke();
    }
    // fish shadows cruising under the surface
    ctx.fillStyle = 'rgba(2,30,40,0.35)';
    shadows.forEach((sh) => {
      const x = (((sh.x + t * sh.v * 0.02) % 1.15) + 1.15) % 1.15 * W - W * 0.07;
      const y = sh.y * H + Math.sin(t * 1.4 + sh.ph) * 5;
      ctx.save(); ctx.translate(x, y); ctx.scale(sh.v >= 0 ? 1 : -1, 1);
      ctx.beginPath(); ctx.ellipse(0, 0, 34 * sh.s, 9 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-30 * sh.s, 0); ctx.lineTo(-48 * sh.s, -11 * sh.s); ctx.lineTo(-48 * sh.s, 11 * sh.s); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    // near mangroves framing the shot
    mangrove(ctx, W * 0.985, horizon + H * 0.10, H / 760, pal.ridge2, t);
    mangrove(ctx, W * 0.885, horizon + H * 0.045, H / 820, pal.ridge, t + 2);
    if (st.zone === 0 || st.zone === 4) mangrove(ctx, W * 0.335, horizon + H * 0.02, H / 980, pal.ridge, t + 4);
    // pier + angler
    const deckTop = pier(ctx, W, H, horizon, pal, t, st.phase);
    const s = H / 640;
    angler(ctx, W * 0.165, deckTop, s, st.rodTip, st.bend, t, st.reeling);
    // aim guide
    if (st.aim) {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([2, 13]); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const p = st.aim.point(i / 22);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }
    // the line — always from rod tip to bobber / fish mouth, with a sag
    if (st.lineTo) {
      const a = st.rodTip, b = st.lineTo;
      const sag = st.taut ? -6 : Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) * 0.16);
      for (const [style, width] of [['rgba(16,42,52,0.60)', 5.5], ['rgba(255,255,255,0.95)', 2.6]]) {
        ctx.strokeStyle = style; ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y); ctx.stroke();
      }
    }
    // bobber
    if (st.bobber) {
      const { x, y, bite } = st.bobber;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const rr = 14 + ((t * 26 + i * 17) % 44);
        ctx.globalAlpha = Math.max(0, 0.6 - rr / 90);
        ctx.beginPath(); ctx.ellipse(x, y + 5, rr, rr * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e83a2a';
      ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#7a1c10'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 24); ctx.stroke();
      if (bite) {
        ctx.fillStyle = '#ffd97a'; ctx.strokeStyle = '#7a3c00'; ctx.lineWidth = 5;
        ctx.font = '900 64px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
        const bob = Math.sin(t * 14) * 5;
        ctx.strokeText('!', x, y - 44 + bob); ctx.fillText('!', x, y - 44 + bob);
      }
    }
    // the fish on the line
    if (st.fish) drawFish(ctx, st.fish.x, st.fish.y, st.fish.len, st.fish.angle, st.fish.sp, t, st.fish.flip);
    // splash particles
    st.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    // weather overlays
    if (st.weather === 'Rain') {
      ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath();
      const rr = seeded(55);
      for (let i = 0; i < 90; i++) {
        const x = ((rr() + t * 0.11) % 1) * W, y = ((rr() + t * 0.55) % 1) * H;
        ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
      }
      ctx.stroke();
    } else if (st.weather === 'Mist') {
      ctx.fillStyle = 'rgba(230,242,240,0.20)';
      for (let i = 0; i < 4; i++) {
        const y = horizon - 30 + i * H * 0.09 + Math.sin(t * 0.4 + i) * 6;
        ctx.beginPath(); ctx.ellipse(W * (0.3 + i * 0.16), y, W * 0.42, H * 0.045, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // fireflies at dusk / night
    if (st.phase === 'dusk' || st.phase === 'night') {
      const r2 = seeded(808);
      for (let i = 0; i < 22; i++) {
        const x = (r2() * 0.9 + 0.05) * W + Math.sin(t * 0.9 + i * 2.4) * 22;
        const y = horizon - r2() * H * 0.2 + Math.cos(t * 1.2 + i) * 12;
        ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.7 + i * 1.9));
        ctx.fillStyle = '#ffe98a';
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // soft vignette
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,10,16,0.30)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  return { draw, drawFish };
})();
