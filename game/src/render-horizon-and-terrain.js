'use strict';
/* Oblique 2.5D rendering: a sky + horizon band with named distant landmark
   silhouettes, then a rich terrain plane — biomes, both tide valleys (one
   flooded, one drained lakebed), roads with route dashes to the objective,
   settlements, forests and fields. Scene leads; HUD stays secondary. */
const View = { W: 1280, H: 800, TW: 46, TH: 35, horizon: 186, cx: 640, cy: 506 };
function proj(x, y, cam) {
  return { x: View.cx + (x - cam.x) * View.TW, y: View.cy + (y - cam.y) * View.TH };
}
function depthScale(sy) { return TB.clamp(0.52 + (sy - View.horizon) / 640 * 0.92, 0.5, 1.42); }
function hash2(x, y) { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function label(ctx, text, x, y, size, fg) {
  ctx.font = '800 ' + size + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(43,28,14,0.82)'; rr(ctx, x - w / 2, y - size * 0.78, w, size * 1.56, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = fg || '#ffe9bd'; ctx.fillText(text, x, y + 1);
}

const TILE_COLORS = {
  meadow: ['#69b84a', '#5cab42', '#77c455'], 'forest-floor': ['#3f8f3e', '#378237', '#4a9c46'],
  'dry-grass': ['#c2b25e', '#b3a452', '#cfbe6c'], desert: ['#e8c87e', '#deb96e', '#f2d48e'],
  rocky: ['#8f9a7d', '#7f8c6e', '#9dab8a'], snow: ['#eef4f8', '#e2ecf4', '#ffffff'],
  shore: ['#ecd28f', '#e2c47e', '#f4dd9f'],
};
function drawSkyAndHorizon(ctx, game, cam) {
  const t = game.dayT; // 0 dawn .. 1 dusk cycle position
  const sky = ctx.createLinearGradient(0, 0, 0, View.horizon + 30);
  sky.addColorStop(0, '#2e7fc2'); sky.addColorStop(0.55, '#79c7e3'); sky.addColorStop(1, '#f7dd9a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, View.W, View.horizon + 2);
  // Sun with glow, drifting clouds.
  const sunX = 180 + t * 880, sunY = 96 - Math.sin(t * Math.PI) * 52;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  glow.addColorStop(0, 'rgba(255,244,190,0.95)'); glow.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 7; i++) {
    const cxp = ((i * 263 + game.elapsed * (4 + i) - cam.x * 6) % 1500 + 1500) % 1500 - 110;
    const cyp = 34 + (i % 3) * 30, s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cxp, cyp, 58 * s, 17 * s, 0, 0, 7); ctx.ellipse(cxp + 38 * s, cyp + 5, 42 * s, 14 * s, 0, 0, 7);
    ctx.ellipse(cxp - 40 * s, cyp + 6, 38 * s, 13 * s, 0, 0, 7); ctx.fill();
  }
  // Far mountain ranges (parallax) + named landmark silhouettes on the horizon.
  for (const [par, col, base, amp] of [[3.2, '#5b7fa6', View.horizon, 78], [6.5, '#40688c', View.horizon, 54]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, base);
    for (let sx = -20; sx <= View.W + 40; sx += 40) {
      const wx = (sx + cam.x * par) / 90;
      const peak = Math.abs(Math.sin(wx * 1.7)) * amp + Math.sin(wx * 4.3) * 12;
      ctx.lineTo(sx, base - 18 - peak);
    }
    ctx.lineTo(View.W + 20, base); ctx.closePath(); ctx.fill();
  }
  const silhouettes = [
    { name: 'Frostbite Peak', wx: 36, kind: 'peak' }, { name: 'Westmere Lighthouse', wx: 40, kind: 'lighthouse' },
    { name: 'Bell Spire of the Twin Tides', wx: 61, kind: 'spire' }, { name: 'Mount Vesper', wx: 88, kind: 'peak' },
    { name: 'Eastmere Bell Tower', wx: 82, kind: 'spire' }, { name: 'Saltspire Tower', wx: 108, kind: 'spire' },
  ];
  ctx.textAlign = 'center';
  silhouettes.forEach((s, si) => {
    const sx = View.cx + (s.wx - cam.x) * 21;
    if (sx < -160 || sx > View.W + 160) return;
    ctx.fillStyle = '#2c4a63';
    if (s.kind === 'peak') {
      ctx.beginPath(); ctx.moveTo(sx - 74, View.horizon); ctx.lineTo(sx, 66); ctx.lineTo(sx + 74, View.horizon); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(sx - 20, 96); ctx.lineTo(sx, 66); ctx.lineTo(sx + 20, 96); ctx.lineTo(sx + 7, 90); ctx.lineTo(sx, 100); ctx.lineTo(sx - 8, 90); ctx.closePath(); ctx.fill();
    } else if (s.kind === 'lighthouse') {
      ctx.fillRect(sx - 9, 92, 18, 94); ctx.beginPath(); ctx.moveTo(sx - 14, 86); ctx.lineTo(sx, 62); ctx.lineTo(sx + 14, 86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sx, 78, 6, 0, 7); ctx.fill();
    } else {
      ctx.fillRect(sx - 13, 100, 26, 86);
      ctx.beginPath(); ctx.moveTo(sx - 20, 94); ctx.lineTo(sx, 44); ctx.lineTo(sx + 20, 94); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(sx, 104, 8, 0, 7); ctx.fill();
    }
    ctx.font = '700 17px Georgia, serif';
    ctx.fillStyle = 'rgba(20,42,60,0.85)';
    const tw = ctx.measureText(s.name).width + 14;
    const ly = si % 2 ? 148 : 120;
    rr(ctx, sx - tw / 2, ly, tw, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(s.name, sx, ly + 17);
  });
  // Birds crossing the horizon.
  ctx.strokeStyle = 'rgba(30,50,70,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 331 + game.elapsed * 26) % 1400) - 60, by = 52 + i * 17 + Math.sin(game.elapsed * 2 + i) * 5;
    const flap = Math.sin(game.elapsed * 7 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx, by);
    ctx.quadraticCurveTo(bx, by - 5, bx + 11, by + flap); ctx.stroke();
  }
}

