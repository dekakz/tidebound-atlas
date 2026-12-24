'use strict';
/* The full atlas (M): the whole 1,440 km2 world on one parchment — both
   valleys with their live flood state, the road network, the dashed route
   to the objective, all 36 named landmarks, 18 settlements, bells in gold,
   and the courier in red. The map matches the world tile for tile. */
function drawFullMap(ctx, world, game) {
  ctx.fillStyle = '#e9d8ae'; ctx.fillRect(0, 0, View.W, View.H);
  const grad = ctx.createRadialGradient(640, 400, 200, 640, 400, 900);
  grad.addColorStop(0, 'rgba(255,250,230,0.5)'); grad.addColorStop(1, 'rgba(160,120,60,0.45)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, View.W, View.H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 44px Georgia, serif'; ctx.fillStyle = '#4a3418';
  ctx.fillText('TIDEBOUND ATLAS — 1,440 km²', 640, 40);
  ctx.font = 'italic 700 24px Georgia, serif'; ctx.fillStyle = '#6b4d22';
  ctx.fillText('Every bell you ring floods one valley and drains another — the road home is never the road out', 640, 76);
  drawMinimap(ctx, world, game, 90, 104, 1100, 588, true);
  // Valley flood-state callouts.
  TB.VALLEYS.forEach((v, i) => {
    const mx = 90 + v.x / TB.W * 1100, my = 104 + (v.y - v.ry) / TB.H * 588;
    label(ctx, (TideBells.flooded(i) ? '🌊 ' : '🏜 ') + v.name.replace(' Valley', '') + (TideBells.flooded(i) ? ' FLOODED' : ' DRAINED'),
      mx, my - 14, 21, TideBells.flooded(i) ? '#bfe9ff' : '#ffe1a0');
  });
  // Legend + live stats.
  ctx.fillStyle = 'rgba(43,28,14,0.9)'; rr(ctx, 90, 706, 1100, 78, 12); ctx.fill();
  ctx.font = '700 22px Georgia, serif'; ctx.fillStyle = '#ffe9bd'; ctx.textAlign = 'left';
  ctx.fillText('🔔 gold = tide-bell    ⌂ settlement    ✦ landmark    ▼ objective    ● you    - - route', 116, 730);
  ctx.fillStyle = '#f3e9d2';
  ctx.fillText('36 landmarks  •  18 settlements  •  240 beacons (' + game.beaconsLit + ' lit)  •  96 shrine tasks  •  Task ' +
    Math.min(game.tasksDone + 1, Tasks.TOTAL) + '/' + Tasks.TOTAL + '        M / click — back', 116, 762);
}
