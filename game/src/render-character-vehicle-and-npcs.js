'use strict';
/* Everything that stands on the terrain, drawn back-to-front by world Y:
   trees, rocks, settlement houses, the 36 landmarks (bell spires, lighthouse,
   arch, falls, ruins, giant trees, windmills), NPC wanderers, animals, the
   traveller (large, foreground) and the sail-cart vehicle. */
const ROOFS = ['#c44b3a', '#a83a32', '#d97742', '#7a4a8c'];
const WALLS = ['#f3e2c2', '#eed9ae', '#f7ecd4', '#e8cf9f', '#f0dcbc'];
const CLOAKS = ['#0e7c86', '#c44b3a', '#5b4a9c', '#2e8b57', '#d97742', '#3366aa'];

function drawTree(ctx, t, cam) {
  const p = proj(t.x, t.y, cam);
  if (p.x < -60 || p.x > View.W + 60 || p.y < View.horizon - 30 || p.y > View.H + 60) return;
  const s = depthScale(p.y) * t.s * 0.9;
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(p.x + 4 * s, p.y + 3 * s, 17 * s, 5.5 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4632'; ctx.fillRect(p.x - 3 * s, p.y - 18 * s, 6 * s, 19 * s);
  if (t.kind === 'pine') {
    ctx.fillStyle = ['#1e6b3a', '#257a42', '#1a5c33'][Math.floor(t.tone * 3)];
    for (let i = 0; i < 3; i++) {
      const w = (30 - i * 7) * s, yb = p.y - (14 + i * 17) * s;
      ctx.beginPath(); ctx.moveTo(p.x - w / 2, yb); ctx.lineTo(p.x, yb - 30 * s); ctx.lineTo(p.x + w / 2, yb); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = ['#2f9e44', '#37b24d', '#2b8a3e'][Math.floor(t.tone * 3)];
    ctx.beginPath(); ctx.arc(p.x, p.y - 36 * s, 21 * s, 0, 7); ctx.arc(p.x - 15 * s, p.y - 25 * s, 14 * s, 0, 7); ctx.arc(p.x + 15 * s, p.y - 25 * s, 14 * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(p.x - 7 * s, p.y - 44 * s, 9 * s, 0, 7); ctx.fill();
    if (t.tone > 0.7) { ctx.fillStyle = '#ff5d5d'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 2.4 + t.x) * 14 * s, p.y - (26 + i * 5) * s, 2.6 * s, 0, 7); ctx.fill(); } }
  }
}
function drawRock(ctx, r, cam) {
  const p = proj(r.x, r.y, cam);
  if (p.x < -50 || p.x > View.W + 50 || p.y < View.horizon - 20 || p.y > View.H + 50) return;
  const s = depthScale(p.y) * r.s;
  ctx.fillStyle = ['#8d8a96', '#7d7a88', '#9b98a4'][Math.floor(r.tone * 3)];
  ctx.beginPath();
  ctx.moveTo(p.x - 15 * s, p.y); ctx.lineTo(p.x - 8 * s, p.y - 15 * s); ctx.lineTo(p.x + 3 * s, p.y - 21 * s);
  ctx.lineTo(p.x + 14 * s, p.y - 9 * s); ctx.lineTo(p.x + 16 * s, p.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(p.x - 8 * s, p.y - 15 * s); ctx.lineTo(p.x + 3 * s, p.y - 21 * s); ctx.lineTo(p.x + 5 * s, p.y - 8 * s); ctx.lineTo(p.x - 3 * s, p.y - 6 * s); ctx.closePath(); ctx.fill();
}
function drawHouse(ctx, h, cam) {
  const p = proj(h.x, h.y, cam);
  if (p.x < -90 || p.x > View.W + 90 || p.y < View.horizon - 40 || p.y > View.H + 80) return;
  const s = depthScale(p.y) * h.w * 1.55;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3 * s, 30 * s, 8 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = WALLS[h.hue % WALLS.length]; ctx.fillRect(p.x - 24 * s, p.y - 34 * s, 48 * s, 35 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(p.x + 8 * s, p.y - 34 * s, 16 * s, 35 * s);
  ctx.fillStyle = ROOFS[h.roof % ROOFS.length];
  ctx.beginPath(); ctx.moveTo(p.x - 30 * s, p.y - 33 * s); ctx.lineTo(p.x, p.y - 58 * s); ctx.lineTo(p.x + 30 * s, p.y - 33 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3d24'; ctx.fillRect(p.x - 6 * s, p.y - 20 * s, 12 * s, 21 * s);
  ctx.fillStyle = '#ffe9a0'; ctx.fillRect(p.x - 19 * s, p.y - 27 * s, 9 * s, 10 * s); ctx.fillRect(p.x + 11 * s, p.y - 27 * s, 9 * s, 10 * s);
  ctx.strokeStyle = 'rgba(90,61,36,0.8)'; ctx.lineWidth = 1.6 * s;
  ctx.strokeRect(p.x - 19 * s, p.y - 27 * s, 9 * s, 10 * s); ctx.strokeRect(p.x + 11 * s, p.y - 27 * s, 9 * s, 10 * s);
}
function drawLandmark(ctx, lm, cam, game) {
  const p = proj(lm.x, lm.y, cam);
  if (p.x < -190 || p.x > View.W + 190 || p.y < View.horizon - 130 || p.y > View.H + 120) return;
  const s = depthScale(p.y) * 1.25;
  const t = game.elapsed;
  ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4 * s, 34 * s, 9 * s, 0, 0, 7); ctx.fill();
  if (lm.kind === 'bell') {
    // Tall stone spire with a great golden tide-bell that swings after a ring.
    ctx.fillStyle = '#cfd6dd'; ctx.fillRect(p.x - 17 * s, p.y - 118 * s, 34 * s, 118 * s);
    ctx.fillStyle = '#aeb9c2'; ctx.fillRect(p.x + 4 * s, p.y - 118 * s, 13 * s, 118 * s);
    ctx.strokeStyle = 'rgba(90,105,120,0.6)'; ctx.lineWidth = 1.6 * s;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(p.x - 17 * s, p.y - i * 19 * s); ctx.lineTo(p.x + 17 * s, p.y - i * 19 * s); ctx.stroke(); }
    ctx.fillStyle = '#0e7c86';
    ctx.beginPath(); ctx.moveTo(p.x - 27 * s, p.y - 116 * s); ctx.lineTo(p.x, p.y - 168 * s); ctx.lineTo(p.x + 27 * s, p.y - 116 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(p.x, p.y - 172 * s, 6 * s, 0, 7); ctx.fill();
    const swing = Math.sin(t * 2.4) * (0.12 + TideBells.state.swapFlash * 0.5);
    ctx.save(); ctx.translate(p.x, p.y - 112 * s); ctx.rotate(swing);
    ctx.fillStyle = '#f2b01e';
    ctx.beginPath(); ctx.moveTo(-13 * s, 0); ctx.quadraticCurveTo(-14 * s, 22 * s, -19 * s, 30 * s);
    ctx.lineTo(19 * s, 30 * s); ctx.quadraticCurveTo(14 * s, 22 * s, 13 * s, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c47f0a'; ctx.fillRect(-19 * s, 28 * s, 38 * s, 6 * s);
    ctx.beginPath(); ctx.arc(0, 38 * s, 5 * s, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#33424f'; rr(ctx, p.x - 8 * s, p.y - 34 * s, 16 * s, 34 * s, 7 * s); ctx.fill();
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(p.x - 11 * s, p.y - 74 * s, 8 * s, 12 * s); ctx.fillRect(p.x + 4 * s, p.y - 74 * s, 8 * s, 12 * s);
  } else if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#f4f6f8' : '#d63c30'; ctx.fillRect(p.x - (15 - i * 1.4) * s, p.y - (i + 1) * 26 * s, (30 - i * 2.8) * s, 26 * s); }
    ctx.fillStyle = '#33424f'; ctx.fillRect(p.x - 13 * s, p.y - 146 * s, 26 * s, 18 * s);
    ctx.beginPath(); ctx.moveTo(p.x - 17 * s, p.y - 146 * s); ctx.lineTo(p.x, p.y - 168 * s); ctx.lineTo(p.x + 17 * s, p.y - 146 * s); ctx.closePath(); ctx.fill();
    const beamA = t * 0.7 + lm.id;
    ctx.fillStyle = 'rgba(255,236,150,0.35)';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 137 * s);
    ctx.lineTo(p.x + Math.cos(beamA) * 190 * s, p.y - 137 * s + Math.sin(beamA) * 34 * s - 20 * s);
    ctx.lineTo(p.x + Math.cos(beamA) * 190 * s, p.y - 137 * s + Math.sin(beamA) * 34 * s + 20 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(p.x, p.y - 137 * s, 8 * s, 0, 7); ctx.fill();
  } else if (lm.kind === 'mountain') {
    ctx.fillStyle = '#5b7fa6';
    ctx.beginPath(); ctx.moveTo(p.x - 92 * s, p.y); ctx.lineTo(p.x - 18 * s, p.y - 150 * s); ctx.lineTo(p.x + 26 * s, p.y - 104 * s); ctx.lineTo(p.x + 92 * s, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#40688c';
    ctx.beginPath(); ctx.moveTo(p.x - 18 * s, p.y - 150 * s); ctx.lineTo(p.x + 26 * s, p.y - 104 * s); ctx.lineTo(p.x + 92 * s, p.y); ctx.lineTo(p.x + 10 * s, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(p.x - 42 * s, p.y - 104 * s); ctx.lineTo(p.x - 18 * s, p.y - 150 * s); ctx.lineTo(p.x + 4 * s, p.y - 108 * s); ctx.lineTo(p.x - 8 * s, p.y - 96 * s); ctx.lineTo(p.x - 20 * s, p.y - 108 * s); ctx.lineTo(p.x - 30 * s, p.y - 94 * s); ctx.closePath(); ctx.fill();
  } else if (lm.kind === 'arch') {
    ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 17 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(p.x, p.y - 6 * s, 52 * s, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#9a8a68'; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.arc(p.x, p.y - 6 * s, 61 * s, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#8a7a5c'; ctx.fillRect(p.x - 62 * s, p.y - 14 * s, 20 * s, 16 * s); ctx.fillRect(p.x + 42 * s, p.y - 14 * s, 20 * s, 16 * s);
  } else if (lm.kind === 'falls') {
    ctx.fillStyle = '#7d7a88'; ctx.fillRect(p.x - 46 * s, p.y - 104 * s, 92 * s, 104 * s);
    ctx.fillStyle = '#9b98a4'; ctx.fillRect(p.x - 46 * s, p.y - 104 * s, 30 * s, 104 * s);
    const grad = ctx.createLinearGradient(0, p.y - 104 * s, 0, p.y);
    grad.addColorStop(0, '#bfe9ff'); grad.addColorStop(1, '#35a6d8');
    ctx.fillStyle = grad; ctx.fillRect(p.x - 15 * s, p.y - 104 * s, 30 * s, 104 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4 * s;
    for (let i = 0; i < 4; i++) { const fx = p.x + (-11 + i * 7) * s, off = (t * 90 + i * 31) % 100; ctx.beginPath(); ctx.moveTo(fx, p.y - (100 - off) * s); ctx.lineTo(fx, p.y - (82 - off) * s); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2 * s, 34 * s, 8 * s, 0, 0, 7); ctx.fill();
  } else if (lm.kind === 'ruins') {
    ctx.fillStyle = '#cbbd9c';
    [-44, -16, 14, 42].forEach((ox, i) => { const hgt = [74, 96, 58, 84][i] * s; ctx.fillRect(p.x + (ox - 8) * s, p.y - hgt, 16 * s, hgt); ctx.fillRect(p.x + (ox - 11) * s, p.y - hgt - 8 * s, 22 * s, 9 * s); });
    ctx.fillRect(p.x - 56 * s, p.y - 106 * s, 112 * s, 12 * s);
    ctx.fillStyle = '#a08c62'; ctx.fillRect(p.x - 20 * s, p.y - 12 * s, 34 * s, 12 * s);
  } else if (lm.kind === 'tree') {
    ctx.fillStyle = '#6b4632';
    ctx.beginPath(); ctx.moveTo(p.x - 13 * s, p.y); ctx.quadraticCurveTo(p.x - 7 * s, p.y - 70 * s, p.x - 26 * s, p.y - 104 * s);
    ctx.lineTo(p.x - 12 * s, p.y - 108 * s); ctx.quadraticCurveTo(p.x, p.y - 76 * s, p.x + 12 * s, p.y - 108 * s);
    ctx.lineTo(p.x + 26 * s, p.y - 104 * s); ctx.quadraticCurveTo(p.x + 7 * s, p.y - 70 * s, p.x + 13 * s, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath(); ctx.arc(p.x, p.y - 132 * s, 52 * s, 0, 7); ctx.arc(p.x - 44 * s, p.y - 104 * s, 34 * s, 0, 7); ctx.arc(p.x + 44 * s, p.y - 104 * s, 34 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 2.7 + lm.id) * 46 * s, p.y - (104 + (i % 4) * 16) * s, 4.4 * s, 0, 7); ctx.fill(); }
  } else if (lm.kind === 'windmill') {
    ctx.fillStyle = '#f0dcbc';
    ctx.beginPath(); ctx.moveTo(p.x - 24 * s, p.y); ctx.lineTo(p.x - 14 * s, p.y - 96 * s); ctx.lineTo(p.x + 14 * s, p.y - 96 * s); ctx.lineTo(p.x + 24 * s, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c44b3a'; ctx.beginPath(); ctx.moveTo(p.x - 19 * s, p.y - 94 * s); ctx.lineTo(p.x, p.y - 122 * s); ctx.lineTo(p.x + 19 * s, p.y - 94 * s); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y - 104 * s); ctx.rotate(t * 0.9 + lm.id);
    ctx.fillStyle = '#fff6dd'; ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.4 * s;
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11 * s, -52 * s); ctx.lineTo(-4 * s, -52 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#5a3d24'; ctx.fillRect(p.x - 7 * s, p.y - 26 * s, 14 * s, 26 * s);
  } else if (lm.kind === 'shrine') {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(p.x - 34 * s, p.y - 62 * s, 9 * s, 62 * s); ctx.fillRect(p.x + 25 * s, p.y - 62 * s, 9 * s, 62 * s);
    ctx.beginPath(); ctx.moveTo(p.x - 48 * s, p.y - 62 * s); ctx.quadraticCurveTo(p.x, p.y - 80 * s, p.x + 48 * s, p.y - 62 * s);
    ctx.lineTo(p.x + 48 * s, p.y - 50 * s); ctx.quadraticCurveTo(p.x, p.y - 66 * s, p.x - 48 * s, p.y - 50 * s); ctx.closePath(); ctx.fill();
    ctx.fillRect(p.x - 30 * s, p.y - 42 * s, 60 * s, 7 * s);
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(p.x, p.y - 26 * s, 8 * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,61,0.3)'; ctx.beginPath(); ctx.arc(p.x, p.y - 26 * s, 19 * s, 0, 7); ctx.fill();
  } else { // tower
    ctx.fillStyle = '#b9c2cb'; ctx.fillRect(p.x - 20 * s, p.y - 104 * s, 40 * s, 104 * s);
    ctx.fillStyle = '#98a4af'; ctx.fillRect(p.x + 6 * s, p.y - 104 * s, 14 * s, 104 * s);
    for (let i = 0; i < 4; i++) ctx.fillRect(p.x + (-20 + i * 11) * s, p.y - 116 * s, 8 * s, 13 * s);
    ctx.fillStyle = '#5b4a9c'; ctx.beginPath(); ctx.moveTo(p.x - 25 * s, p.y - 112 * s); ctx.lineTo(p.x, p.y - 152 * s); ctx.lineTo(p.x + 25 * s, p.y - 112 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(p.x - 5 * s, p.y - 84 * s, 10 * s, 15 * s); ctx.fillRect(p.x - 5 * s, p.y - 52 * s, 10 * s, 15 * s);
    ctx.fillStyle = '#33424f'; rr(ctx, p.x - 8 * s, p.y - 30 * s, 16 * s, 30 * s, 7 * s); ctx.fill();
  }
  // Name sign for landmarks in view — big enough to read on the shrunk cover.
  if (p.y > View.horizon + 26 && p.y < View.H - 30 && p.x > 110 && p.x < View.W - 110) {
    const hero = lm.kind === 'bell' || lm.kind === 'lighthouse';
    label(ctx, (lm.discovered ? '✦ ' : '') + lm.name, p.x, p.y + 26 * s, hero ? 25 : 21);
  }
}
function drawTraveller(ctx, x, y, s, face, walkPhase, moving, cloak) {
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 5 * s : Math.sin(walkPhase * 0.4) * 1.6 * s;
  const legSwing = moving ? Math.sin(walkPhase) * 13 * s : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 3 * s, 19 * s, 6 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 26 * s - bob); ctx.lineTo(x - 6 * s + legSwing, y - 2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5 * s, y - 26 * s - bob); ctx.lineTo(x + 6 * s - legSwing, y - 2 * s); ctx.stroke();
  // Cloak body.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 17 * s, y - 12 * s - bob);
  ctx.quadraticCurveTo(x - 19 * s, y - 52 * s - bob, x - 9 * s, y - 62 * s - bob);
  ctx.lineTo(x + 10 * s, y - 62 * s - bob);
  ctx.quadraticCurveTo(x + 19 * s, y - 50 * s - bob, x + 16 * s, y - 12 * s - bob);
  ctx.quadraticCurveTo(x, y - 5 * s - bob, x - 17 * s, y - 12 * s - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x - 3 * s, y - 60 * s - bob, 6 * s, 44 * s);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 13 * s, y - 38 * s - bob, 26 * s, 6 * s); // belt
  ctx.fillStyle = '#ffd93d'; ctx.fillRect(x - 4 * s, y - 38 * s - bob, 8 * s, 6 * s);
  // Backpack + bedroll.
  ctx.fillStyle = '#a0522d'; rr(ctx, x - face * 20 * s - 7 * s, y - 58 * s - bob, 14 * s, 24 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#c44b3a'; rr(ctx, x - face * 20 * s - 8 * s, y - 66 * s - bob, 16 * s, 9 * s, 4 * s); ctx.fill();
  // Head, wide hat, flowing scarf.
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x + face * 2 * s, y - 72 * s - bob, 11.5 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(x + face * 7 * s, y - 73 * s - bob, 2 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8862e';
  ctx.beginPath(); ctx.ellipse(x + face * 2 * s, y - 81 * s - bob, 22 * s, 6 * s, face * -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + face * 2 * s, y - 83 * s - bob, 11 * s, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#0e7c86'; ctx.fillRect(x - 9 * s, y - 86 * s - bob, 22 * s, 5 * s);
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(x - face * 6 * s, y - 62 * s - bob);
  ctx.quadraticCurveTo(x - face * 26 * s, y - 58 * s - bob + Math.sin(walkPhase * 1.3) * 4 * s, x - face * 34 * s, y - 46 * s - bob);
  ctx.stroke();
  // Staff with a glowing lantern.
  const hx = x + face * 19 * s, hy = y - 44 * s - bob;
  ctx.strokeStyle = '#6b4632'; ctx.lineWidth = 4.6 * s;
  ctx.beginPath(); ctx.moveTo(hx, y - 2 * s); ctx.lineTo(hx + face * 4 * s, y - 82 * s - bob); ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,61,0.35)'; ctx.beginPath(); ctx.arc(hx + face * 7 * s, y - 74 * s - bob, 15 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd93d'; rr(ctx, hx + face * 7 * s - 5 * s, y - 80 * s - bob, 10 * s, 13 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 1.8 * s; ctx.stroke();
}
function drawSailCart(ctx, cart, cam, game, driver) {
  const p = proj(cart.x, cart.y, cam);
  const s = depthScale(p.y) * 1.28;
  const moving = driver && game.player.moving;
  const bounce = moving ? Math.abs(Math.sin(game.elapsed * 11)) * 3 * s : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 5 * s, 62 * s, 13 * s, 0, 0, 7); ctx.fill();
  if (moving) { // dust puffs + speed streaks
    ctx.fillStyle = 'rgba(222,196,150,0.55)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(p.x - (46 + i * 17) * s, p.y - (4 + (i % 3) * 6) * s, (7 + i * 2.4) * s, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(p.x - 118 * s, p.y - (30 + i * 26) * s); ctx.lineTo(p.x - 72 * s, p.y - (30 + i * 26) * s); ctx.stroke(); }
  }
  // Wheels with spokes.
  for (const ox of [-38, 40]) {
    const wx = p.x + ox * s, wy = p.y - 17 * s - bounce, wr = 19 * s;
    ctx.fillStyle = '#5a3d24'; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9a15f'; ctx.beginPath(); ctx.arc(wx, wy, wr * 0.78, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 3.4 * s;
    const rot = game.elapsed * (moving ? 6 : 0) + ox;
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * wr * 0.75, wy - Math.sin(a) * wr * 0.75); ctx.lineTo(wx + Math.cos(a) * wr * 0.75, wy + Math.sin(a) * wr * 0.75); ctx.stroke(); }
    ctx.fillStyle = '#33424f'; ctx.beginPath(); ctx.arc(wx, wy, 5 * s, 0, 7); ctx.fill();
  }
  // Wooden hull, cargo crates and barrels.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(p.x - 58 * s, p.y - 34 * s - bounce); ctx.lineTo(p.x + 60 * s, p.y - 34 * s - bounce);
  ctx.lineTo(p.x + 46 * s, p.y - 12 * s - bounce); ctx.lineTo(p.x - 44 * s, p.y - 12 * s - bounce);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a06a34'; ctx.fillRect(p.x - 58 * s, p.y - 40 * s - bounce, 118 * s, 8 * s);
  ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 2 * s;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * 22 * s, p.y - 33 * s - bounce); ctx.lineTo(p.x + i * 19 * s, p.y - 13 * s - bounce); ctx.stroke(); }
  ctx.fillStyle = '#c98f4e'; ctx.fillRect(p.x - 52 * s, p.y - 58 * s - bounce, 26 * s, 20 * s);
  ctx.strokeStyle = '#7a4d1e'; ctx.strokeRect(p.x - 52 * s, p.y - 58 * s - bounce, 26 * s, 20 * s);
  ctx.beginPath(); ctx.moveTo(p.x - 52 * s, p.y - 58 * s - bounce); ctx.lineTo(p.x - 26 * s, p.y - 38 * s - bounce); ctx.stroke();
  ctx.fillStyle = '#7a4a8c'; ctx.beginPath(); ctx.ellipse(p.x + 46 * s, p.y - 50 * s - bounce, 11 * s, 14 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd93d'; ctx.fillRect(p.x + 36 * s, p.y - 54 * s - bounce, 20 * s, 4 * s);
  // Mast + great cream sail with teal stripe and bell emblem.
  ctx.strokeStyle = '#6b4632'; ctx.lineWidth = 5.5 * s;
  ctx.beginPath(); ctx.moveTo(p.x + 2 * s, p.y - 36 * s - bounce); ctx.lineTo(p.x + 2 * s, p.y - 148 * s - bounce); ctx.stroke();
  const billow = (10 + cart.sail * 22 + Math.sin(game.elapsed * 2.2) * 5) * s;
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath();
  ctx.moveTo(p.x + 5 * s, p.y - 146 * s - bounce);
  ctx.quadraticCurveTo(p.x + 44 * s + billow, p.y - 104 * s - bounce, p.x + 40 * s, p.y - 58 * s - bounce);
  ctx.lineTo(p.x + 5 * s, p.y - 58 * s - bounce);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b489'; ctx.lineWidth = 2.4 * s; ctx.stroke();
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath();
  ctx.moveTo(p.x + 5 * s, p.y - 84 * s - bounce);
  ctx.quadraticCurveTo(p.x + 34 * s + billow * 0.7, p.y - 76 * s - bounce, p.x + 40 * s, p.y - 58 * s - bounce);
  ctx.lineTo(p.x + 5 * s, p.y - 58 * s - bounce); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b01e';
  ctx.beginPath(); ctx.arc(p.x + 22 * s + billow * 0.35, p.y - 112 * s - bounce, 10 * s, Math.PI, 0);
  ctx.lineTo(p.x + 34 * s + billow * 0.35, p.y - 98 * s - bounce); ctx.lineTo(p.x + 10 * s + billow * 0.35, p.y - 98 * s - bounce); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.moveTo(p.x + 2 * s, p.y - 148 * s - bounce); ctx.lineTo(p.x + 30 * s, p.y - 141 * s - bounce + Math.sin(game.elapsed * 6) * 3 * s); ctx.lineTo(p.x + 2 * s, p.y - 134 * s - bounce); ctx.closePath(); ctx.fill();
  if (driver) drawTraveller(ctx, p.x - 8 * s, p.y - 34 * s - bounce, s * 0.82, 1, game.player.walkPhase, false, '#0e7c86');
  // Lantern at the prow.
  ctx.fillStyle = 'rgba(255,217,61,0.35)'; ctx.beginPath(); ctx.arc(p.x + 62 * s, p.y - 44 * s - bounce, 14 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd93d'; rr(ctx, p.x + 57 * s, p.y - 51 * s - bounce, 10 * s, 14 * s, 3 * s); ctx.fill();
}
function drawEntities(ctx, world, game, cam) {
  const items = [];
  for (const t of world.trees) items.push({ y: t.y, f: () => drawTree(ctx, t, cam) });
  for (const r of world.rocks) items.push({ y: r.y, f: () => drawRock(ctx, r, cam) });
  for (const s of world.settlements) for (const h of s.houses) items.push({ y: h.y, f: () => drawHouse(ctx, h, cam) });
  for (const lm of world.landmarks) items.push({ y: lm.y + 0.4, f: () => drawLandmark(ctx, lm, cam, game) });
  for (const n of world.npcs) items.push({ y: n.y, f: () => {
    const p = proj(n.x, n.y, cam);
    if (p.x < -60 || p.x > View.W + 60 || p.y < View.horizon || p.y > View.H + 60) return;
    drawTraveller(ctx, p.x, p.y, depthScale(p.y) * 0.78, Math.cos(n.dir) >= 0 ? 1 : -1, n.phase * 7, Math.sin(n.phase * 0.35) > 0.2, CLOAKS[n.hue % CLOAKS.length]);
  } });
  for (const a of world.animals) items.push({ y: a.y, f: () => {
    const p = proj(a.x, a.y, cam);
    if (p.x < -60 || p.x > View.W + 60 || p.y < View.horizon - 60 || p.y > View.H + 60) return;
    const s = depthScale(p.y);
    if (a.kind === 'bird') {
      ctx.strokeStyle = 'rgba(30,50,70,0.85)'; ctx.lineWidth = 2.6 * s;
      const flap = Math.sin(a.phase * 9) * 6 * s;
      ctx.beginPath(); ctx.moveTo(p.x - 13 * s, p.y - 60 * s + flap); ctx.quadraticCurveTo(p.x, p.y - 68 * s, p.x, p.y - 60 * s);
      ctx.quadraticCurveTo(p.x, p.y - 68 * s, p.x + 13 * s, p.y - 60 * s + flap); ctx.stroke();
    } else { // goat
      ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 14 * s, 15 * s, 9 * s, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + 15 * s, p.y - 20 * s, 6.5 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.moveTo(p.x + 13 * s, p.y - 25 * s); ctx.quadraticCurveTo(p.x + 9 * s, p.y - 33 * s, p.x + 5 * s, p.y - 30 * s); ctx.stroke();
      ctx.strokeStyle = '#d8d2c2'; ctx.lineWidth = 3.4 * s;
      const step = Math.sin(a.phase * 8) * 4 * s;
      ctx.beginPath(); ctx.moveTo(p.x - 9 * s, p.y - 8 * s); ctx.lineTo(p.x - 9 * s + step, p.y); ctx.moveTo(p.x + 9 * s, p.y - 8 * s); ctx.lineTo(p.x + 9 * s - step, p.y); ctx.stroke();
    }
  } });
  const p = game.player;
  items.push({ y: p.cart.y + 0.2, f: () => drawSailCart(ctx, p.cart, cam, game, p.inVehicle) });
  if (!p.inVehicle) items.push({ y: p.y + 0.25, f: () => {
    const pp = proj(p.x, p.y, cam);
    drawTraveller(ctx, pp.x, pp.y, depthScale(pp.y) * 1.18, p.face, p.walkPhase, p.moving, '#0e7c86');
    // Name plate so the character reads instantly on the cover.
    label(ctx, '▼ YOU', pp.x, pp.y - 126 * depthScale(pp.y), 24, '#ffffff');
  } });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.f();
  // Settlement name signs above the rooftops.
  for (const s of world.settlements) {
    const pp = proj(s.x, s.y, cam);
    if (pp.x < -140 || pp.x > View.W + 140 || pp.y < View.horizon + 30 || pp.y > View.H - 20) continue;
    label(ctx, '⌂ ' + s.name, pp.x, pp.y - 66 * depthScale(pp.y), 22, '#ffe9bd');
  }
}