function drawTerrain(ctx, world, game, cam) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, View.horizon, View.W, View.H - View.horizon); ctx.clip();
  const x0 = Math.max(0, Math.floor(cam.x - 15)), x1 = Math.min(TB.W - 1, Math.ceil(cam.x + 15));
  const y0 = Math.max(0, Math.floor(cam.y - 10)), y1 = Math.min(TB.H - 1, Math.ceil(cam.y + 10));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const tile = world.tileAt(tx + 0.5, ty + 0.5);
    const p = proj(tx, ty, cam);
    let col;
    if (tile.type === 'basin-deep' || tile.type === 'basin-shallow') {
      // Lakebed first (cracked clay); floodwater is drawn over it later.
      col = tile.type === 'basin-deep' ? '#cfa96b' : '#dec084';
    } else {
      const set = TILE_COLORS[tile.type] || TILE_COLORS.meadow;
      col = set[Math.floor(hash2(tx, ty) * 3)];
    }
    ctx.fillStyle = col;
    ctx.fillRect(p.x - 1, p.y - 1, View.TW + 2, View.TH + 2);
    const h = hash2(tx * 3 + 1, ty * 7 + 2);
    if (tile.type === 'basin-deep' || tile.type === 'basin-shallow') {
      ctx.strokeStyle = 'rgba(146,104,52,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x + 6 + h * 14, p.y + 8); ctx.lineTo(p.x + 18 + h * 10, p.y + 18); ctx.lineTo(p.x + 12 + h * 16, p.y + 29);
      ctx.stroke();
      if (h > 0.72) { ctx.fillStyle = 'rgba(255,250,230,0.7)'; ctx.beginPath(); ctx.ellipse(p.x + 12 + h * 22, p.y + 12 + h * 12, 5, 2.4, 0, 0, 7); ctx.fill(); } // salt crust / shells
    } else if (tile.type === 'meadow' || tile.type === 'forest-floor' || tile.type === 'dry-grass') {
      ctx.strokeStyle = 'rgba(30,90,30,0.35)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const gx = p.x + 6 + hash2(tx + i * 9, ty) * 36, gy = p.y + 8 + hash2(tx, ty + i * 7) * 22;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 7); ctx.stroke();
      }
      if (h > 0.86) { // wildflower dots
        ctx.fillStyle = ['#ff5d8f', '#ffd93d', '#ffffff'][Math.floor(h * 30) % 3];
        ctx.beginPath(); ctx.arc(p.x + 10 + h * 26, p.y + 10 + h * 16, 3, 0, 7); ctx.fill();
      }
    }
  }
  // Field plots near settlements (striped crops).
  for (const f of world.fields) {
    const p = proj(f.x, f.y, cam);
    if (p.x < -160 || p.x > View.W + 160 || p.y < View.horizon - 40 || p.y > View.H + 80) continue;
    const w = f.w * View.TW, hgt = f.h * View.TH;
    ctx.fillStyle = ['#d9a441', '#8fbf4d', '#c47b3a'][Math.floor(f.tone * 3)];
    ctx.fillRect(p.x - w / 2, p.y - hgt / 2, w, hgt);
    ctx.strokeStyle = 'rgba(90,60,20,0.4)'; ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y - hgt / 2 + hgt * i / 6); ctx.lineTo(p.x + w / 2, p.y - hgt / 2 + hgt * i / 6); ctx.stroke(); }
  }
  // Roads: packed-earth ribbons with pale centre dashes.
  for (const road of TB.ROADS) {
    for (const [width, col, dash] of [[30, '#a97f42', []], [24, '#cfa45e', []], [3, 'rgba(255,240,200,0.75)', [16, 20]]]) {
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash(dash); ctx.beginPath();
      road.forEach(([rx, ry], i) => { const p = proj(rx, ry, cam); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // Floodwater over the flooded valley (animated, causeway ghosting beneath).
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const tile = world.tileAt(tx + 0.5, ty + 0.5);
    if (tile.valley < 0 || (tile.type !== 'basin-deep' && tile.type !== 'basin-shallow')) continue;
    const lvl = TideBells.waterAt(tile.valley);
    if (lvl < 0.04) continue;
    const p = proj(tx, ty, cam);
    const deep = tile.type === 'basin-deep';
    ctx.fillStyle = deep ? `rgba(16,110,175,${0.88 * lvl})` : `rgba(53,166,216,${0.78 * lvl})`;
    ctx.fillRect(p.x - 1, p.y - 1, View.TW + 2, View.TH + 2);
    const wave = Math.sin(game.elapsed * 2.2 + tx * 1.3 + ty * 2.1);
    ctx.strokeStyle = `rgba(220,245,255,${0.5 * lvl})`; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x + 5, p.y + 12 + wave * 3);
    ctx.quadraticCurveTo(p.x + 16, p.y + 6 + wave * 3, p.x + 27, p.y + 12 + wave * 3);
    ctx.quadraticCurveTo(p.x + 36, p.y + 17 + wave * 3, p.x + 43, p.y + 12 + wave * 3);
    ctx.stroke();
    if (hash2(tx, ty * 3) > 0.8) { ctx.fillStyle = `rgba(255,255,255,${0.75 * lvl})`; ctx.beginPath(); ctx.arc(p.x + 14 + hash2(tx, ty) * 20, p.y + 22, 2.6, 0, 7); ctx.fill(); }
  }
  // Valley name signs at the shore, so the swap is readable at a glance.
  TB.VALLEYS.forEach((v, i) => {
    const p = proj(v.x, v.y - v.ry - 1.7, cam);
    if (p.x < -220 || p.x > View.W + 220 || p.y < View.horizon || p.y > View.H) return;
    const floodedNow = TideBells.flooded(i);
    label(ctx, (floodedNow ? '🌊 ' : '🏜 ') + v.name.replace(' Valley', '') + (floodedNow ? ' — FLOODED' : ' — DRAINED'),
      TB.clamp(p.x, 198, View.W - 198), p.y, 24, floodedNow ? '#bfe9ff' : '#ffe1a0');
  });
  ctx.restore();
  // Distant treeline scallops along the horizon.
  ctx.fillStyle = '#2e6b46';
  for (let sx = -20; sx < View.W + 30; sx += 34) {
    const r = 13 + hash2(sx, 7) * 10;
    ctx.beginPath(); ctx.arc(sx - (cam.x * 9 % 34), View.horizon + 3, r, Math.PI, 0); ctx.fill();
  }
}

function drawRouteAndBeacons(ctx, world, game, cam) {
  // 240 route beacons: stone posts with lanterns; lit ones burn gold.
  for (const b of world.beacons) {
    const p = proj(b.x, b.y, cam);
    if (p.x < -40 || p.x > View.W + 40 || p.y < View.horizon - 10 || p.y > View.H + 40) continue;
    const s = depthScale(p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3 * s, 11 * s, 4 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6e6257'; ctx.fillRect(p.x - 3.4 * s, p.y - 26 * s, 6.8 * s, 27 * s);
    ctx.fillStyle = b.lit ? '#ffd93d' : '#9fb6c4';
    ctx.beginPath(); ctx.arc(p.x, p.y - 31 * s, 6.4 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3b28'; ctx.lineWidth = 1.8 * s; ctx.stroke();
    if (b.lit) { ctx.fillStyle = 'rgba(255,217,61,0.28)'; ctx.beginPath(); ctx.arc(p.x, p.y - 31 * s, 15 * s, 0, 7); ctx.fill(); }
  }
  // Route dashes to the objective shrine + a light pillar on the target.
  const pts = Tasks.routePoints(world, game);
  if (pts.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.setLineDash([2, 20]); ctx.lineDashOffset = -game.elapsed * 46;
    ctx.beginPath();
    pts.forEach((pt, i) => { const p = proj(pt.x, pt.y, cam); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.stroke();
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.setLineDash([]);
    const t = pts[pts.length - 1], tp = proj(t.x, t.y, cam);
    if (tp.x > -80 && tp.x < View.W + 80 && tp.y > View.horizon - 60 && tp.y < View.H + 60) {
      const beam = ctx.createLinearGradient(0, tp.y - 190, 0, tp.y);
      beam.addColorStop(0, 'rgba(255,215,80,0)'); beam.addColorStop(1, 'rgba(255,215,80,0.55)');
      ctx.fillStyle = beam; ctx.fillRect(tp.x - 13, tp.y - 190, 26, 190);
      ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2.4;
      const bob = Math.sin(game.elapsed * 3.4) * 7;
      ctx.beginPath(); ctx.moveTo(tp.x, tp.y - 74 + bob); ctx.lineTo(tp.x + 17, tp.y - 104 + bob); ctx.lineTo(tp.x - 17, tp.y - 104 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
}
