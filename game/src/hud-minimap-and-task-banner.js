'use strict';
/* HUD, deliberately secondary to the scene: a task banner up top (task,
   objective distance, score, timer), a live minimap bottom-right showing
   both valleys' flood state + route + player, controls bottom-left, and
   context prompts ("E — ring the bell") when standing at one. */
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function drawMinimap(ctx, world, game, x, y, w, h, big) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,38,30,0.88)'; rr(ctx, x - 6, y - 6, w + 12, h + 12, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const sx = w / TB.W, sy = h / TB.H;
  for (let ty = 0; ty < TB.H; ty += 2) for (let tx = 0; tx < TB.W; tx += 2) {
    const tile = world.tileAt(tx + 1, ty + 1);
    let col = '#69b84a';
    if (tile.valley >= 0 && (tile.type === 'basin-deep' || tile.type === 'basin-shallow'))
      col = TideBells.flooded(tile.valley) ? (tile.type === 'basin-deep' ? '#1479b8' : '#35a6d8') : '#dec084';
    else if (tile.type === 'forest-floor') col = '#378237';
    else if (tile.type === 'dry-grass' || tile.type === 'desert') col = '#cbb96a';
    else if (tile.type === 'rocky') col = '#8d8a96';
    else if (tile.type === 'snow') col = '#eef4f8';
    else if (tile.type === 'shore') col = '#ecd28f';
    ctx.fillStyle = col; ctx.fillRect(x + tx * sx, y + ty * sy, sx * 2 + 1, sy * 2 + 1);
  }
  ctx.strokeStyle = 'rgba(207,164,94,0.95)'; ctx.lineWidth = big ? 3.4 : 2.2; ctx.lineJoin = 'round';
  for (const road of TB.ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy));
    ctx.stroke();
  }
  const pts = Tasks.routePoints(world, game);
  if (pts.length > 1) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = big ? 4.6 : 3.4; ctx.setLineDash([1, big ? 11 : 8]); ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach((pt, i) => i ? ctx.lineTo(x + pt.x * sx, y + pt.y * sy) : ctx.moveTo(x + pt.x * sx, y + pt.y * sy)); ctx.stroke();
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = big ? 2.6 : 2; ctx.stroke(); ctx.setLineDash([]);
  }
  for (const s of world.settlements) { ctx.fillStyle = '#fff3d6'; ctx.fillRect(x + s.x * sx - 2.6, y + s.y * sy - 2.6, 5.2, 5.2); }
  for (const lm of world.landmarks) {
    ctx.fillStyle = lm.isBell ? '#ffd93d' : (lm.discovered ? '#7CFC9A' : 'rgba(255,255,255,0.75)');
    ctx.beginPath(); ctx.arc(x + lm.x * sx, y + lm.y * sy, lm.isBell ? 4.4 : 3, 0, 7); ctx.fill();
    if (big) {
      ctx.font = '700 13.5px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(20,32,24,0.75)';
      const tw = ctx.measureText(lm.name).width + 8;
      const flip = x + lm.x * sx + 6 + tw > x + w - 4;
      const lx = flip ? x + lm.x * sx - 6 - tw : x + lm.x * sx + 6;
      ctx.fillRect(lx, y + lm.y * sy - 9, tw, 18);
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(lm.name, lx + 4, y + lm.y * sy + 1);
    }
  }
  if (game.task) {
    const txp = x + game.task.shrine.x * sx, typ = y + game.task.shrine.y * sy;
    ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(txp, typ + 10); ctx.lineTo(txp + 9, typ - 8); ctx.lineTo(txp - 9, typ - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const px = x + game.player.x * sx, py = y + game.player.y * sy;
  ctx.fillStyle = 'rgba(230,57,70,0.3)'; ctx.beginPath(); ctx.arc(px, py, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(px, py, 6.4, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawHUD(ctx, world, game) {
  // Task banner.
  const distKm = game.task ? (TB.dist(game.player.x, game.player.y, game.task.shrine.x, game.task.shrine.y) * TB.TILE_KM).toFixed(1) : '—';
  ctx.fillStyle = 'rgba(24,32,26,0.86)'; rr(ctx, 226, 14, 828, 58, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.95)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 29px Georgia, serif'; ctx.fillStyle = '#ffe9bd';
  ctx.fillText('TASK ' + Math.min(game.tasksDone + 1, Tasks.TOTAL) + '/' + Tasks.TOTAL + '  •  ' +
    (game.task ? game.task.label : 'All deliveries done') + '  •  ' + distKm + ' km', 640, 44);
  // Score / timer / bells, top-right and top-left chips.
  ctx.font = '800 25px Georgia, serif';
  ctx.fillStyle = 'rgba(24,32,26,0.86)'; rr(ctx, 1062, 14, 204, 58, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd93d'; ctx.fillText('★ ' + game.score.toLocaleString(), 1164, 36);
  ctx.font = '700 20px Georgia, serif'; ctx.fillStyle = game.timeLeft < 45 ? '#ff8a8a' : '#cfe8d8';
  ctx.fillText('⏱ ' + fmtTime(game.timeLeft), 1164, 60);
  ctx.fillStyle = 'rgba(24,32,26,0.86)'; rr(ctx, 14, 14, 198, 58, 14); ctx.fill(); ctx.stroke();
  ctx.font = '800 21px Georgia, serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText('🔔 ' + (TideBells.flooded(0) ? 'Westmere flooded' : 'Eastmere flooded'), 113, 36);
  ctx.font = '700 18px Georgia, serif'; ctx.fillStyle = '#ffe1a0';
  ctx.fillText('🏜 ' + (TideBells.flooded(0) ? 'Eastmere drained' : 'Westmere drained'), 113, 60);
  // Minimap + caption.
  drawMinimap(ctx, world, game, 1006, 588, 252, 158, false);
  label(ctx, 'ATLAS (M = full map)', 1132, 566, 19);
  // Controls + status bottom-left.
  ctx.fillStyle = 'rgba(24,32,26,0.82)'; rr(ctx, 14, 706, 470, 80, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '700 20px Georgia, serif'; ctx.fillStyle = '#f3e9d2';
  ctx.fillText('WASD / click — walk & drive    Shift — sprint', 30, 730);
  ctx.fillText('E — bell / sail-cart / talk     M — map    R — restart', 30, 758);
  const p = game.player;
  ctx.fillStyle = 'rgba(24,32,26,0.82)'; rr(ctx, 640, 756, 626, 36, 10); ctx.fill();
  ctx.textAlign = 'right'; ctx.font = '800 21px Georgia, serif'; ctx.fillStyle = '#ffe9bd';
  ctx.fillText((p.inVehicle ? '⛵ sail-cart' : '🚶 on foot') + ' • ' + p.ground.replace('-', ' ') +
    ' • ' + game.landmarksFound + '/36 landmarks • ' + game.beaconsLit + '/240 beacons', 1252, 775);
  // Context prompt.
  const bell = Player.nearestBell(world, p);
  let prompt = null;
  if (bell && !p.inVehicle) prompt = 'E — 🔔 Ring ' + bell.name + ' (swap the valleys!)';
  else if (p.inVehicle) prompt = 'E — step down from the sail-cart';
  else if (TB.dist(p.x, p.y, p.cart.x, p.cart.y) < 2.4) prompt = 'E — ⛵ Board the sail-cart (fast on roads & lakebeds)';
  else if (Player.nearestNpc(world, p)) prompt = 'E — talk';
  if (prompt) label(ctx, prompt, 640, 674, 27, '#ffffff');
  if (game.toastT > 0 && game.toast) {
    ctx.globalAlpha = Math.min(1, game.toastT);
    label(ctx, game.toast, 640, 112, 26, '#ffffff');
    ctx.globalAlpha = 1;
  }
}
