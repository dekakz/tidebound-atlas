'use strict';
/* Shrine task chain over the 96 shrine posts + 240 route beacons.
   Each task: carry a cargo to the named shrine. Targets are picked across
   the valleys on purpose, so finishing a task usually means ringing a bell
   (or taking the long ridge road) — navigation IS the puzzle. Lighting a
   beacon by passing it banks points and marks your explored route. */
const Tasks = (() => {
  const TOTAL = 6; // deliveries to finish a run
  function pickNext(world, game) {
    const open = world.shrines.filter(s => !s.done && TB.dist(s.x, s.y, game.player.x, game.player.y) > 14);
    const pool = open.length ? open : world.shrines.filter(s => !s.done);
    if (!pool.length) return null;
    // Prefer the far side of a valley from the player: forces route choice.
    pool.sort((a, b) => TB.dist(b.x, b.y, game.player.x, game.player.y) - TB.dist(a.x, a.y, game.player.x, game.player.y));
    const choice = pool[Math.floor(world.rng() * Math.min(10, pool.length))];
    return { shrine: choice, cargo: choice.cargo, place: choice.place,
             label: 'Deliver the ' + choice.cargo + ' to ' + choice.place };
  }
  function update(world, game, dt) {
    const p = game.player;
    for (const b of world.beacons) {
      if (!b.lit && TB.dist(b.x, b.y, p.x, p.y) < 1.1) {
        b.lit = true; game.beaconsLit++; game.score += 25;
        if (typeof window !== 'undefined' && window.GameAudio) GameAudio.chime();
      }
    }
    for (const lm of world.landmarks) {
      if (!lm.discovered && TB.dist(lm.x, lm.y, p.x, p.y) < 3.2) {
        lm.discovered = true; game.landmarksFound++; game.score += 200;
        game.toast = '✦ Landmark discovered: ' + lm.name + '  (+200)';
        game.toastT = 3.6;
        if (typeof window !== 'undefined' && window.GameAudio) GameAudio.discover();
      }
    }
    const t = game.task;
    if (t && TB.dist(t.shrine.x, t.shrine.y, p.x, p.y) < 1.6) {
      t.shrine.done = true;
      game.tasksDone++;
      const bonus = 500 + Math.max(0, Math.round(game.timeLeft)) ;
      game.score += bonus;
      if (typeof window !== 'undefined' && window.GameAudio) GameAudio.fanfare();
      if (game.tasksDone >= TOTAL) { game.finish('deliveries'); return; }
      game.task = pickNext(world, game);
      game.toast = '✔ Delivered! +' + bonus + ' — next: ' + (game.task ? game.task.label : '—');
      game.toastT = 4.5;
    }
  }
  function routePoints(world, game) {
    // Route dashes follow the nearest beacons toward the objective, so the
    // dotted line on screen is a real walkable route, not a crow-flies line.
    if (!game.task) return [];
    const pts = [{ x: game.player.x, y: game.player.y }];
    let cx = game.player.x, cy = game.player.y;
    const tx = game.task.shrine.x, ty = game.task.shrine.y;
    for (let step = 0; step < 14; step++) {
      if (TB.dist(cx, cy, tx, ty) < 4) break;
      let best = null, bestScore = 1e18;
      for (const b of world.beacons) {
        const dHere = TB.dist(cx, cy, b.x, b.y);
        if (dHere < 2.5 || dHere > 11) continue;
        const score = TB.dist(b.x, b.y, tx, ty) + dHere * 0.35;
        if (score < bestScore) { bestScore = score; best = b; }
      }
      if (!best) break;
      pts.push({ x: best.x, y: best.y }); cx = best.x; cy = best.y;
    }
    pts.push({ x: tx, y: ty });
    return pts;
  }
  return { TOTAL, pickNext, update, routePoints };
})();
